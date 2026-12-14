import React, { useEffect } from 'react';
import { createPortal } from 'react-dom';
import {
  X,
  Sparkles,
  Film,
  Clock,
  Star,
  Trophy,
  Zap,
  ChevronRight,
  AlertCircle,
} from 'lucide-react';
import {
  COUNTRY_RARITY_META,
  TROPHY_TIER_META,
  TIME_MACHINE_RARITY_META,
  MOVIE_GOLD_BAND_META,
  MOVIE_GOLD_BAND_ORDER,
} from '../utils/xpSystem';
import { getXpBarSkinMeta } from '../data/xpBarSkins';

export default function LevelDetailsModal({
  isOpen,
  onClose,
  xpStatus,
  xpBarSkinId = 'classic',
  bazaarProfile = null,
  catalogStats,
  onNavigateTab,
}) {
  useEffect(() => {
    if (!isOpen) return undefined;
    const handleEsc = (e) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleEsc);
    return () => window.removeEventListener('keydown', handleEsc);
  }, [isOpen, onClose]);

  if (!isOpen || !xpStatus) return null;

  const {
    totalXp = 0,
    level = 1,
    levelTitle = '',
    xpInCurrentLevel = 0,
    xpNeededForNextLevel = 300,
    xpRemaining = 300,
    progressPercentage = 0,
    nextTitleMilestone = null,
    sources,
  } = xpStatus;

  const moviesSource = sources?.movies || { count: 0, xpPerMovie: 10, totalXp: 0 };
  const countriesSource = sources?.countries || {
    totalConqueredCount: 0,
    pendingCoproductionsCount: 0,
    byRarity: {},
    totalXp: 0,
  };
  const trophiesSource = sources?.trophies || {
    totalUnlocked: 0,
    totalAvailable: 0,
    byTier: {},
    totalXp: 0,
  };
  const timeMachineSource = sources?.timeMachine || {
    totalConqueredYears: 0,
    totalOfficialYears: 107,
    completedDecades: {},
    byRarity: {},
    yearsXp: 0,
    decadesXp: 0,
    totalXp: 0,
  };
  const universesSource = sources?.universes || {
    completedSagasCount: 0,
    totalSagasCount: 91,
    completedMegaSagasCount: 0,
    totalMegaSagasCount: 14,
    unlockedCheckpointsCount: 0,
    checkpointsXp: 0,
    sagasXp: 0,
    megaSagasXp: 0,
    totalXp: 0,
  };
  const walkOfFameSource = sources?.walkOfFame || {
    claimedStarsCount: 0,
    totalClaimedExtraStars: 0,
    milestonesXp: 0,
    extraStarsXp: 0,
    totalXp: 0,
  };
  const secretDrawSource = sources?.secretDraw || {
    completedCount: 0,
    totalXp: 0,
    totalGold: 0,
    byDifficulty: {},
  };
  const chimeraSource = sources?.chimera || {
    completedCount: 0,
    claimedCount: 0,
    totalXp: 0,
    totalGold: 0,
  };
  const bingoSource = sources?.bingo || {
    completedBoardsCount: 0,
    claimedRewardsCount: 0,
    totalXp: 0,
    totalGold: 0,
  };
  const observatorySource = sources?.observatory || {
    totalXp: 0,
    observatoryEarnedXp: 0,
    legacyCodexXp: 0,
    legacyCodexBreakdown: {
      checkpointsXp: 0,
      sagasXp: 0,
      megaSagasXp: 0,
      unlockedCheckpointsCount: 0,
      completedSagasCount: 0,
      completedMegaSagasCount: 0,
    },
    starsXp: 0,
    constellationsXp: 0,
    portalsXp: 0,
    galaxyBonusXp: 0,
    powerBonusXp: 0,
    totalGold: 0,
    starsHarvestedCount: 0,
    completedConstellationsCount: 0,
    portalsOpenedCount: 0,
  };
  const completedDecadesCount = Object.keys(timeMachineSource.completedDecades || {}).length;

  const goldEconomy = bazaarProfile?.goldBreakdown || xpStatus?.goldEconomy || null;
  const fallbackMoviesGold = Number(moviesSource?.totalGold || 0);
  const goldMoviesTotal = Number(goldEconomy?.sources?.movies?.totalGold ?? fallbackMoviesGold);
  const goldSecretTotal = Number(
    goldEconomy?.sources?.secretDraw?.totalGold ?? secretDrawSource?.totalGold ?? 0
  );
  const goldChimeraTotal = Number(
    goldEconomy?.sources?.chimera?.totalGold ?? chimeraSource?.totalGold ?? 0
  );
  const goldBingoTotal = Number(
    goldEconomy?.sources?.bingo?.totalGold ?? bingoSource?.totalGold ?? 0
  );
  const goldObservatoryTotal = Number(
    goldEconomy?.sources?.observatory?.totalGold ?? observatorySource?.totalGold ?? 0
  );
  const goldMysteryTotal = Number(goldEconomy?.sources?.mysteryBox?.totalGold ?? 0);
  const mysteryBoxesOpened = Number(
    goldEconomy?.sources?.mysteryBox?.boxesOpened ?? bazaarProfile?.mysteryBox?.boxesOpenedCount ?? 0
  );
  const totalGoldEarned = Number(
    goldEconomy?.totalEarned ??
      goldMoviesTotal + goldSecretTotal + goldChimeraTotal + goldBingoTotal + goldObservatoryTotal + goldMysteryTotal
  );
  const totalGoldSpent = Number(goldEconomy?.spentCoins ?? bazaarProfile?.spentCoins ?? 0);
  const currentCoinsBalance = Number(
    bazaarProfile?.coinsBalance ??
      goldEconomy?.coinsBalance ??
      Math.max(0, totalGoldEarned - totalGoldSpent)
  );
  const moviesGoldByBand =
    goldEconomy?.sources?.movies?.byBand || moviesSource?.byVoteBand || {};

  const tierKeys = ['platinum', 'mythic', 'gold', 'epic', 'silver', 'bronze'];
  const rarityKeys = ['mythic', 'relic', 'legendary', 'epic', 'rare', 'common'];
  const timeMachineRarityKeys = ['mythic', 'legendary', 'epic', 'rare', 'common'];

  const modalContent = (
    <div
      onClick={onClose}
      className="fixed inset-0 z-[9000] bg-black/80 backdrop-blur-md flex items-center justify-center p-3 sm:p-5 animate-fadeIn"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="relative w-full max-w-3xl max-h-[92vh] overflow-y-auto bg-zinc-950 border border-zinc-800/90 rounded-3xl shadow-[0_25px_70px_rgba(0,0,0,0.9)] flex flex-col"
      >
        {/* Glows decorativos de topo */}
        <div className="pointer-events-none absolute -top-24 left-1/4 w-80 h-80 bg-amber-500/12 rounded-full blur-3xl" />
        <div className="pointer-events-none absolute -top-20 right-10 w-64 h-64 bg-emerald-500/10 rounded-full blur-3xl" />

        {/* =====================================================================
            HEADER: NÍVEL ATUAL, TÍTULO CRIATIVO & BARRA DE PROGRESSO DE XP
           ===================================================================== */}
        <div className="relative z-10 p-5 sm:p-6 border-b border-zinc-800/80 bg-gradient-to-b from-zinc-900/80 to-zinc-950/90">
          <div className="flex items-start justify-between gap-4">
            <div className="flex items-center gap-3.5 min-w-0">
              <div className="w-14 h-14 rounded-2xl bg-gradient-to-br from-amber-400/25 via-amber-500/10 to-zinc-900 border border-amber-400/50 flex flex-col items-center justify-center shrink-0 shadow-[0_0_25px_rgba(245,158,11,0.2)]">
                <span className="text-[9px] font-black uppercase tracking-widest text-amber-300 leading-none">
                  LVL
                </span>
                <span className="text-xl font-black text-zinc-100 leading-tight">{level}</span>
              </div>

              <div className="min-w-0">
                <div className="flex items-center gap-2 flex-wrap">
                  <span className="inline-flex items-center gap-1 text-[10px] font-black uppercase tracking-widest px-2.5 py-0.5 rounded-full bg-amber-500/15 text-amber-300 border border-amber-500/35">
                    <Sparkles className="w-3 h-3" /> Ficha Oficial de Cineasta
                  </span>
                  <span className="text-[11px] font-mono font-bold text-emerald-400 bg-emerald-500/10 border border-emerald-500/30 px-2 py-0.5 rounded-full">
                    {totalXp.toLocaleString('pt-BR')} XP Total Acumulado
                  </span>
                  <span className="text-[11px] font-mono font-black text-amber-300 bg-amber-500/15 border border-amber-400/45 px-2.5 py-0.5 rounded-full inline-flex items-center gap-1">
                    <span>🪙</span>
                    <span>{currentCoinsBalance.toLocaleString('pt-BR')} Moedas</span>
                  </span>
                </div>

                <h2 className="text-base sm:text-xl font-black text-zinc-100 tracking-tight mt-1 leading-snug">
                  {levelTitle}
                </h2>
              </div>
            </div>

            <button
              type="button"
              onClick={onClose}
              className="p-2 rounded-xl bg-zinc-900 hover:bg-zinc-800 border border-zinc-800 text-zinc-400 hover:text-zinc-100 transition-colors cursor-pointer shrink-0"
              title="Fechar modal"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          {/* Barra de Progresso do Nível Atual */}
          <div className="mt-5 bg-zinc-950/90 border border-zinc-800/90 rounded-2xl p-4 flex flex-col gap-2.5">
            <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
              <div className="flex items-center gap-2">
                <span className="font-black uppercase tracking-wider text-amber-400">
                  Nível {level} → Nível {level + 1}
                </span>
                <span className="text-zinc-600">•</span>
                <span className="font-mono font-bold text-zinc-200">
                  {xpInCurrentLevel.toLocaleString('pt-BR')} /{' '}
                  {xpNeededForNextLevel.toLocaleString('pt-BR')} XP
                </span>
              </div>

              <span className="text-[11px] font-bold text-amber-300">
                Faltam {xpRemaining.toLocaleString('pt-BR')} XP para o Nível {level + 1} (
                {progressPercentage}%)
              </span>
            </div>

            {(() => {
              const barMeta = getXpBarSkinMeta(xpBarSkinId);
              return (
                <div className={`w-full h-3.5 rounded-full overflow-hidden border p-0.5 ${barMeta.trackClass}`}>
                  <div
                    className={`h-full rounded-full transition-all duration-700 ${barMeta.barClass}`}
                    style={{
                      width: `${Math.max(progressPercentage > 0 ? 2 : 0, progressPercentage)}%`,
                      boxShadow: barMeta.glowStyle,
                    }}
                  />
                </div>
              );
            })()}

            <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] pt-0.5">
              {nextTitleMilestone ? (
                <span className="text-zinc-400">
                  Próxima mudança de título no{' '}
                  <strong className="text-amber-300">Nível {nextTitleMilestone.level}</strong>:{' '}
                  <span className="text-zinc-200 italic">&ldquo;{nextTitleMilestone.title}&rdquo;</span>
                </span>
              ) : (
                <span className="text-emerald-400 font-bold">
                  👑 Patente Máxima Nível 200+ Desbloqueada!
                </span>
              )}
            </div>
          </div>

          {catalogStats?.rpgCharacterClass && (
            <div className="mt-3 rounded-2xl border border-purple-500/35 bg-gradient-to-r from-purple-950/35 via-zinc-950 to-amber-950/25 px-3.5 py-2.5 flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2.5 min-w-0">
                <span className="text-xl shrink-0">{catalogStats.rpgCharacterClass.classIcon || '🛡️'}</span>
                <div className="min-w-0">
                  <div className="text-[10px] font-black uppercase tracking-widest text-purple-300 flex items-center gap-1.5 flex-wrap">
                    <span>Classe RPG Atual</span>
                    <span className="font-mono text-amber-300">
                      • {catalogStats.rpgCharacterClass.unlockedClassesCount}/{catalogStats.rpgCharacterClass.totalClassesCount} Desbloqueadas
                    </span>
                    <span className="font-mono text-zinc-400">
                      ({catalogStats.rpgTotalStatPoints || 0} pts)
                    </span>
                  </div>
                  <div className="text-xs sm:text-sm font-black text-white truncate">
                    {catalogStats.rpgCharacterClass.className}
                  </div>
                </div>
              </div>
              {onNavigateTab && (
                <button
                  type="button"
                  onClick={() => {
                    onClose();
                    onNavigateTab('guilda');
                  }}
                  className="text-[10px] font-black uppercase tracking-wider px-2.5 py-1.5 rounded-lg bg-purple-500/15 hover:bg-purple-500/25 text-purple-200 border border-purple-400/40 transition-colors cursor-pointer shrink-0"
                >
                  Guilda ({catalogStats.rpgCharacterClass.unlockedClassesCount}/20) →
                </button>
              )}
            </div>
          )}
        </div>

        {/* =====================================================================
            CORPO DO MODAL: ESTATÍSTICAS ATUAIS + SALA DE TROFÉUS + EXTRATO DE XP
           ===================================================================== */}
        <div className="relative z-10 p-5 sm:p-6 flex flex-col gap-5">
          {/* 1. ESTATÍSTICAS CLÁSSICAS DO CINEASTA (PRESERVADAS INTEGRALMENTE) */}
          <section className="flex flex-col gap-3">
            <h3 className="text-[11px] font-black uppercase tracking-widest text-zinc-400 flex items-center gap-1.5">
              <Film className="w-3.5 h-3.5 text-amber-400" /> Estatísticas Gerais do Catálogo
            </h3>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div className="bg-zinc-900/65 border border-zinc-800/90 rounded-2xl p-3.5 flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-amber-500/10 border border-amber-500/30 flex items-center justify-center text-amber-400 shrink-0">
                  <Film className="w-5 h-5" />
                </div>
                <div>
                  <div className="text-[10px] font-black uppercase tracking-wider text-zinc-500">
                    Total de Filmes Assistidos
                  </div>
                  <div className="text-lg font-black text-zinc-100">
                    {catalogStats.totalMovies}
                  </div>
                </div>
              </div>

              <div className="bg-zinc-900/65 border border-zinc-800/90 rounded-2xl p-3.5 flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-cyan-500/10 border border-cyan-500/30 flex items-center justify-center text-cyan-400 shrink-0">
                  <Clock className="w-5 h-5" />
                </div>
                <div>
                  <div className="text-[10px] font-black uppercase tracking-wider text-zinc-500">
                    Total de Horas Vistas
                  </div>
                  <div className="text-lg font-black text-cyan-300">
                    {catalogStats.totalHours}h
                  </div>
                </div>
              </div>

              <div className="bg-zinc-900/65 border border-zinc-800/90 rounded-2xl p-3.5 flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-purple-500/10 border border-purple-500/30 flex items-center justify-center text-purple-400 shrink-0">
                  <Star className="w-5 h-5" />
                </div>
                <div>
                  <div className="text-[10px] font-black uppercase tracking-wider text-zinc-500">
                    Média Geral de Nota
                  </div>
                  <div className="text-lg font-black text-purple-300">
                    {catalogStats.avgRating > 0 ? catalogStats.avgRating.toFixed(2) : 'N/A'}
                  </div>
                </div>
              </div>
            </div>

            {/* Destaques de afinidade já existentes */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 bg-zinc-900/40 border border-zinc-800/70 rounded-2xl px-4 py-2.5 text-xs">
              <div className="flex items-center justify-between sm:flex-col sm:items-start gap-1">
                <span className="text-[10px] uppercase font-bold text-zinc-500">Gênero Favorito</span>
                <span className="font-black text-amber-400 truncate max-w-full">
                  {catalogStats.topGenre}
                </span>
              </div>
              <div className="flex items-center justify-between sm:flex-col sm:items-start gap-1">
                <span className="text-[10px] uppercase font-bold text-zinc-500">Diretor Freq.</span>
                <span className="font-black text-amber-400 truncate max-w-full">
                  {catalogStats.topDirector}
                </span>
              </div>
              <div className="flex items-center justify-between sm:flex-col sm:items-start gap-1">
                <span className="text-[10px] uppercase font-bold text-zinc-500">Roteirista Freq.</span>
                <span className="font-black text-amber-400 truncate max-w-full">
                  {catalogStats.topWriter}
                </span>
              </div>
            </div>
          </section>

          {/* 2. RESUMO DA SALA DE TROFÉUS (TOTAL + 6 TIPOS SEPARADOS) */}
          <section className="flex flex-col gap-3">
            <div className="flex items-center justify-between gap-2">
              <h3 className="text-[11px] font-black uppercase tracking-widest text-zinc-400 flex items-center gap-1.5">
                <Trophy className="w-3.5 h-3.5 text-amber-400" /> Resumo da Sala de Troféus
              </h3>

              <div className="flex items-center gap-2">
                <span className="text-xs font-black text-zinc-100 bg-zinc-900 border border-zinc-700 px-2.5 py-1 rounded-xl">
                  🏆 {trophiesSource.totalUnlocked} / {trophiesSource.totalAvailable} Conquistados
                </span>
                {onNavigateTab && (
                  <button
                    type="button"
                    onClick={() => {
                      onNavigateTab('trophies');
                      onClose();
                    }}
                    className="text-[11px] font-bold text-amber-400 hover:text-amber-300 flex items-center gap-0.5 cursor-pointer"
                  >
                    Abrir Sala <ChevronRight className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2.5">
              {tierKeys.map((tierKey) => {
                const meta = TROPHY_TIER_META[tierKey];
                const stat = trophiesSource.byTier?.[tierKey] || {
                  count: 0,
                  total: 0,
                  totalXp: 0,
                };
                return (
                  <div
                    key={tierKey}
                    className={`rounded-2xl border p-3 flex flex-col items-center text-center gap-1 ${meta.badge}`}
                  >
                    <span className="text-xl select-none">{meta.icon}</span>
                    <span className="text-[10px] font-black uppercase tracking-wider">
                      {meta.label}
                    </span>
                    <span className="text-base font-black text-white leading-none mt-0.5">
                      {stat.count}
                      <span className="text-[10px] font-mono opacity-70">/{stat.total}</span>
                    </span>
                    <span className="text-[9px] font-mono opacity-80">
                      +{meta.xpEach.toLocaleString('pt-BR')} XP/un
                    </span>
                  </div>
                );
              })}
            </div>
          </section>

          {/* 3. EXTRATO DETALHADO DA ORIGEM DO XP */}
          <section className="flex flex-col gap-3">
            <div className="flex items-center justify-between">
              <h3 className="text-[11px] font-black uppercase tracking-widest text-zinc-400 flex items-center gap-1.5">
                <Zap className="w-3.5 h-3.5 text-emerald-400" /> Extrato Oficial da Origem do XP
              </h3>
              <span className="text-xs font-mono font-black text-emerald-400">
                Total: {totalXp.toLocaleString('pt-BR')} XP
              </span>
            </div>

            <div className="flex flex-col gap-2.5">
              {/* Fonte 1: Filmes */}
              <div className="bg-zinc-900/65 border border-zinc-800/90 rounded-2xl p-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                <div className="flex items-center gap-3">
                  <span className="text-xl select-none">🎬</span>
                  <div>
                    <div className="text-xs font-black text-zinc-100 uppercase tracking-wide">
                      XP de Filmes Cadastrados
                    </div>
                    <div className="text-[11px] text-zinc-400">
                      {moviesSource.count} filmes no catálogo × {moviesSource.xpPerMovie} XP cada • Curva de Ouro 6 a 25 🪙/filme
                    </div>
                  </div>
                </div>
                <div className="flex items-center gap-1.5 flex-wrap self-start sm:self-auto">
                  <span className="font-mono text-sm font-black text-amber-300 bg-amber-500/10 border border-amber-500/30 px-3 py-1 rounded-xl">
                    +{moviesSource.totalXp.toLocaleString('pt-BR')} XP
                  </span>
                  <span className="font-mono text-sm font-black text-yellow-200 bg-yellow-500/15 border border-amber-400/45 px-3 py-1 rounded-xl">
                    +{goldMoviesTotal.toLocaleString('pt-BR')} 🪙
                  </span>
                </div>
              </div>

              {/* Fonte 2: Desafio 195 por Raridade */}
              <div className="bg-zinc-900/65 border border-zinc-800/90 rounded-2xl p-3.5 flex flex-col gap-3">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                  <div className="flex items-center gap-3">
                    <span className="text-xl select-none">🌍</span>
                    <div>
                      <div className="text-xs font-black text-zinc-100 uppercase tracking-wide flex items-center gap-2 flex-wrap">
                        <span>XP do Desafio 195 (Países por Raridade)</span>
                        <span className="text-[10px] font-mono text-emerald-300 bg-emerald-500/10 border border-emerald-500/30 px-2 py-0.2 rounded-full">
                          {countriesSource.totalConqueredCount}/195 países validados
                        </span>
                      </div>
                      <div className="text-[11px] text-zinc-400">
                        Filmes de 1 país pontuam na hora; coproduções pontuam após curadoria manual.
                      </div>
                    </div>
                  </div>
                  <span className="font-mono text-sm font-black text-emerald-300 bg-emerald-500/10 border border-emerald-500/30 px-3 py-1 rounded-xl self-start sm:self-auto">
                    +{countriesSource.totalXp.toLocaleString('pt-BR')} XP
                  </span>
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2">
                  {rarityKeys.map((rKey) => {
                    const meta = COUNTRY_RARITY_META[rKey];
                    const st = countriesSource.byRarity?.[rKey] || {
                      count: 0,
                      total: 0,
                      totalXp: 0,
                    };
                    return (
                      <div
                        key={rKey}
                        className="bg-zinc-950/80 border border-zinc-800 rounded-xl px-2.5 py-2 flex flex-col gap-0.5"
                      >
                        <div className="flex items-center justify-between text-[10px] font-black">
                          <span className={meta.color}>
                            {meta.icon} {meta.label}
                          </span>
                          <span className="font-mono text-zinc-400">
                            {st.count}/{st.total}
                          </span>
                        </div>
                        <div className="text-xs font-mono font-black text-zinc-100">
                          +{st.totalXp.toLocaleString('pt-BR')} XP
                        </div>
                        <div className="text-[9px] text-zinc-500 font-mono">
                          ({meta.xpEach} XP cada)
                        </div>
                      </div>
                    );
                  })}
                </div>

                {countriesSource.pendingCoproductionsCount > 0 && (
                  <div className="flex items-center justify-between gap-2 bg-amber-500/10 border border-amber-500/35 rounded-xl px-3 py-2 text-[11px] text-amber-200">
                    <span className="flex items-center gap-1.5">
                      <AlertCircle className="w-3.5 h-3.5 text-amber-400 shrink-0" />
                      <span>
                        Você tem{' '}
                        <strong>
                          {countriesSource.pendingCoproductionsCount} coprodução(ões)
                        </strong>{' '}
                        aguardando atribuição manual na Central de Curadoria para liberar XP de país!
                      </span>
                    </span>
                    {onNavigateTab && (
                      <button
                        type="button"
                        onClick={() => {
                          onNavigateTab('challenge');
                          onClose();
                        }}
                        className="font-black uppercase tracking-wider text-[10px] bg-amber-500 text-slate-950 px-2.5 py-1 rounded-lg shrink-0 cursor-pointer hover:bg-amber-400"
                      >
                        Curar Agora
                      </button>
                    )}
                  </div>
                )}
              </div>

              {/* Fonte 3: Troféus por Tiers */}
              <div className="bg-zinc-900/65 border border-zinc-800/90 rounded-2xl p-3.5 flex flex-col gap-3">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                  <div className="flex items-center gap-3">
                    <span className="text-xl select-none">🏆</span>
                    <div>
                      <div className="text-xs font-black text-zinc-100 uppercase tracking-wide">
                        XP de Troféus (Soma por Tiers)
                      </div>
                      <div className="text-[11px] text-zinc-400">
                        Bronze (15) • Prata (25) • Épico (40) • Ouro (70) • Mítico (105) • Platina (1.000) • Infinito ★ (55)
                      </div>
                    </div>
                  </div>
                  <span className="font-mono text-sm font-black text-purple-300 bg-purple-500/10 border border-purple-500/30 px-3 py-1 rounded-xl self-start sm:self-auto">
                    +{trophiesSource.totalXp.toLocaleString('pt-BR')} XP
                  </span>
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2">
                  {tierKeys.map((tKey) => {
                    const meta = TROPHY_TIER_META[tKey];
                    const st = trophiesSource.byTier?.[tKey] || { count: 0, totalXp: 0 };
                    return (
                      <div
                        key={tKey}
                        className="bg-zinc-950/80 border border-zinc-800 rounded-xl px-2.5 py-2 flex flex-col gap-0.5"
                      >
                        <div className="flex items-center justify-between text-[10px] font-black">
                          <span className={meta.color}>
                            {meta.icon} {meta.label}
                          </span>
                          <span className="font-mono text-zinc-400">{st.count}x</span>
                        </div>
                        <div className="text-xs font-mono font-black text-zinc-100">
                          +{st.totalXp.toLocaleString('pt-BR')} XP
                        </div>
                      </div>
                    );
                  })}
                </div>

                {(trophiesSource.extraStarsCount || 0) > 0 && (
                  <div className="flex items-center justify-between gap-2 rounded-xl border border-cyan-400/45 bg-gradient-to-r from-cyan-950/50 via-fuchsia-950/35 to-amber-950/40 px-3 py-2 text-[11px]">
                    <div className="flex items-center gap-2 font-black text-cyan-200">
                      <span>🌟</span>
                      <span>Estrelas Infinitas dos Troféus de Rank ({trophiesSource.extraStarsCount}★)</span>
                      <span className="font-mono text-[10px] text-cyan-300/80 font-normal">
                        • +55 XP cada
                      </span>
                    </div>
                    <span className="font-mono font-black text-amber-200">
                      +{(trophiesSource.extraStarsXp || 0).toLocaleString('pt-BR')} XP
                    </span>
                  </div>
                )}
              </div>

              {/* Fonte 4: Máquina do Tempo (Anos Conquistados + Relíquias de Décadas) */}
              <div className="bg-zinc-900/65 border border-cyan-500/25 rounded-2xl p-3.5 flex flex-col gap-3">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                  <div className="flex items-center gap-3">
                    <span className="text-xl select-none">⏳</span>
                    <div>
                      <div className="text-xs font-black text-zinc-100 uppercase tracking-wide flex items-center gap-2 flex-wrap">
                        <span>XP da Máquina do Tempo (Século do Cinema)</span>
                        <span className="text-[10px] font-mono text-cyan-300 bg-cyan-500/10 border border-cyan-500/30 px-2 py-0.2 rounded-full">
                          {timeMachineSource.totalConqueredYears}/{timeMachineSource.totalOfficialYears} anos restaurados
                        </span>
                      </div>
                      <div className="text-[11px] text-zinc-400">
                        Cada ano inédito do cinema gera XP pela raridade histórica + bônus progressivo de 100 a 1.100 XP por década completa.
                      </div>
                    </div>
                  </div>
                  <div className="flex items-center gap-2 self-start sm:self-auto">
                    {onNavigateTab && (
                      <button
                        type="button"
                        onClick={() => {
                          onNavigateTab('time_machine');
                          onClose();
                        }}
                        className="text-[10px] font-black uppercase tracking-wider px-2.5 py-1 rounded-lg bg-cyan-500/15 text-cyan-300 border border-cyan-500/35 hover:bg-cyan-500/25 transition-colors cursor-pointer"
                      >
                        Abrir Linha do Tempo
                      </button>
                    )}
                    <span className="font-mono text-sm font-black text-cyan-300 bg-cyan-500/10 border border-cyan-500/30 px-3 py-1 rounded-xl">
                      +{timeMachineSource.totalXp.toLocaleString('pt-BR')} XP
                    </span>
                  </div>
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2">
                  {timeMachineRarityKeys.map((rKey) => {
                    const meta = TIME_MACHINE_RARITY_META[rKey];
                    const st = timeMachineSource.byRarity?.[rKey] || {
                      count: 0,
                      total: 0,
                      totalXp: 0,
                    };
                    return (
                      <div
                        key={`tm_${rKey}`}
                        className="bg-zinc-950/80 border border-zinc-800 rounded-xl px-2.5 py-2 flex flex-col gap-0.5"
                      >
                        <div className="flex items-center justify-between text-[10px] font-black">
                          <span className={meta.color}>
                            {meta.icon} {meta.label}
                          </span>
                          <span className="font-mono text-zinc-400">
                            {st.count}/{st.total}
                          </span>
                        </div>
                        <div className="text-xs font-mono font-black text-zinc-100">
                          +{st.totalXp.toLocaleString('pt-BR')} XP
                        </div>
                        <div className="text-[9px] text-zinc-500 font-mono">
                          ({meta.xpEach} XP cada)
                        </div>
                      </div>
                    );
                  })}

                  <div className="bg-zinc-950/80 border border-amber-500/30 rounded-xl px-2.5 py-2 flex flex-col gap-0.5">
                    <div className="flex items-center justify-between text-[10px] font-black">
                      <span className="text-amber-300">🕰️ Décadas</span>
                      <span className="font-mono text-zinc-400">{completedDecadesCount}x</span>
                    </div>
                    <div className="text-xs font-mono font-black text-amber-200">
                      +{(timeMachineSource.decadesXp || 0).toLocaleString('pt-BR')} XP
                    </div>
                    <div className="text-[9px] text-zinc-500 font-mono">
                      (100 a 1.100 XP / década)
                    </div>
                  </div>
                </div>
              </div>

              {/* Fonte 5: Observatório Astral (Estrelas + Constelações + Portais + Legado do Antigo Universo) */}
              <div className="bg-zinc-900/65 border border-cyan-500/30 rounded-2xl p-3.5 flex flex-col gap-3">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                  <div className="flex items-center gap-3">
                    <span className="text-xl select-none">🔭</span>
                    <div>
                      <div className="text-xs font-black text-zinc-100 uppercase tracking-wide flex items-center gap-2 flex-wrap">
                        <span>XP do Observatório Astral</span>
                        <span className="text-[10px] font-mono text-cyan-300 bg-cyan-500/10 border border-cyan-500/30 px-2 py-0.2 rounded-full">
                          {observatorySource.starsHarvestedCount || 0} estrelas • {universesSource.completedSagasCount || 0}/{universesSource.totalSagasCount || 91} sagas no Códice
                        </span>
                      </div>
                      <div className="text-[11px] text-zinc-400">
                        XP &amp; Ouro ao colher estrelas do céu, bônus das constelações, portais galácticos e legado do antigo Códice.
                      </div>
                    </div>
                  </div>
                  <div className="flex items-center gap-2 self-start sm:self-auto">
                    {onNavigateTab && (
                      <button
                        type="button"
                        onClick={() => {
                          onNavigateTab('guilda', 'observatory');
                          onClose();
                        }}
                        className="text-[10px] font-black uppercase tracking-wider px-2.5 py-1 rounded-lg bg-cyan-500/15 text-cyan-300 border border-cyan-500/35 hover:bg-cyan-500/25 transition-colors cursor-pointer"
                      >
                        Abrir Observatório
                      </button>
                    )}
                    <span className="font-mono text-sm font-black text-cyan-300 bg-cyan-500/10 border border-cyan-500/30 px-3 py-1 rounded-xl">
                      +{(observatorySource.totalXp || 0).toLocaleString('pt-BR')} XP
                    </span>
                    <span className="font-mono text-sm font-black text-yellow-200 bg-yellow-500/15 border border-amber-400/45 px-2.5 py-1 rounded-xl">
                      +{goldObservatoryTotal.toLocaleString('pt-BR')} 🪙
                    </span>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                  <div className="bg-zinc-950/80 border border-zinc-800 rounded-xl px-2.5 py-2 flex flex-col gap-0.5">
                    <div className="flex items-center justify-between text-[10px] font-black">
                      <span className="text-cyan-300">✨ Estrelas &amp; Poderes</span>
                      <span className="font-mono text-zinc-400">{observatorySource.starsHarvestedCount || 0}x</span>
                    </div>
                    <div className="text-xs font-mono font-black text-zinc-100">
                      +{(Number(observatorySource.starsXp || 0) + Number(observatorySource.constellationsXp || 0)).toLocaleString('pt-BR')} XP
                    </div>
                    <div className="text-[9px] text-zinc-500 font-mono">
                      +{goldObservatoryTotal.toLocaleString('pt-BR')} 🪙 sideral
                    </div>
                  </div>

                  <div className="bg-zinc-950/80 border border-zinc-800 rounded-xl px-2.5 py-2 flex flex-col gap-0.5">
                    <div className="flex items-center justify-between text-[10px] font-black">
                      <span className="text-amber-300">🚀 Portais Galácticos</span>
                      <span className="font-mono text-zinc-400">{observatorySource.portalsOpenedCount || 0}x</span>
                    </div>
                    <div className="text-xs font-mono font-black text-zinc-100">
                      +{(observatorySource.portalsXp || 0).toLocaleString('pt-BR')} XP
                    </div>
                    <div className="text-[9px] text-zinc-500 font-mono">(Galáxias 2+: +5% local)</div>
                  </div>

                  <div className="bg-zinc-950/80 border border-indigo-500/30 rounded-xl px-2.5 py-2 flex flex-col gap-0.5">
                    <div className="flex items-center justify-between text-[10px] font-black">
                      <span className="text-indigo-300">🌌 Antigo Universo</span>
                      <span className="font-mono text-zinc-400">Legado</span>
                    </div>
                    <div className="text-xs font-mono font-black text-indigo-200">
                      +{(observatorySource.legacyCodexXp || 0).toLocaleString('pt-BR')} XP
                    </div>
                    <div className="text-[9px] text-zinc-500 font-mono">(XP preservado do Códice)</div>
                  </div>
                </div>
              </div>

              {/* Fonte 6: Calçada da Fama (XP computado exclusivamente ao abrir pacotes) */}
              <div className="bg-zinc-900/65 border border-amber-500/30 rounded-2xl p-3.5 flex flex-col gap-3">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                  <div className="flex items-center gap-3">
                    <span className="text-xl select-none">🌟</span>
                    <div>
                      <div className="text-xs font-black text-zinc-100 uppercase tracking-wide flex items-center gap-2 flex-wrap">
                        <span>XP da Calçada da Fama</span>
                        <span className="text-[10px] font-mono text-amber-300 bg-amber-500/10 border border-amber-500/30 px-2 py-0.2 rounded-full">
                          {walkOfFameSource.claimedStarsCount || 0} estrelas resgatadas • {walkOfFameSource.totalClaimedExtraStars || 0} ★
                        </span>
                      </div>
                      <div className="text-[11px] text-zinc-400">
                        Marcos de 15% a 90% (+20 a +105 XP) e bônus de +60 XP por ★ (a cada 2 filmes extras), computados ao abrir pacotes.
                      </div>
                    </div>
                  </div>
                  <div className="flex items-center gap-2 self-start sm:self-auto">
                    {onNavigateTab && (
                      <button
                        type="button"
                        onClick={() => {
                          onNavigateTab('walk_of_fame');
                          onClose();
                        }}
                        className="text-[10px] font-black uppercase tracking-wider px-2.5 py-1 rounded-lg bg-amber-500/15 text-amber-300 border border-amber-500/35 hover:bg-amber-500/25 transition-colors cursor-pointer"
                      >
                        Abrir Álbum
                      </button>
                    )}
                    <span className="font-mono text-sm font-black text-amber-300 bg-amber-500/10 border border-amber-500/30 px-3 py-1 rounded-xl">
                      +{(walkOfFameSource.totalXp || 0).toLocaleString('pt-BR')} XP
                    </span>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                  <div className="bg-zinc-950/80 border border-zinc-800 rounded-xl px-2.5 py-2 flex flex-col gap-0.5">
                    <div className="flex items-center justify-between text-[10px] font-black">
                      <span className="text-amber-300">🎟️ Marcos Desbloqueados</span>
                      <span className="font-mono text-zinc-400">{walkOfFameSource.claimedStarsCount || 0}x</span>
                    </div>
                    <div className="text-xs font-mono font-black text-zinc-100">
                      +{(walkOfFameSource.milestonesXp || 0).toLocaleString('pt-BR')} XP
                    </div>
                    <div className="text-[9px] text-zinc-500 font-mono">(15% +20 XP até 90% +105 XP)</div>
                  </div>

                  <div className="bg-zinc-950/80 border border-yellow-500/30 rounded-xl px-2.5 py-2 flex flex-col gap-0.5">
                    <div className="flex items-center justify-between text-[10px] font-black">
                      <span className="text-yellow-300">★ Estrelas Além do Teto</span>
                      <span className="font-mono text-zinc-400">{walkOfFameSource.totalClaimedExtraStars || 0}★</span>
                    </div>
                    <div className="text-xs font-mono font-black text-yellow-200">
                      +{(walkOfFameSource.extraStarsXp || 0).toLocaleString('pt-BR')} XP
                    </div>
                    <div className="text-[9px] text-zinc-500 font-mono">(60 XP / ★ a cada 2 filmes extras)</div>
                  </div>

                  <div className="bg-zinc-950/80 border border-rose-500/30 rounded-xl px-2.5 py-2 flex flex-col gap-0.5">
                    <div className="flex items-center justify-between text-[10px] font-black">
                      <span className="text-rose-300">🌟 Aura CAR (Coladas)</span>
                      <span className="font-mono text-zinc-400">{walkOfFameSource.stuckCount || 0} col.</span>
                    </div>
                    <div className="text-xs font-mono font-black text-rose-200">
                      +{Number(walkOfFameSource.carPoints || 0).toFixed(1)} CAR
                    </div>
                    <div className="text-[9px] text-zinc-500 font-mono">(D +0.1 até SS +0.7 • X +0.5)</div>
                  </div>
                </div>
              </div>

              {/* Fonte 7: Sessão Secreta (Cartas Misteriosas da Planilha) */}
              <div className="bg-zinc-900/65 border border-fuchsia-500/30 rounded-2xl p-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                <div className="flex items-center gap-3">
                  <span className="text-xl select-none">🃏</span>
                  <div>
                    <div className="text-xs font-black text-zinc-100 uppercase tracking-wide flex items-center gap-2 flex-wrap">
                      <span>XP da Sessão Secreta</span>
                      <span className="text-[10px] font-mono text-fuchsia-300 bg-fuchsia-500/10 border border-fuchsia-500/30 px-2 py-0.2 rounded-full">
                        {secretDrawSource.completedCount || 0} cartas concluídas
                      </span>
                    </div>
                    <div className="text-[11px] text-zinc-400">
                      Recompensas extras ao assistir e cadastrar cartas sorteadas (Comum 35 até Exótico 150 XP).
                    </div>
                  </div>
                </div>
                <div className="flex items-center gap-2 self-start sm:self-auto">
                  {onNavigateTab && (
                    <button
                      type="button"
                      onClick={() => {
                        onNavigateTab('guilda', 'secret_draw');
                        onClose();
                      }}
                      className="text-[10px] font-black uppercase tracking-wider px-2.5 py-1 rounded-lg bg-fuchsia-500/15 text-fuchsia-300 border border-fuchsia-500/35 hover:bg-fuchsia-500/25 transition-colors cursor-pointer"
                    >
                      Abrir Sessão
                    </button>
                  )}
                  <span className="font-mono text-sm font-black text-fuchsia-300 bg-fuchsia-500/10 border border-fuchsia-500/30 px-3 py-1 rounded-xl">
                    +{(secretDrawSource.totalXp || 0).toLocaleString('pt-BR')} XP
                  </span>
                  <span className="font-mono text-sm font-black text-amber-200 bg-amber-500/15 border border-amber-400/40 px-2.5 py-1 rounded-xl">
                    +{goldSecretTotal.toLocaleString('pt-BR')} 🪙
                  </span>
                </div>
              </div>

              {/* Fonte 8: Quimera Cinéfila */}
              <div className="bg-zinc-900/65 border border-emerald-500/30 rounded-2xl p-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                <div className="flex items-center gap-3">
                  <span className="text-xl select-none">🧬</span>
                  <div>
                    <div className="text-xs font-black text-zinc-100 uppercase tracking-wide flex items-center gap-2 flex-wrap">
                      <span>XP &amp; Ouro da Quimera Cinéfila</span>
                      <span className="text-[10px] font-mono text-emerald-300 bg-emerald-500/10 border border-emerald-500/30 px-2 py-0.2 rounded-full">
                        {chimeraSource.claimedCount ?? chimeraSource.completedCount ?? 0} quimeras despertadas
                      </span>
                    </div>
                    <div className="text-[11px] text-zinc-400">
                      Contratos híbridos de Era + Bloco + Gênero + Tag com bônus Jackpot e Cartas de Tarô.
                    </div>
                  </div>
                </div>
                <div className="flex items-center gap-2 flex-wrap self-start sm:self-auto">
                  {onNavigateTab && (
                    <button
                      type="button"
                      onClick={() => {
                        onNavigateTab('guilda', 'chimera');
                        onClose();
                      }}
                      className="text-[10px] font-black uppercase tracking-wider px-2.5 py-1 rounded-lg bg-emerald-500/15 text-emerald-300 border border-emerald-500/35 hover:bg-emerald-500/25 transition-colors cursor-pointer"
                    >
                      Abrir Quimera
                    </button>
                  )}
                  <span className="font-mono text-sm font-black text-emerald-300 bg-emerald-500/10 border border-emerald-500/30 px-3 py-1 rounded-xl">
                    +{(chimeraSource.totalXp || 0).toLocaleString('pt-BR')} XP
                  </span>
                  <span className="font-mono text-sm font-black text-amber-200 bg-amber-500/15 border border-amber-400/40 px-2.5 py-1 rounded-xl">
                    +{goldChimeraTotal.toLocaleString('pt-BR')} 🪙
                  </span>
                </div>
              </div>

              {/* Fonte 9: Bingo Mensal 4×4 */}
              <div className="bg-zinc-900/65 border border-amber-500/30 rounded-2xl p-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                <div className="flex items-center gap-3">
                  <span className="text-xl select-none">🎯</span>
                  <div>
                    <div className="text-xs font-black text-zinc-100 uppercase tracking-wide flex items-center gap-2 flex-wrap">
                      <span>XP &amp; Ouro do Bingo Mensal 4×4</span>
                      <span className="text-[10px] font-mono text-amber-300 bg-amber-500/10 border border-amber-500/30 px-2 py-0.2 rounded-full">
                        {bingoSource.claimedRewardsCount || 0} recompensas ({bingoSource.completedBoardsCount || 0} cartelas 16/16)
                      </span>
                    </div>
                    <div className="text-[11px] text-zinc-400">
                      Casas, linhas (+75 XP) e cartela cheia 4×4 (+200 XP) conectando todo o catálogo.
                    </div>
                  </div>
                </div>
                <div className="flex items-center gap-2 flex-wrap self-start sm:self-auto">
                  {onNavigateTab && (
                    <button
                      type="button"
                      onClick={() => {
                        onNavigateTab('guilda', 'bingo');
                        onClose();
                      }}
                      className="text-[10px] font-black uppercase tracking-wider px-2.5 py-1 rounded-lg bg-amber-500/15 text-amber-300 border border-amber-500/35 hover:bg-amber-500/25 transition-colors cursor-pointer"
                    >
                      Abrir Bingo
                    </button>
                  )}
                  <span className="font-mono text-sm font-black text-amber-300 bg-amber-500/10 border border-amber-500/30 px-3 py-1 rounded-xl">
                    +{(bingoSource.totalXp || 0).toLocaleString('pt-BR')} XP
                  </span>
                  <span className="font-mono text-sm font-black text-yellow-200 bg-yellow-500/15 border border-amber-400/45 px-2.5 py-1 rounded-xl">
                    +{goldBingoTotal.toLocaleString('pt-BR')} 🪙
                  </span>
                </div>
              </div>
            </div>
          </section>

          {/* 4. EXTRATO OFICIAL DA ECONOMIA DE OURO (GANHOS, GASTOS & FONTES) */}
          <section className="flex flex-col gap-3 pt-1 border-t border-zinc-800/80">
            <div className="flex items-center justify-between gap-2 flex-wrap">
              <h3 className="text-[11px] font-black uppercase tracking-widest text-amber-300 flex items-center gap-1.5">
                <span>🪙</span> Extrato Oficial do Ouro do Bazar (Dois Extremos • Teto 25 🪙)
              </h3>
              {onNavigateTab && (
                <button
                  type="button"
                  onClick={() => {
                    onNavigateTab('guilda', 'bazaar');
                    onClose();
                  }}
                  className="text-[11px] font-bold text-amber-400 hover:text-amber-300 flex items-center gap-0.5 cursor-pointer"
                >
                  Ir ao Bazar <ChevronRight className="w-3.5 h-3.5" />
                </button>
              )}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
              <div className="rounded-2xl bg-emerald-950/25 border border-emerald-500/35 p-3">
                <div className="text-[10px] font-black uppercase tracking-wider text-emerald-300">
                  Ouro Ganho Total
                </div>
                <div className="text-lg font-mono font-black text-white mt-0.5">
                  +{totalGoldEarned.toLocaleString('pt-BR')} 🪙
                </div>
              </div>
              <div className="rounded-2xl bg-rose-950/25 border border-rose-500/35 p-3">
                <div className="text-[10px] font-black uppercase tracking-wider text-rose-300">
                  Ouro Gasto no Bazar
                </div>
                <div className="text-lg font-mono font-black text-rose-200 mt-0.5">
                  -{totalGoldSpent.toLocaleString('pt-BR')} 🪙
                </div>
              </div>
              <div className="rounded-2xl bg-amber-950/30 border border-amber-400/50 p-3">
                <div className="text-[10px] font-black uppercase tracking-wider text-amber-300">
                  Saldo Atual Disponível
                </div>
                <div className="text-lg font-mono font-black text-amber-200 mt-0.5">
                  🪙 {currentCoinsBalance.toLocaleString('pt-BR')}
                </div>
              </div>
            </div>

            {/* Tabela dos Dois Extremos (Filmes Cadastrados por Faixa de Votos TMDB) */}
            <div className="rounded-2xl bg-zinc-900/70 border border-amber-500/30 p-3.5 flex flex-col gap-2.5">
              <div className="flex items-center justify-between gap-2 flex-wrap">
                <div>
                  <span className="text-xs font-black text-zinc-100 block">
                    🎬 Novos Filmes Cadastrados (Curva dos Dois Extremos • Teto 25 🪙)
                  </span>
                  <span className="text-[10px] text-zinc-400">
                    Contabiliza novos cadastros a partir de agora (não retroativo aos filmes antigos)
                  </span>
                </div>
                <span className="text-xs font-mono font-black text-amber-300">
                  +{goldMoviesTotal.toLocaleString('pt-BR')} 🪙 ({goldEconomy?.sources?.movies?.count ?? 0} novo(s))
                </span>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                {MOVIE_GOLD_BAND_ORDER.map((bandKey) => {
                  const meta = MOVIE_GOLD_BAND_META[bandKey];
                  const row = moviesGoldByBand[bandKey] || { count: 0, totalGold: 0 };
                  return (
                    <div
                      key={bandKey}
                      className="rounded-xl bg-zinc-950/85 border border-zinc-800 px-2.5 py-2 flex flex-col gap-0.5"
                    >
                      <div className="flex items-center justify-between gap-1 text-[10px] font-black">
                        <span className={meta.color}>
                          {meta.icon} {meta.shortLabel}
                        </span>
                        <span className="font-mono text-zinc-400">{meta.coinsEach} 🪙/un</span>
                      </div>
                      <div className="flex items-center justify-between text-xs font-mono font-black mt-0.5">
                        <span className="text-zinc-200">{row.count || 0}×</span>
                        <span className="text-amber-300">+{(row.totalGold || 0).toLocaleString('pt-BR')} 🪙</span>
                      </div>
                    </div>
                  );
                })}
              </div>

              {/* Resumo das demais fontes de Ouro */}
              <div className="grid grid-cols-2 sm:grid-cols-5 gap-2 pt-1">
                <div className="rounded-xl bg-zinc-950/85 border border-fuchsia-500/30 px-2.5 py-1.5 text-[11px] flex items-center justify-between">
                  <span className="text-fuchsia-300 font-bold">🃏 Secreta</span>
                  <span className="font-mono font-black text-amber-200">+{goldSecretTotal} 🪙</span>
                </div>
                <div className="rounded-xl bg-zinc-950/85 border border-emerald-500/30 px-2.5 py-1.5 text-[11px] flex items-center justify-between">
                  <span className="text-emerald-300 font-bold">🧬 Quimera</span>
                  <span className="font-mono font-black text-amber-200">+{goldChimeraTotal} 🪙</span>
                </div>
                <div className="rounded-xl bg-zinc-950/85 border border-amber-500/30 px-2.5 py-1.5 text-[11px] flex items-center justify-between">
                  <span className="text-amber-300 font-bold">🎯 Bingo</span>
                  <span className="font-mono font-black text-amber-200">+{goldBingoTotal} 🪙</span>
                </div>
                <div className="rounded-xl bg-zinc-950/85 border border-cyan-500/30 px-2.5 py-1.5 text-[11px] flex items-center justify-between">
                  <span className="text-cyan-300 font-bold">🔭 Observat.</span>
                  <span className="font-mono font-black text-amber-200">+{goldObservatoryTotal} 🪙</span>
                </div>
                <div className="rounded-xl bg-zinc-950/85 border border-purple-500/30 px-2.5 py-1.5 text-[11px] flex items-center justify-between">
                  <span className="text-purple-300 font-bold">🎰 Caixas ({mysteryBoxesOpened})</span>
                  <span className="font-mono font-black text-amber-200">+{goldMysteryTotal} 🪙</span>
                </div>
              </div>
            </div>
          </section>
        </div>
      </div>
    </div>
  );

  if (typeof document !== 'undefined') {
    return createPortal(modalContent, document.body);
  }
  return modalContent;
}
