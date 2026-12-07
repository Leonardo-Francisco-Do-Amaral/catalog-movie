import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Eye, Layers, Play, RotateCcw } from 'lucide-react';
import { resolvePosterUrl } from '../../utils/analyticsEngine';
import { formatGuildTierMeta } from '../../utils/retrospectiveHelpers';

export default function RetroAct5CardsStage({
  metaData,
  loading = false,
  selectedYear,
  soundEnabled,
  audioEngine,
  autoStartToken = 0,
  onSequenceComplete,
}) {
  const cards = useMemo(() => {
    if (!metaData) return [];
    const { xp, gold, achievements, currentProfile } = metaData;
    const { cards: cData, chimeras, bingos, walkOfFame, trophies, universes, discoveries } =
      achievements;

    return [
      {
        id: 'economy',
        badge: 'Carta I • Tesouro',
        title: 'Reator de XP & Ouro',
        emoji: '🪙',
        borderClass: 'border-amber-400/55',
        bgClass: 'from-amber-950/60 via-zinc-950 to-black',
        accentText: 'text-amber-300',
        bigValue: `+${xp.trackedTotal.toLocaleString('pt-BR')} XP`,
        secondValue: `+${gold.trackedEarned.toLocaleString('pt-BR')} 🪙 obtidos`,
        detail: `Nível atual ${currentProfile.level} (${currentProfile.levelTitle}) • Cofre: ${currentProfile.goldBalance} 🪙`,
        posterUrl: null,
      },
      {
        id: 'cards',
        badge: 'Carta II • Sessão Secreta',
        title: 'Cartas Concluídas',
        emoji: '🃏',
        borderClass: 'border-cyan-400/55',
        bgClass: 'from-cyan-950/55 via-zinc-950 to-black',
        accentText: 'text-cyan-300',
        bigValue: `${cData.completedCount} concluídas`,
        secondValue: `+${cData.totalXp} XP • +${cData.totalGold} 🪙`,
        detail: cData.highlights[0]
          ? `Destaque: ${cData.highlights[0].title} (${formatGuildTierMeta(cData.highlights[0].difficulty).label})`
          : `${cData.declinedCount} recusadas na temporada.`,
        posterUrl: cData.highlights[0]?.posterUrl || null,
      },
      {
        id: 'chimeras_bingos',
        badge: 'Carta III • Forja & Sorte',
        title: 'Quimeras & Bingos',
        emoji: '🧬',
        borderClass: 'border-purple-400/55',
        bgClass: 'from-purple-950/55 via-zinc-950 to-black',
        accentText: 'text-purple-300',
        bigValue: `${chimeras.claimedCount} Quimeras • ${bingos.completedCount} Bingos`,
        secondValue: `+${chimeras.totalXp + bingos.totalXp} XP • +${chimeras.totalGold + bingos.totalGold} 🪙`,
        detail: chimeras.highlights[0]
          ? `Última Quimera: ${chimeras.highlights[0].title}`
          : 'Forja alquímica e cartelas mensais encerradas no ano.',
        posterUrl: chimeras.highlights[0]?.posterUrl || null,
      },
      {
        id: 'walk_of_fame',
        badge: 'Carta IV • Calçada da Fama',
        title: 'Figurinhas & Estrelas',
        emoji: '🌟',
        borderClass: 'border-fuchsia-400/55',
        bgClass: 'from-fuchsia-950/55 via-zinc-950 to-black',
        accentText: 'text-fuchsia-300',
        bigValue: `${walkOfFame.packsCount} pacotes abertos`,
        secondValue: `${walkOfFame.evolvedStarsCount} estrelas • ${walkOfFame.extraStarsUnlocked}★ extras`,
        detail: walkOfFame.highlights[0]
          ? `Topo: ${walkOfFame.highlights[0].name} (${formatGuildTierMeta(walkOfFame.highlights[0].toTier).label})`
          : 'Evoluções de bronze a adamantium no álbum da Calçada.',
        posterUrl: null,
      },
      {
        id: 'trophies_universes',
        badge: 'Carta V • Sala de Honra',
        title: 'Troféus & Universos',
        emoji: '🏆',
        borderClass: 'border-yellow-400/55',
        bgClass: 'from-yellow-950/50 via-zinc-950 to-black',
        accentText: 'text-yellow-300',
        bigValue: `${trophies.unlockedCount} troféus • ${universes.completionsCount} sagas`,
        secondValue: `+${trophies.totalXp + universes.totalXp} XP de conquistas`,
        detail: trophies.highlights[0]
          ? `Mais raro: ${trophies.highlights[0].icon} ${trophies.highlights[0].title}`
          : 'Conquistas permanentes e sagas fechadas.',
        posterUrl: null,
      },
      {
        id: 'discoveries',
        badge: 'Carta VI • Pioneirismo',
        title: 'Países & Anos Novos',
        emoji: '🌍',
        borderClass: 'border-emerald-400/55',
        bgClass: 'from-emerald-950/55 via-zinc-950 to-black',
        accentText: 'text-emerald-300',
        bigValue: `${discoveries.newCountriesCount} países • ${discoveries.newYearsCount} anos`,
        secondValue: `+${discoveries.newCountriesXp + discoveries.newYearsXp} XP inédito`,
        detail:
          discoveries.newCountries.length > 0
            ? `Novos países: ${discoveries.newCountries.slice(0, 3).map((c) => c.name).join(', ')}`
            : 'Descobertas geográficas e temporais inéditas do ano.',
        posterUrl: null,
      },
    ];
  }, [metaData]);

  const [flippedMap, setFlippedMap] = useState({});
  const [dealing, setDealing] = useState(false);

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
    setFlippedMap({});
    setDealing(false);
  }, [clearTimers, selectedYear]);

  const dealAllSequentially = useCallback(() => {
    if (cards.length === 0) return;
    clearTimers();
    const myRun = ++runIdRef.current;
    if (soundEnabled && audioEngine) audioEngine.unlock();
    setFlippedMap({});
    setDealing(true);

    cards.forEach((c, idx) => {
      const t = setTimeout(() => {
        if (runIdRef.current !== myRun) return;
        setFlippedMap((prev) => ({ ...prev, [c.id]: true }));
        if (soundEnabled && audioEngine) {
          if (idx === cards.length - 1) audioEngine.playFinale(false);
          else audioEngine.playGoldLock(idx % 3);
        }
        if (idx === cards.length - 1) {
          setDealing(false);
          const doneT = setTimeout(() => {
            if (runIdRef.current !== myRun) return;
            onCompleteRef.current?.();
          }, 1250);
          timersRef.current.push(doneT);
        }
      }, 220 + idx * 540);
      timersRef.current.push(t);
    });
  }, [audioEngine, cards, clearTimers, soundEnabled]);

  useEffect(() => {
    if (!loading && metaData && autoStartToken > 0 && autoStartToken !== triggeredAutoTokenRef.current) {
      const t = setTimeout(() => {
        triggeredAutoTokenRef.current = autoStartToken;
        dealAllSequentially();
      }, 280);
      return () => clearTimeout(t);
    }
    return undefined;
  }, [autoStartToken, dealAllSequentially, loading, metaData]);

  const flipAllNow = useCallback(() => {
    clearTimers();
    runIdRef.current += 1;
    setDealing(false);
    const next = {};
    cards.forEach((c) => {
      next[c.id] = true;
    });
    setFlippedMap(next);
    if (soundEnabled && audioEngine) {
      audioEngine.unlock();
      audioEngine.playFinale(false);
    }
  }, [audioEngine, cards, clearTimers, soundEnabled]);

  const resetDeck = useCallback(() => {
    clearTimers();
    runIdRef.current += 1;
    setDealing(false);
    setFlippedMap({});
  }, [clearTimers]);

  if (loading) {
    return (
      <section className="rounded-3xl border border-fuchsia-500/30 bg-zinc-950/90 p-8 text-center text-xs font-mono text-zinc-400">
        🃏 Embaralhando cartas RPG da Guilda ({selectedYear})...
      </section>
    );
  }

  if (!metaData) return null;

  const flippedCount = cards.filter((c) => Boolean(flippedMap[c.id])).length;
  const allOpen = flippedCount === cards.length;

  return (
    <section className="relative overflow-hidden rounded-3xl border border-fuchsia-500/30 bg-gradient-to-br from-[#0e071a] via-zinc-950 to-[#061215] p-4 sm:p-6 shadow-2xl flex flex-col gap-5">
      {/* Cabeçalho */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full border border-fuchsia-400/45 bg-fuchsia-500/15 text-[10px] font-black uppercase tracking-widest text-fuchsia-200 mb-1.5">
            <Layers className="w-3.5 h-3.5" />
            <span>Ato V • Opção 4 • Baralho da Guilda ({selectedYear})</span>
          </div>
          <h3 className="text-xl sm:text-2xl font-black text-white tracking-tight">
            As 6 Cartas Holográficas da Sua Jornada
          </h3>
          <p className="text-xs text-zinc-400">
            Vire uma carta por vez ao clicar ou puxe a revelação completa das suas conquistas em {selectedYear}.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={dealAllSequentially}
            disabled={dealing}
            className="px-4 py-2 rounded-xl bg-gradient-to-r from-fuchsia-400 via-purple-400 to-amber-300 hover:brightness-110 disabled:opacity-60 text-black text-xs font-black uppercase tracking-wider shadow-lg flex items-center gap-1.5 cursor-pointer"
          >
            <Play className="w-3.5 h-3.5 fill-current" />
            <span>{dealing ? 'Virando Baralho...' : 'Revelar Baralho'}</span>
          </button>

          {!allOpen && (
            <button
              type="button"
              onClick={flipAllNow}
              className="px-3 py-2 rounded-xl bg-zinc-900/90 hover:bg-zinc-800 border border-zinc-700 text-xs font-bold text-zinc-200 flex items-center gap-1.5 cursor-pointer"
            >
              <Eye className="w-3.5 h-3.5 text-amber-300" />
              <span>Virar Todas</span>
            </button>
          )}

          {flippedCount > 0 && (
            <button
              type="button"
              onClick={resetDeck}
              className="px-3 py-2 rounded-xl bg-zinc-900/90 hover:bg-zinc-800 border border-zinc-700 text-xs font-bold text-zinc-300 flex items-center gap-1 cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>Fechar</span>
            </button>
          )}
        </div>
      </div>

      {/* 6 Cartas 3D em 3x2 */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5">
        {cards.map((card, idx) => {
          const isOpen = Boolean(flippedMap[card.id]);
          const pUrl = card.posterUrl ? resolvePosterUrl(card.posterUrl) : null;

          return (
            <div
              key={card.id}
              onClick={() => {
                if (dealing) return;
                setFlippedMap((prev) => {
                  const nextVal = !prev[card.id];
                  if (nextVal && soundEnabled && audioEngine) {
                    audioEngine.unlock();
                    audioEngine.playGoldLock(idx % 3);
                  }
                  return { ...prev, [card.id]: nextVal };
                });
              }}
              role="button"
              tabIndex={0}
              onKeyDown={(e) => {
                if (e.key === 'Enter' || e.key === ' ') {
                  e.preventDefault();
                  setFlippedMap((prev) => ({ ...prev, [card.id]: !prev[card.id] }));
                }
              }}
              style={{ perspective: '1000px' }}
              className="h-[230px] cursor-pointer select-none group"
            >
              <div
                style={{
                  transformStyle: 'preserve-3d',
                  transform: isOpen ? 'rotateY(180deg)' : 'rotateY(0deg)',
                }}
                className="relative w-full h-full transition-transform duration-700 ease-out"
              >
                {/* Verso */}
                <div
                  style={{ backfaceVisibility: 'hidden' }}
                  className={`absolute inset-0 rounded-2xl border-2 border-dashed ${card.borderClass} bg-gradient-to-b from-zinc-900 via-[#0d0a16] to-black p-4 flex flex-col items-center justify-between text-center group-hover:-translate-y-0.5 transition-transform`}
                >
                  <span className="text-[10px] font-mono uppercase tracking-widest text-zinc-400">
                    {card.badge}
                  </span>
                  <div className="flex flex-col items-center gap-2">
                    <div className="w-14 h-14 rounded-2xl border border-white/15 bg-black/50 flex items-center justify-center text-3xl">
                      {card.emoji}
                    </div>
                    <div className={`text-sm font-black ${card.accentText}`}>{card.title}</div>
                  </div>
                  <span className="text-[10px] font-mono uppercase tracking-widest text-zinc-500">
                    Clique para virar →
                  </span>
                </div>

                {/* Frente */}
                <div
                  style={{ backfaceVisibility: 'hidden', transform: 'rotateY(180deg)' }}
                  className={`absolute inset-0 rounded-2xl border-2 ${card.borderClass} bg-gradient-to-b ${card.bgClass} p-4 flex flex-col justify-between shadow-2xl`}
                >
                  <div className="flex items-center justify-between text-[10px] font-mono uppercase tracking-wider text-zinc-400">
                    <span className={card.accentText}>{card.badge}</span>
                    <span>{card.emoji}</span>
                  </div>

                  <div className="flex items-center gap-3 my-auto">
                    {pUrl && (
                      <div className="w-14 aspect-[2/3] rounded-lg overflow-hidden border border-white/15 shrink-0 bg-zinc-900">
                        <img src={pUrl} alt={card.title} className="w-full h-full object-cover" />
                      </div>
                    )}
                    <div className="min-w-0 flex-1">
                      <div className="text-xs font-bold text-zinc-300">{card.title}</div>
                      <div className="text-lg font-black font-mono text-white leading-tight mt-0.5">
                        {card.bigValue}
                      </div>
                      <div className={`text-xs font-mono font-bold mt-1 ${card.accentText}`}>
                        {card.secondValue}
                      </div>
                    </div>
                  </div>

                  <p className="text-[11px] text-zinc-300 leading-snug line-clamp-2 pt-2 border-t border-white/10">
                    {card.detail}
                  </p>
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </section>
  );
}
