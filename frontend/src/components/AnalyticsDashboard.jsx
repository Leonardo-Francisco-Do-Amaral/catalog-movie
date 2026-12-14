import React, { useState, useMemo, useEffect } from 'react';
import axios from 'axios';
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
} from 'recharts';
import {
  Film,
  Clock,
  Star,
  Calendar,
  Shield,
  Trophy,
  Target,
  Sparkles,
  TrendingUp,
  Zap,
  ChevronRight,
  ChevronDown,
  ChevronUp,
  AlertTriangle,
  Lock,
  Save,
} from 'lucide-react';
import { getCountryIsoFromName } from './InteractiveGlobe3D';
import { formatCycleKeyLabel } from '../utils/cycleCountdown';
import {
  TROPHY_TIER_META,
  COUNTRY_RARITY_META,
  TIME_MACHINE_RARITY_META,
  MOVIE_GOLD_BAND_META,
  MOVIE_GOLD_BAND_ORDER,
  computeMoviesGoldSummaryClient,
} from '../utils/xpSystem';
import {
  MONTH_NAMES,
  computeRatingsPantheon,
  computeExtremeRecords,
  computeSaveCheckpoints,
  computeYearShowdown,
  computeRpgAndGuilds,
  computeUniverseOverview,
  computeUniverseRelics,
  computeMultiYearEvolution,
  computeRatingsLab,
  computeInteractiveGuilds,
  computeCatalogLabMetrics,
  SECRET_DRAW_SOR_BY_DIFFICULTY,
} from '../utils/analyticsEngine';
import PosterThumb from './analytics/PosterThumb';
import EvolutionLabSection from './analytics/EvolutionLabSection';
import RatingsLabSection from './analytics/RatingsLabSection';
import InteractiveGuildsSection from './analytics/InteractiveGuildsSection';
import CatalogLabSection from './analytics/CatalogLabSection';
import {
  ACTOR_RANK_ORDER,
  DIRECTOR_RANK_ORDER,
  WALK_RANK_DISPLAY_META,
  resolveWalkRpgRank,
  resolveWalkRpgRankFromTier,
} from '../utils/walkOfFameStickers';
import { API_BASE_URL } from '../utils/apiConfig';

const CanisterBar = (props) => {
  const { fill, x, y, width, height } = props;
  if (!height || !width) return null;
  return (
    <g>
      <rect x={x} y={y} width={width} height={height} rx={4} fill={fill} opacity={0.16} />
      <rect x={x} y={y} width={width} height={height} rx={4} fill="none" stroke={fill} strokeWidth={1.5} />
      <rect x={x + 2} y={y + 2} width={Math.max(0, width - 4)} height={Math.max(0, height - 4)} rx={2} fill={fill} opacity={0.82} />
      <line x1={x + 4} y1={y + 4} x2={x + 4} y2={y + height - 4} stroke="rgba(255,255,255,0.45)" strokeWidth={1} />
    </g>
  );
};

const WALK_RANK_ACCENT_STYLES = {
  rose: {
    xpText: 'text-rose-300',
  },
  amber: {
    xpText: 'text-amber-300',
  },
  cyan: {
    xpText: 'text-cyan-300',
  },
};

function WalkRankBreakdownList({
  rows = [],
  lockedCount = 0,
  lockedHint = '< 15%',
  isDirector = false,
  accent = 'rose',
  entityLabel = null,
}) {
  const accentStyle = WALK_RANK_ACCENT_STYLES[accent] || WALK_RANK_ACCENT_STYLES.rose;
  const resolvedEntityLabel = entityLabel || (isDirector ? 'cineasta(s)' : 'estrela(s)');

  return (
    <div className="flex flex-col gap-1.5">
      {rows.map((r) => {
        const xpVal = Number(r.xp || 0);
        return (
          <div
            key={r.rank}
            className="rounded-xl bg-zinc-900/70 border border-zinc-800/90 px-2.5 py-1.5 flex flex-col gap-1"
          >
            <div className="flex items-center justify-between text-[11px] gap-2">
              <div className="flex items-center gap-1.5 min-w-0">
                <span
                  className={`px-1.5 py-0.5 rounded border text-[9px] font-black uppercase tracking-wider shrink-0 ${r.badgeClass}`}
                >
                  RANK {r.rank}
                </span>
                <span className="text-[11px] font-mono text-zinc-400 truncate">
                  {r.hint}
                  {r.poolTotal != null ? ` (${r.poolTotal})` : ''}
                </span>
              </div>

              <div className="flex items-center gap-1.5 shrink-0 font-mono text-[11px] font-bold">
                <span className={r.stuck > 0 ? 'text-zinc-200' : 'text-zinc-500'}>
                  {r.stuck} col.
                </span>
                <span className={xpVal > 0 ? accentStyle.xpText : 'text-zinc-500'}>
                  +{xpVal.toLocaleString('pt-BR')} XP
                </span>
              </div>
            </div>

            <div className="w-full h-1 rounded-full bg-zinc-950 overflow-hidden">
              <div
                className={`h-full rounded-full bg-gradient-to-r ${r.barGradient} transition-all`}
                style={{ width: `${r.barPct}%` }}
              />
            </div>
          </div>
        );
      })}
      <div className="rounded-xl bg-zinc-900/45 border border-zinc-800/70 px-2.5 py-1 flex items-center justify-between text-[10px] font-mono text-zinc-400">
        <span>🔒 Bloqueadas ({lockedHint} • Rank E)</span>
        <span className="font-bold text-zinc-300">
          {lockedCount} {resolvedEntityLabel}
        </span>
      </div>
    </div>
  );
}

const RARITY_CARD_THEMES = {
  mythic: {
    border: 'border-rose-500/50 hover:border-rose-400',
    bg: 'from-rose-950/35 via-zinc-950 to-zinc-950',
    badge: 'bg-rose-500/20 border-rose-400/50 text-rose-200',
    stat: 'bg-rose-500/20 border-rose-400/50 text-rose-200',
    glow: 'shadow-[0_0_28px_rgba(244,63,94,0.15)]',
  },
  legendary: {
    border: 'border-amber-500/50 hover:border-amber-400',
    bg: 'from-amber-950/30 via-zinc-950 to-zinc-950',
    badge: 'bg-amber-500/20 border-amber-400/50 text-amber-200',
    stat: 'bg-amber-500/20 border-amber-400/50 text-amber-200',
    glow: 'shadow-[0_0_28px_rgba(245,158,11,0.14)]',
  },
  epic: {
    border: 'border-purple-500/50 hover:border-purple-400',
    bg: 'from-purple-950/30 via-zinc-950 to-zinc-950',
    badge: 'bg-purple-500/20 border-purple-400/50 text-purple-200',
    stat: 'bg-purple-500/20 border-purple-400/50 text-purple-200',
    glow: 'shadow-[0_0_26px_rgba(168,85,247,0.14)]',
  },
  rare: {
    border: 'border-cyan-500/50 hover:border-cyan-400',
    bg: 'from-cyan-950/30 via-zinc-950 to-zinc-950',
    badge: 'bg-cyan-500/20 border-cyan-400/50 text-cyan-200',
    stat: 'bg-cyan-500/20 border-cyan-400/50 text-cyan-200',
    glow: 'shadow-[0_0_24px_rgba(34,211,238,0.12)]',
  },
};

const SLOT_ACCENTS = {
  emerald: 'border-emerald-500/55 bg-emerald-950/20 text-emerald-200',
  amber: 'border-amber-400/65 bg-amber-950/20 text-amber-200',
  purple: 'border-purple-500/55 bg-purple-950/20 text-purple-200',
  rose: 'border-rose-500/60 bg-rose-950/20 text-rose-200',
  sky: 'border-sky-500/50 bg-sky-950/20 text-sky-200',
  cyan: 'border-cyan-500/50 bg-cyan-950/20 text-cyan-200',
};

function ExtremeRecordCard({ rec }) {
  const theme = RARITY_CARD_THEMES[rec.rarity] || RARITY_CARD_THEMES.rare;
  const variants =
    Array.isArray(rec.tiedVariants) && rec.tiedVariants.length > 0
      ? rec.tiedVariants
      : [{ movie: rec.movie, statBadge: rec.statBadge, statDetail: rec.statDetail, flagCode: rec.flagCode || null }];
  const hasTies = variants.length > 1;
  const [activeIdx, setActiveIdx] = useState(0);
  const [flipPhase, setFlipPhase] = useState('idle'); // 'idle' | 'out' | 'in'

  const safeIdx = activeIdx % variants.length;
  const activeVariant = variants[safeIdx];

  const handleCardClick = () => {
    if (!hasTies || flipPhase !== 'idle') return;
    setFlipPhase('out');
    setTimeout(() => {
      setActiveIdx((prev) => (prev + 1) % variants.length);
      setFlipPhase('in');
      setTimeout(() => {
        setFlipPhase('idle');
      }, 190);
    }, 150);
  };

  const flipAnimStyle =
    flipPhase === 'out'
      ? { animation: 'analyticsCardFlipOut 150ms ease-in forwards' }
      : flipPhase === 'in'
        ? { animation: 'analyticsCardFlipIn 190ms ease-out forwards' }
        : undefined;

  return (
    <div
      onClick={handleCardClick}
      role={hasTies ? 'button' : undefined}
      tabIndex={hasTies ? 0 : undefined}
      onKeyDown={
        hasTies
          ? (e) => {
              if (e.key === 'Enter' || e.key === ' ') {
                e.preventDefault();
                handleCardClick();
              }
            }
          : undefined
      }
      title={hasTies ? `Empate entre ${variants.length} filmes — clique para virar e ver o próximo!` : undefined}
      style={flipAnimStyle}
      className={`rounded-2xl border bg-gradient-to-br ${theme.bg} ${theme.border} ${theme.glow} p-4 flex flex-col justify-between gap-3 transition-all duration-300 ${
        hasTies
          ? 'cursor-pointer hover:-translate-y-1 hover:brightness-110 ring-1 ring-white/10 hover:ring-amber-400/45 select-none'
          : 'hover:-translate-y-1'
      }`}
    >
      <div className="flex flex-col gap-2.5">
        <div className="flex items-center justify-between gap-2">
          <span className={`text-[9px] font-black uppercase tracking-wider px-2 py-0.5 rounded-md border ${theme.badge}`}>
            {rec.rarityLabel}
          </span>
          <div className="flex items-center gap-1.5 shrink-0">
            {hasTies && (
              <span className="text-[9px] font-mono font-black px-1.5 py-0.5 rounded bg-amber-500/20 border border-amber-400/50 text-amber-200">
                🔄 {safeIdx + 1}/{variants.length}
              </span>
            )}
            <span className="text-lg">{rec.icon}</span>
          </div>
        </div>

        <div>
          <h3 className="text-xs uppercase font-black tracking-wider text-zinc-300">
            {rec.title}
          </h3>
          <p className="text-[11px] text-zinc-500">{rec.subtitle}</p>
        </div>

        {/* Filme Detentor */}
        <div className="flex items-center gap-3 bg-black/40 border border-white/10 rounded-xl p-2.5">
          <PosterThumb
            url={activeVariant.movie?.poster_url}
            title={activeVariant.movie?.title}
            className="w-12 h-17 rounded-lg"
          />
          <div className="min-w-0 flex-1">
            <div className="text-sm font-black text-white line-clamp-2 leading-tight">
              {activeVariant.movie?.title}
            </div>
            <div className="flex items-center gap-1.5 flex-wrap mt-1.5">
              {activeVariant.flagCode && (
                <img
                  src={`https://flagcdn.com/w40/${String(activeVariant.flagCode).toLowerCase()}.png`}
                  alt=""
                  className="w-4 h-3 object-cover rounded-sm border border-white/25 shrink-0"
                />
              )}
              <span className={`inline-block text-[11px] font-mono font-black px-2 py-0.5 rounded-md border ${theme.stat}`}>
                {activeVariant.statBadge}
              </span>
            </div>
          </div>
        </div>
      </div>

      <div className="flex flex-col gap-1 pt-2 border-t border-zinc-800/80">
        <div className="text-[11px] text-zinc-300 line-clamp-2">{activeVariant.statDetail}</div>
        {hasTies ? (
          <div className="text-[10px] font-mono font-bold text-amber-300/90 flex items-center justify-between gap-2">
            <span className="truncate">{rec.tieSummary || `Empate (${variants.length} filmes)`}</span>
            <span className="shrink-0">Clique p/ virar ↻</span>
          </div>
        ) : (
          rec.runnerUp && (
            <div className="text-[10px] font-mono text-zinc-500 truncate">
              {rec.runnerUp}
            </div>
          )
        )}
      </div>
    </div>
  );
}

export default function AnalyticsDashboard({
  movies = [],
  xpStatus: xpStatusProp = null,
  onNavigateTab,
}) {
  const [selectedYear, setSelectedYear] = useState('Geral');
  const [activeWing, setActiveWing] = useState('all');
  const [checkpointMode, setCheckpointMode] = useState('registration'); // 'registration' | 'watched'
  const [compareMode, setCompareMode] = useState('combined'); // 'combined' | 'grid' | 'table'
  const [showRpgSubsystems, setShowRpgSubsystems] = useState(false);
  const [showRelicsMuseum, setShowRelicsMuseum] = useState(false);
  const [showCheckpointsTimeline, setShowCheckpointsTimeline] = useState(false);

  const [liveXp, setLiveXp] = useState(xpStatusProp);
  const [trophiesList, setTrophiesList] = useState([]);
  const [worldOriginMap, setWorldOriginMap] = useState({});
  const [universeCodex, setUniverseCodex] = useState(null);
  const [walkOfFameData, setWalkOfFameData] = useState(null);
  const [secretDrawData, setSecretDrawData] = useState(null);
  const [chimeraData, setChimeraData] = useState(null);
  const [bingoData, setBingoData] = useState(null);
  const [bazaarData, setBazaarData] = useState(null);
  const [countryViewMode, setCountryViewMode] = useState('coproductions'); // 'coproductions' | 'origin'

  const isYearFilterActive = selectedYear !== 'Geral';

  const sectionTabs = useMemo(() => {
    if (isYearFilterActive) {
      return [
        { id: 'all', label: `✨ Temporada ${selectedYear}` },
        { id: 'evolution', label: '📈 Comparar Temporadas' },
        { id: 'pantheon', label: '🎛️ Notas & Divergências' },
        { id: 'catalog_lab', label: '⏱️ Idade, Duração & Saúde' },
        { id: 'years', label: '📅 Ritmo & Décadas' },
        { id: 'guilds', label: '🎙️ Áudio, Países & Guildas' },
      ];
    }
    return [
      { id: 'all', label: '🧪 Laboratório Geral' },
      { id: 'evolution', label: '📈 Evolução Multi-Ano' },
      { id: 'pantheon', label: '🎛️ Notas & Divergências' },
      { id: 'catalog_lab', label: '⏱️ Idade, Duração & Saúde' },
      { id: 'years', label: '📅 Ritmo & Décadas' },
      { id: 'guilds', label: '🎙️ Áudio, Países & Guildas' },
      { id: 'relics', label: '💎 Relíquias & Recordes' },
      { id: 'checkpoints', label: '💾 Checkpoints (#1, #50...)' },
      { id: 'xp_rpg', label: '⚡ Resumo RPG & XP' },
    ];
  }, [isYearFilterActive, selectedYear]);

  // Se trocar para um ano específico e estiver numa aba exclusiva da visão geral, volta para 'all'
  useEffect(() => {
    if (
      isYearFilterActive &&
      (activeWing === 'xp_rpg' || activeWing === 'relics' || activeWing === 'checkpoints')
    ) {
      setActiveWing('all');
    }
  }, [isYearFilterActive, activeWing]);

  useEffect(() => {
    if (xpStatusProp) setLiveXp(xpStatusProp);
  }, [xpStatusProp]);

  // Busca dados oficiais de XP e Troféus do servidor (com fallback local instantâneo)
  useEffect(() => {
    let mounted = true;
    const loadServerInsights = async () => {
      try {
        const [xpRes, trRes, worldRes, uniRes, wofRes, secretRes, chimeraRes, bingoRes, bazaarRes] = await Promise.allSettled([
          axios.get(`${API_BASE_URL}/xp`),
          axios.get(`${API_BASE_URL}/trophies`),
          axios.get(`${API_BASE_URL}/challenge/world-195`),
          axios.get(`${API_BASE_URL}/universes`),
          axios.get(`${API_BASE_URL}/walk-of-fame?view=summary`),
          axios.get(`${API_BASE_URL}/secret-draw/status`),
          axios.get(`${API_BASE_URL}/chimeras/status`),
          axios.get(`${API_BASE_URL}/bingo/status`),
          axios.get(`${API_BASE_URL}/guild-bazaar/status`),
        ]);
        if (!mounted) return;
        if (xpRes.status === 'fulfilled' && xpRes.value.data?.success && xpRes.value.data?.data) {
          setLiveXp(xpRes.value.data.data);
        }
        if (bazaarRes.status === 'fulfilled' && bazaarRes.value.data?.success && bazaarRes.value.data?.data) {
          setBazaarData(bazaarRes.value.data.data);
        }
        if (uniRes.status === 'fulfilled' && uniRes.value.data?.success && uniRes.value.data?.data) {
          setUniverseCodex(uniRes.value.data.data);
        }
        if (wofRes.status === 'fulfilled' && wofRes.value.data?.success && wofRes.value.data?.data) {
          setWalkOfFameData(wofRes.value.data.data);
        }
        if (secretRes.status === 'fulfilled' && secretRes.value.data?.success && secretRes.value.data?.data) {
          setSecretDrawData(secretRes.value.data.data);
        }
        if (chimeraRes.status === 'fulfilled' && chimeraRes.value.data?.success && chimeraRes.value.data?.data) {
          setChimeraData(chimeraRes.value.data.data);
        }
        if (bingoRes.status === 'fulfilled' && bingoRes.value.data?.success && bingoRes.value.data?.data) {
          setBingoData(bingoRes.value.data.data);
        }
        if (worldRes.status === 'fulfilled' && worldRes.value.data?.success && worldRes.value.data?.data?.catalogMovies) {
          const countryMetaByCode = {};
          (worldRes.value.data.data.countries || []).forEach((c) => {
            if (c?.code) countryMetaByCode[String(c.code).toLowerCase()] = c;
          });
          const originLookup = {};
          worldRes.value.data.data.catalogMovies.forEach((cm) => {
            if (cm?.movie_id == null) return;
            const matchedRef = (cm.coproductionCountries || []).find(
              (ref) => ref.code === cm.primaryCountryCode
            );
            const pCode = cm.primaryCountryCode ? String(cm.primaryCountryCode).toLowerCase() : null;
            const countryMeta = pCode ? countryMetaByCode[pCode] : null;
            originLookup[String(cm.movie_id)] = {
              name: cm.primaryCountryName || countryMeta?.name || null,
              code: pCode,
              iso: matchedRef?.flagCode || pCode || null,
              rarityTier: matchedRef?.rarityTier || countryMeta?.rarityTier || null,
              isCountryChampion: Boolean(countryMeta?.champion?.movie_id === cm.movie_id),
            };
          });
          setWorldOriginMap(originLookup);
        }
        if (trRes.status === 'fulfilled' && trRes.value.data?.success && trRes.value.data?.data?.trophies) {
          setTrophiesList(trRes.value.data.data.trophies);
          return;
        }
      } catch {
        // Servidor indisponível; mantém trophiesList atual
      }
    };
    loadServerInsights();

    const onSync = (e) => {
      if (e?.detail && mounted) {
        setLiveXp(e.detail);
        if (e.detail.goldEconomy && e.detail.goldEconomy.coinsBalance !== undefined) {
          setBazaarData((prev) =>
            prev
              ? {
                  ...prev,
                  coinsBalance: e.detail.goldEconomy.coinsBalance,
                  goldBreakdown: e.detail.goldEconomy,
                }
              : prev
          );
        }
      }
    };
    const onBazaarSync = (e) => {
      if (e?.detail && mounted) setBazaarData(e.detail);
    };
    window.addEventListener('cine-xp-status-sync', onSync);
    window.addEventListener('cine-harlequin-profile-sync', onBazaarSync);
    return () => {
      mounted = false;
      window.removeEventListener('cine-xp-status-sync', onSync);
      window.removeEventListener('cine-harlequin-profile-sync', onBazaarSync);
    };
  }, [movies]);

  // Anos disponíveis (year_seen)
  const availableYears = useMemo(() => {
    const yearsSet = new Set();
    movies.forEach((m) => {
      if (m.year_seen) yearsSet.add(String(m.year_seen));
    });
    return Array.from(yearsSet).sort((a, b) => b.localeCompare(a));
  }, [movies]);

  // Filmes filtrados pela temporada selecionada
  const filteredMovies = useMemo(() => {
    if (selectedYear === 'Geral') return movies;
    return movies.filter((m) => String(m.year_seen) === selectedYear);
  }, [movies, selectedYear]);

  // Motores Analíticos Principais
  const rpgData = useMemo(
    () => computeRpgAndGuilds(filteredMovies, movies, liveXp, trophiesList, walkOfFameData, secretDrawData),
    [filteredMovies, movies, liveXp, trophiesList, walkOfFameData, secretDrawData]
  );

  const pantheon = useMemo(
    () => computeRatingsPantheon(filteredMovies),
    [filteredMovies]
  );

  const extremeRecords = useMemo(
    () => (isYearFilterActive ? [] : computeExtremeRecords(movies, worldOriginMap)),
    [movies, worldOriginMap, isYearFilterActive]
  );

  const universeRelics = useMemo(
    () => (isYearFilterActive ? [] : computeUniverseRelics(universeCodex)),
    [universeCodex, isYearFilterActive]
  );

  const displayedRecords = useMemo(
    () => [...extremeRecords, ...universeRelics],
    [extremeRecords, universeRelics]
  );

  const checkpoints = useMemo(
    () => computeSaveCheckpoints(movies, checkpointMode),
    [movies, checkpointMode]
  );

  const yearShowdown = useMemo(
    () => computeYearShowdown(filteredMovies, movies),
    [filteredMovies, movies]
  );

  const multiYearEvolution = useMemo(
    () => computeMultiYearEvolution(movies, worldOriginMap),
    [movies, worldOriginMap]
  );

  const ratingsLab = useMemo(
    () => computeRatingsLab(filteredMovies),
    [filteredMovies]
  );

  const interactiveGuilds = useMemo(
    () => computeInteractiveGuilds(filteredMovies),
    [filteredMovies]
  );

  const catalogLab = useMemo(
    () => computeCatalogLabMetrics(filteredMovies, worldOriginMap),
    [filteredMovies, worldOriginMap]
  );

  // Dados de gráficos temporais e geográficos
  const {
    monthlyData,
    monthlyComparisonData,
    ratingDistData,
    decadesChartData,
    countryCounts,
    topCountriesList,
    originCountryCounts,
    originCountriesList,
    pendingOriginCount,
  } =
    useMemo(() => {
      // 1. Mensal simples
      const mData = MONTH_NAMES.map((name) => ({
        name,
        quantidade: 0,
        somaNota: 0,
        qtdNotas: 0,
        notaMedia: 0,
      }));
      filteredMovies.forEach((m) => {
        if (m.month_seen) {
          const idx = parseInt(String(m.month_seen), 10) - 1;
          if (idx >= 0 && idx < 12) {
            mData[idx].quantidade += 1;
            const r = Number(m.user_rating);
            if (r > 0) {
              mData[idx].somaNota += r;
              mData[idx].qtdNotas += 1;
            }
          }
        }
      });
      mData.forEach((it) => {
        it.notaMedia = it.qtdNotas > 0 ? parseFloat((it.somaNota / it.qtdNotas).toFixed(2)) : 0;
      });

      // 2. Comparativo multiano
      const compData = MONTH_NAMES.map((name) => {
        const row = { name };
        availableYears.forEach((yr) => { row[yr] = 0; });
        return row;
      });
      movies.forEach((m) => {
        if (m.year_seen && m.month_seen) {
          const yr = String(m.year_seen);
          const idx = parseInt(String(m.month_seen), 10) - 1;
          if (idx >= 0 && idx < 12 && compData[idx] && compData[idx][yr] !== undefined) {
            compData[idx][yr]++;
          }
        }
      });

      // 3. Curva de Notas
      const rBuckets = {};
      filteredMovies.forEach((m) => {
        const v = Number(m.user_rating);
        if (v > 0) {
          const b = v >= 10 ? 10 : Math.floor(v);
          rBuckets[b] = (rBuckets[b] || 0) + 1;
        }
      });
      const rDist = Object.keys(rBuckets)
        .map((k) => ({ name: `Nota ${k}`, quantidade: rBuckets[k], num: Number(k) }))
        .sort((a, b) => a.num - b.num);

      // 4. Décadas de Gravação (1920s..2020s)
      const decBuckets = {
        'Pré-60': 0,
        '1960s': 0,
        '1970s': 0,
        '1980s': 0,
        '1990s': 0,
        '2000s': 0,
        '2010s': 0,
        '2020s': 0,
      };
      filteredMovies.forEach((m) => {
        const ry = Number(m.release_year);
        if (!ry) return;
        if (ry < 1960) decBuckets['Pré-60']++;
        else if (ry < 1970) decBuckets['1960s']++;
        else if (ry < 1980) decBuckets['1970s']++;
        else if (ry < 1990) decBuckets['1980s']++;
        else if (ry < 2000) decBuckets['1990s']++;
        else if (ry < 2010) decBuckets['2000s']++;
        else if (ry < 2020) decBuckets['2010s']++;
        else decBuckets['2020s']++;
      });
      const decChart = Object.entries(decBuckets).map(([name, quantidade]) => ({ name, quantidade }));

      // 5. Países (Modo Co-Produções = todas as participações | Modo País de Origem = produção real única via Desafio 195)
      const cCounts = {};
      const oCounts = {};
      const oIsoHints = {};
      const seenOriginMovieIds = new Set();
      let pendingOrigins = 0;

      filteredMovies.forEach((m) => {
        // 5A. Co-produções (mantido exatamente como antes)
        (m.countries || []).forEach((c) => {
          if (c && c.trim()) {
            const clean = c.trim();
            if (clean !== 'União Soviética' && clean !== 'Alemanha Ocidental') {
              cCounts[clean] = (cCounts[clean] || 0) + 1;
            }
          }
        });

        // 5B. País de Origem Único (1 país por filme via Desafio 195)
        const mKey = m.movie_id != null ? String(m.movie_id) : `${m.id}_${m.title || ''}`;
        if (seenOriginMovieIds.has(mKey)) return;
        seenOriginMovieIds.add(mKey);

        const mappedOrigin = m.movie_id != null ? worldOriginMap[String(m.movie_id)] : null;
        if (mappedOrigin) {
          if (mappedOrigin.name) {
            oCounts[mappedOrigin.name] = (oCounts[mappedOrigin.name] || 0) + 1;
            if (mappedOrigin.iso && !oIsoHints[mappedOrigin.name]) {
              oIsoHints[mappedOrigin.name] = mappedOrigin.iso;
            }
          } else {
            pendingOrigins += 1;
          }
        } else {
          // Fallback local (caso world-195 ainda esteja carregando ou em modo offline)
          const rawCountries = (m.countries || []).map((c) => String(c || '').trim()).filter(Boolean);
          if (rawCountries.length === 1) {
            const single = rawCountries[0];
            oCounts[single] = (oCounts[single] || 0) + 1;
          } else if (rawCountries.length > 1) {
            pendingOrigins += 1;
          }
        }
      });

      const topCountries = Object.entries(cCounts)
        .map(([name, count]) => ({ name, count, iso: getCountryIsoFromName(name) }))
        .sort((a, b) => b.count - a.count)
        .slice(0, 10);

      const topOriginCountries = Object.entries(oCounts)
        .map(([name, count]) => ({ name, count, iso: getCountryIsoFromName(name) || oIsoHints[name] || null }))
        .sort((a, b) => b.count - a.count)
        .slice(0, 10);

      return {
        monthlyData: mData,
        monthlyComparisonData: compData,
        ratingDistData: rDist,
        decadesChartData: decChart,
        countryCounts: cCounts,
        topCountriesList: topCountries,
        originCountryCounts: oCounts,
        originCountriesList: topOriginCountries,
        pendingOriginCount: pendingOrigins,
      };
    }, [filteredMovies, movies, availableYears, worldOriginMap]);

  const {
    activeXp,
    campaignKpis,
    audioFactions,
  } = rpgData;

  const xpSources = activeXp?.sources || {};
  const totalXp = Math.max(1, activeXp?.totalXp || 0);

  const moviesXp = xpSources.movies?.totalXp || 0;
  const trophiesXp = xpSources.trophies?.totalXp || 0;
  const countriesXp = xpSources.countries?.totalXp || 0;
  const timeMachineXp = xpSources.timeMachine?.totalXp || 0;
  const observatorySource = xpSources.observatory || {};
  const observatoryXp = observatorySource.totalXp || 0;
  const observatoryLegacyXp = observatorySource.legacyCodexXp || 0;
  const walkOfFameXp = xpSources.walkOfFame?.totalXp || 0;
  const secretDrawXp = xpSources.secretDraw?.totalXp || 0;
  const chimeraXp = xpSources.chimera?.totalXp || 0;
  const bingoXp = xpSources.bingo?.totalXp || 0;

  const universeOverview = useMemo(
    () => computeUniverseOverview(universeCodex, xpSources.universes),
    [universeCodex, xpSources.universes]
  );

  const walkOfFameOverview = useMemo(() => {
    const stars = Array.isArray(walkOfFameData?.stars) ? walkOfFameData.stars : [];
    const summary = walkOfFameData?.summary || {};
    const xpWalk = xpSources.walkOfFame || {};
    const hasStarsById = Boolean(xpWalk.starsById && Object.keys(xpWalk.starsById).length > 0);

    const isDirStar = (s) => s?.kind === 'director' || s?.alameda === 'diretores';
    const isDubStar = (s) => s?.kind === 'dublador' || s?.alameda === 'vozes';
    const isCompStar = (s) => s?.kind === 'composer' || s?.alameda === 'compositores';
    const isUnlockedStar = (s) => Boolean(s?.isStickerUnlocked ?? s?.isInaugurated);
    const isDiamondStar = (s) => Boolean(s?.isDiamond) || Number(s?.percentage || 0) >= 100;
    const sumStarsXp = (list) =>
      list.reduce((acc, s) => acc + Number((hasStarsById ? xpWalk.starsById[s.id]?.xp : s.rpgXp) || 0), 0);

    const getLiveRank = (s, isDirGroup) =>
      s?.rpgRank ||
      resolveWalkRpgRank(
        Number(s?.percentage || 0),
        Number(s?.extraStars || 0),
        isDirGroup,
        Boolean(s?.isNewEraVisionary)
      );

    const getStuckRank = (s, isDirGroup) => {
      if (!s?.isStuck || !isUnlockedStar(s)) return 'E';
      return resolveWalkRpgRankFromTier(
        s.stuckTier || s.statusTierKey,
        Number(s.stuckExtraStars ?? s.extraStars ?? 0),
        isDirGroup,
        Boolean(s.isNewEraVisionary)
      );
    };

    const actorStars = stars.filter((s) => !isDirStar(s) && !isDubStar(s) && !isCompStar(s));
    const dubladorStars = stars.filter(isDubStar);
    const directorStars = stars.filter(isDirStar);

    const buildRankRows = (list, rankOrder, isDirGroup) => {
      const risingPoolTotal = isDirGroup
        ? list.filter((s) => Boolean(s.isNewEraVisionary)).length
        : 0;
      const rows = rankOrder.map((rankKey) => {
        const meta = WALK_RANK_DISPLAY_META[rankKey];
        const unlockedCount = list.filter(
          (s) => isUnlockedStar(s) && getLiveRank(s, isDirGroup) === rankKey
        ).length;
        const stuckStarsInRank = list.filter(
          (s) => s.isStuck && isUnlockedStar(s) && getStuckRank(s, isDirGroup) === rankKey
        );
        const stuckCountRank = stuckStarsInRank.length;
        const xpInRank = sumStarsXp(stuckStarsInRank);
        const carPoints = Math.round(stuckCountRank * meta.points * 10) / 10;
        const poolTotal =
          (rankKey === 'X' || rankKey === 'X+' || rankKey === 'X++') && isDirGroup
            ? risingPoolTotal
            : null;
        const barDenominator = poolTotal && poolTotal > 0 ? poolTotal : Math.max(1, list.length);
        const barPct =
          stuckCountRank > 0
            ? Math.max(6, Math.min(100, Math.round((stuckCountRank / barDenominator) * 100)))
            : 0;
        return {
          rank: rankKey,
          label: meta.label,
          shortLabel: meta.shortLabel,
          badgeClass: meta.badgeClass,
          barGradient: meta.barGradient,
          points: meta.points,
          hint: isDirGroup ? meta.directorHint : meta.actorHint,
          unlocked: unlockedCount,
          stuck: stuckCountRank,
          xp: xpInRank,
          carPoints,
          poolTotal,
          barPct,
        };
      });
      const lockedRankECount = list.filter((s) => !isUnlockedStar(s)).length;
      const totalCar =
        Math.round(rows.reduce((acc, r) => acc + r.carPoints, 0) * 10) / 10;
      return { rows, lockedRankECount, totalCar };
    };

    const buildGroupStats = (list, rankOrder, isDirGroup) => {
      const total = list.length;
      const unlocked = list.filter(isUnlockedStar).length;
      const stuck = list.filter((s) => s.isStuck && isUnlockedStar(s)).length;
      const diamond = list.filter(isDiamondStar).length;
      const extraStars = list.reduce((acc, s) => acc + Number(s.extraStars || 0), 0);
      const appearances = list.reduce((acc, s) => acc + Number(s.watchedCount || 0), 0);
      const xp = sumStarsXp(list);
      const podium = [...list]
        .filter((s) => Number(s.watchedCount || 0) > 0)
        .sort(
          (a, b) =>
            Number(b.watchedCount || 0) - Number(a.watchedCount || 0) ||
            (b.avgUserRating ?? -1) - (a.avgUserRating ?? -1) ||
            Number(b.percentage || 0) - Number(a.percentage || 0) ||
            Number(a.albumNumber || 0) - Number(b.albumNumber || 0)
        )
        .slice(0, 3);
      const rankBreakdown = buildRankRows(list, rankOrder, isDirGroup);
      return {
        total,
        unlocked,
        stuck,
        diamond,
        extraStars,
        appearances,
        xp,
        carPoints: rankBreakdown.totalCar,
        rankRows: rankBreakdown.rows,
        lockedRankECount: rankBreakdown.lockedRankECount,
        topStar: podium[0] || null,
        podium,
      };
    };

    const actors = buildGroupStats(actorStars, ACTOR_RANK_ORDER, false);
    const dubladores = buildGroupStats(dubladorStars, ACTOR_RANK_ORDER, false);
    const directors = buildGroupStats(directorStars, DIRECTOR_RANK_ORDER, true);

    const totalStars = summary.totalStars ?? stars.length ?? 0;
    const inauguratedCount =
      summary.inauguratedCount ?? stars.filter(isUnlockedStar).length;
    const stuckCount = summary.stuckCount ?? stars.filter((s) => s.isStuck).length;
    const diamondCount = summary.diamondCount ?? stars.filter(isDiamondStar).length;
    const pendingPackCount =
      summary.pendingPackCount ??
      (Array.isArray(walkOfFameData?.pendingPacks) ? walkOfFameData.pendingPacks.length : 0);
    const totalExtraStars = summary.totalExtraStars ?? xpWalk.totalExtraStars ?? 0;
    const totalWatchedAppearances = summary.totalWatchedAppearances ?? 0;
    const topStar =
      actors.topStar ||
      (Array.isArray(summary.topWatchedPodium) && summary.topWatchedPodium.length > 0
        ? summary.topWatchedPodium[0]
        : null);
    return {
      totalStars,
      inauguratedCount,
      stuckCount,
      diamondCount,
      pendingPackCount,
      totalExtraStars,
      totalWatchedAppearances,
      rpgClassTitle: summary.rpgClassTitle || null,
      rpgRankTitle: summary.rpgRankTitle || null,
      topStar,
      actors,
      dubladores,
      directors,
    };
  }, [walkOfFameData, xpSources.walkOfFame]);

  const pctMoviesXp = ((moviesXp / totalXp) * 100).toFixed(1);
  const pctTrophiesXp = ((trophiesXp / totalXp) * 100).toFixed(1);
  const pctCountriesXp = ((countriesXp / totalXp) * 100).toFixed(1);
  const pctTimeMachineXp = ((timeMachineXp / totalXp) * 100).toFixed(1);
  const pctObservatoryXp = ((observatoryXp / totalXp) * 100).toFixed(1);
  const pctWalkOfFameXp = ((walkOfFameXp / totalXp) * 100).toFixed(1);
  const guildaXp = secretDrawXp + chimeraXp + bingoXp;
  const pctGuildaXp = ((guildaXp / totalXp) * 100).toFixed(1);

  const secretDrawOverview = useMemo(() => {
    const xpSecret = secretDrawData?.xpSummary || xpSources.secretDraw || {};
    const byDiff = xpSecret?.byDifficulty || {};
    const pool = secretDrawData?.poolSummary || {};
    const stats = secretDrawData?.deckStats || {};
    const wallet = secretDrawData?.chipsWallet || {};

    const tiersMeta = [
      { key: 'exotic', icon: '★', label: 'Exótico', xpEach: 150, goldEach: 128, color: 'text-rose-300', barColor: 'bg-rose-400' },
      { key: 'very_hard', icon: '♥', label: 'Muito Difícil', xpEach: 100, goldEach: 85, color: 'text-amber-300', barColor: 'bg-amber-400' },
      { key: 'hard', icon: '♠', label: 'Difícil', xpEach: 70, goldEach: 60, color: 'text-purple-300', barColor: 'bg-purple-400' },
      { key: 'medium', icon: '♦', label: 'Mediano', xpEach: 45, goldEach: 38, color: 'text-sky-300', barColor: 'bg-sky-400' },
      { key: 'common', icon: '♣', label: 'Comum', xpEach: 35, goldEach: 30, color: 'text-emerald-300', barColor: 'bg-emerald-400' },
    ];

    const completedCount = Number(xpSecret?.completedCount || 0);
    let sorTotal = 0;
    const tierRows = tiersMeta.map((meta) => {
      const item = byDiff[meta.key] || { count: 0, totalXp: 0, totalGold: 0 };
      const count = Number(item.count || 0);
      const earnedXp = Number(item.totalXp || 0);
      const earnedGold = Number(item.totalGold || 0);
      const sorWeight = SECRET_DRAW_SOR_BY_DIFFICULTY[meta.key] ?? 0.2;
      const sorEarned = Math.round(count * sorWeight * 10) / 10;
      sorTotal += sorEarned;
      const pct = completedCount > 0 ? Math.min(100, Math.round((count / completedCount) * 100)) : 0;
      return {
        ...meta,
        count,
        earnedXp,
        earnedGold,
        sorWeight,
        sorEarned,
        pct,
      };
    });
    sorTotal = Math.round(sorTotal * 10) / 10;

    return {
      completedCount,
      totalXp: Number(xpSecret?.totalXp || secretDrawXp || 0),
      totalGold: Number(
        bazaarData?.goldBreakdown?.sources?.secretDraw?.totalGold ??
          activeXp?.goldEconomy?.sources?.secretDraw?.totalGold ??
          xpSecret?.totalGold ??
          0
      ),
      sorTotal,
      activeCount: Number(secretDrawData?.activeWatchCount ?? stats.activeRoundsCount ?? 0),
      activeLimit: Number(secretDrawData?.activeWatchLimit || 10),
      chipsRemaining: Number(wallet.chipsRemaining ?? 2),
      chipsAllowance: Number(wallet.weeklyAllowance ?? 2),
      boomerangRemaining: Number(wallet.boomerangChipsRemaining ?? 2),
      boomerangAllowance: Number(wallet.boomerangAllowance ?? 2),
      availableCount: Number(pool.availableCount || 0),
      totalUniqueRows: Number(pool.totalUniqueRows || 0),
      watchedCount: Number(pool.watchedCount || 0),
      declinedCount: Number(pool.declinedCount ?? stats.declinedRoundsCount ?? 0),
      boomerangCount: Number(stats.boomerangRoundsCount || 0),
      tierRows,
    };
  }, [secretDrawData, xpSources.secretDraw, secretDrawXp, bazaarData, activeXp]);

  const chimeraOverview = useMemo(() => {
    const xpCh = chimeraData?.xpSummary || xpSources.chimera || {};
    const wallet = chimeraData?.wallet || {};
    const activeList = chimeraData?.activeChimeras || [];
    const readyList = chimeraData?.readyChimeras || [];
    const statTotal = Number(xpCh?.statPoints?.total || 0);
    return {
      totalXp: Number(xpCh?.totalXp ?? chimeraXp ?? 0),
      totalGold: Number(
        bazaarData?.goldBreakdown?.sources?.chimera?.totalGold ??
          activeXp?.goldEconomy?.sources?.chimera?.totalGold ??
          xpCh?.totalGold ??
          0
      ),
      claimedCount: Number(xpCh?.claimedCount || 0),
      totalJackpotsHit: Number(xpCh?.totalJackpotsHit || 0),
      activeUsed: activeList.length + readyList.length,
      readyCount: readyList.length,
      activeLimit: Number(chimeraData?.baseActiveLimit ?? chimeraData?.activeLimit ?? 2),
      chipsRemaining: Number(wallet.chipsRemaining ?? 0),
      declineChipsRemaining: Number(wallet.declineChipsRemaining ?? 0),
      statTotal,
    };
  }, [chimeraData, xpSources.chimera, chimeraXp, bazaarData, activeXp]);

  const bingoOverview = useMemo(() => {
    const xpBg = bingoData?.xpSummary || xpSources.bingo || {};
    const activeBoard = bingoData?.activeBoard || null;
    const completedSquares = Number(activeBoard?.completedSquaresCount || 0);
    const claimedSquares = Array.isArray(activeBoard?.board?.squares)
      ? activeBoard.board.squares.filter((s) => s.claimed).length
      : 0;
    const completedLines = Number(activeBoard?.completedLinesCount || 0);
    const boardPct = Math.round((completedSquares / 16) * 100);
    return {
      totalXp: Number(xpBg?.totalXp ?? bingoXp ?? 0),
      totalGold: Number(
        bazaarData?.goldBreakdown?.sources?.bingo?.totalGold ??
          activeXp?.goldEconomy?.sources?.bingo?.totalGold ??
          xpBg?.totalGold ??
          0
      ),
      completedBoardsCount: Number(xpBg?.completedBoardsCount || 0),
      claimedRewardsCount: Number(xpBg?.claimedRewardsCount || 0),
      claimedSquaresTotal: Number(xpBg?.claimedSquaresTotal || 0),
      statTotal: Number(xpBg?.statPoints?.total || 0),
      hasActiveBoard: Boolean(activeBoard),
      activeMonthKey: formatCycleKeyLabel(activeBoard?.monthKey || bingoData?.wallet?.monthKey, { short: true, fallback: 'Atual' }),
      completedSquares,
      claimedSquares,
      completedLines,
      readyToClaimCount: Number(activeBoard?.readyToClaimCount || 0),
      boardPct,
    };
  }, [bingoData, xpSources.bingo, bingoXp, bazaarData, activeXp]);

  const goldOverview = useMemo(() => {
    const gb = bazaarData?.goldBreakdown || activeXp?.goldEconomy || null;
    const clientMovies = computeMoviesGoldSummaryClient(movies);
    const moviesGold = Number(
      gb?.sources?.movies?.totalGold ?? xpSources.movies?.totalGold ?? clientMovies.totalGold ?? 0
    );
    const byBand = gb?.sources?.movies?.byBand || xpSources.movies?.byVoteBand || clientMovies.byVoteBand || {};
    const secretGold = Number(gb?.sources?.secretDraw?.totalGold ?? secretDrawOverview.totalGold ?? 0);
    const chimeraGold = Number(gb?.sources?.chimera?.totalGold ?? chimeraOverview.totalGold ?? 0);
    const bingoGold = Number(gb?.sources?.bingo?.totalGold ?? bingoOverview.totalGold ?? 0);
    const observatoryGold = Number(
      gb?.sources?.observatory?.totalGold ?? xpSources.observatory?.totalGold ?? 0
    );
    const mysteryBoxGold = Number(gb?.sources?.mysteryBox?.totalGold ?? 0);
    const boxesOpened = Number(
      gb?.sources?.mysteryBox?.boxesOpened ?? bazaarData?.mysteryBox?.boxesOpenedCount ?? 0
    );

    const totalEarned = Number(
      gb?.totalEarned ??
        moviesGold + secretGold + chimeraGold + bingoGold + observatoryGold + mysteryBoxGold
    );
    const spentCoins = Number(gb?.spentCoins ?? bazaarData?.spentCoins ?? 0);
    const coinsBalance = Number(
      bazaarData?.coinsBalance ?? gb?.coinsBalance ?? Math.max(0, totalEarned - spentCoins)
    );
    const denom = Math.max(1, totalEarned);
    return {
      totalEarned,
      spentCoins,
      coinsBalance,
      rewardedMoviesCount: Number(gb?.sources?.movies?.count ?? 0),
      moviesGold,
      secretGold,
      chimeraGold,
      bingoGold,
      observatoryGold,
      mysteryBoxGold,
      boxesOpened,
      byBand,
      pctMovies: ((moviesGold / denom) * 100).toFixed(1),
      pctSecret: ((secretGold / denom) * 100).toFixed(1),
      pctChimera: ((chimeraGold / denom) * 100).toFixed(1),
      pctBingo: ((bingoGold / denom) * 100).toFixed(1),
      pctObservatory: ((observatoryGold / denom) * 100).toFixed(1),
      pctMystery: ((mysteryBoxGold / denom) * 100).toFixed(1),
    };
  }, [
    bazaarData,
    activeXp,
    movies,
    xpSources.movies,
    xpSources.observatory,
    secretDrawOverview.totalGold,
    chimeraOverview.totalGold,
    bingoOverview.totalGold,
  ]);

  const showSection = (id) => {
    if (
      isYearFilterActive &&
      (id === 'xp_rpg' || id === 'relics' || id === 'checkpoints')
    ) {
      return false;
    }
    return activeWing === 'all' || activeWing === id;
  };

  return (
    <div className="flex flex-col gap-8 pb-16">
      {/* =====================================================================
          BARRA DE COMANDO DO QUARTEL-GENERAL (ALAS & TEMPORADAS)
         ===================================================================== */}
      <section className="rounded-3xl border border-amber-500/30 bg-gradient-to-br from-zinc-950 via-zinc-900/90 to-zinc-950 p-4 sm:p-6 shadow-2xl flex flex-col gap-4">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 border-b border-zinc-800/80 pb-4">
          <div className="flex items-center gap-3.5">
            <div className="w-12 h-12 rounded-2xl bg-gradient-to-br from-amber-500/25 via-purple-500/15 to-cyan-500/20 border border-amber-400/50 flex items-center justify-center shrink-0 shadow-[0_0_25px_rgba(245,158,11,0.2)]">
              {isYearFilterActive ? (
                <Calendar className="w-6 h-6 text-cyan-400" />
              ) : (
                <Shield className="w-6 h-6 text-amber-400" />
              )}
            </div>
            <div>
              <div className="flex items-center gap-2 flex-wrap">
                {isYearFilterActive ? (
                  <>
                    <span className="text-[10px] font-black uppercase tracking-widest px-2.5 py-0.5 rounded-full bg-cyan-500/15 text-cyan-300 border border-cyan-400/40">
                      📅 Temporada Anual • {selectedYear}
                    </span>
                    <span className="text-[10px] font-black uppercase tracking-wider px-2.5 py-0.5 rounded-full bg-amber-500/15 text-amber-300 border border-amber-400/35">
                      {filteredMovies.length} Filmes Assistidos em {selectedYear}
                    </span>
                  </>
                ) : (
                  <>
                    <span className="text-[10px] font-black uppercase tracking-widest px-2.5 py-0.5 rounded-full bg-cyan-500/15 text-cyan-300 border border-cyan-400/40">
                      🧪 Laboratório Analítico &amp; Observatório Cinéfilo
                    </span>
                    <span className="text-[10px] font-black uppercase tracking-wider px-2.5 py-0.5 rounded-full bg-amber-500/15 text-amber-300 border border-amber-400/35">
                      Nível {activeXp?.level || 1} • {(activeXp?.totalXp || 0).toLocaleString('pt-BR')} XP
                    </span>
                    <span className="text-[10px] font-black uppercase tracking-wider px-2.5 py-0.5 rounded-full bg-amber-500/20 text-amber-200 border border-amber-400/50">
                      🪙 {goldOverview.coinsBalance.toLocaleString('pt-BR')} Moedas
                    </span>
                  </>
                )}
              </div>
              <h1 className="text-xl sm:text-2xl font-black text-white tracking-tight mt-0.5">
                {isYearFilterActive
                  ? `Laboratório Analítico da Temporada ${selectedYear}`
                  : 'Estatísticas & Raio-X Analítico do Catálogo'}
              </h1>
              <p className="text-xs text-zinc-400 mt-0.5">
                {isYearFilterActive
                  ? `Visualizando dados analíticos de ${selectedYear}. Compare com suas outras temporadas na aba Comparar Temporadas.`
                  : 'Evolução multi-ano, divergências com a crítica, idade & duração do cinema, saúde do catálogo e guildas interativas.'}
              </p>
            </div>
          </div>

          {/* Seletor de Temporada (Geral vs Ano Visto) */}
          <div className="flex items-center gap-1.5 flex-wrap bg-zinc-950 p-1.5 rounded-2xl border border-zinc-800/90">
            <span className="text-[10px] font-black uppercase tracking-wider text-zinc-500 px-2 hidden sm:inline">
              Temporada:
            </span>
            <button
              type="button"
              onClick={() => setSelectedYear('Geral')}
              className={`px-3 py-1.5 rounded-xl text-xs font-black uppercase tracking-wider transition-all cursor-pointer ${
                selectedYear === 'Geral'
                  ? 'bg-amber-500 text-slate-950 shadow-md shadow-amber-500/20'
                  : 'text-zinc-400 hover:text-white hover:bg-zinc-900'
              }`}
            >
              Campanha Geral ({movies.length})
            </button>
            {availableYears.map((yr) => (
              <button
                key={yr}
                type="button"
                onClick={() => setSelectedYear(yr)}
                className={`px-2.5 py-1.5 rounded-xl text-xs font-black uppercase tracking-wider transition-all cursor-pointer ${
                  selectedYear === yr
                    ? 'bg-cyan-400 text-slate-950 shadow-md shadow-cyan-400/20'
                    : 'text-zinc-400 hover:text-white hover:bg-zinc-900'
                }`}
              >
                {yr}
              </button>
            ))}
          </div>
        </div>

        {/* Sub-Abas / Alas do Laboratório */}
        <div className="flex items-center gap-1.5 overflow-x-auto pb-1 scrollbar-thin">
          {sectionTabs.map((tab) => {
            const active = activeWing === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => {
                  setActiveWing(tab.id);
                  if (tab.id === 'relics') setShowRelicsMuseum(true);
                  if (tab.id === 'checkpoints') setShowCheckpointsTimeline(true);
                  if (tab.id === 'xp_rpg') setShowRpgSubsystems(true);
                }}
                className={`shrink-0 px-3.5 py-2 rounded-xl text-xs font-black tracking-wide border transition-all cursor-pointer ${
                  active
                    ? 'bg-gradient-to-r from-amber-500/25 via-purple-500/20 to-cyan-500/25 border-amber-400/60 text-white shadow-lg'
                    : 'bg-zinc-950/80 border-zinc-800 text-zinc-400 hover:text-zinc-100 hover:border-zinc-700'
                }`}
              >
                {tab.label}
              </button>
            );
          })}
        </div>

        {/* KPIs Cinéfilos no Topo (Sempre visíveis em Geral ou Temporada) */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5 pt-2 border-t border-zinc-800/80">
          <div className="bg-zinc-950/70 border border-zinc-800 rounded-2xl p-3.5">
            <span className="text-[10px] font-black uppercase tracking-widest text-cyan-400 flex items-center gap-1.5">
              <Clock className="w-3.5 h-3.5" /> Tempo de Tela ({selectedYear})
            </span>
            <div className="text-2xl font-black font-mono text-white mt-1">
              {campaignKpis.hours.toLocaleString('pt-BR')}h
            </div>
            <div className="text-[11px] text-zinc-400 mt-0.5">
              Equivale a <strong className="text-zinc-200">{campaignKpis.days} dias</strong> ({campaignKpis.totalMinutes.toLocaleString('pt-BR')} min)
            </div>
          </div>

          <div className="bg-zinc-950/70 border border-zinc-800 rounded-2xl p-3.5">
            <span className="text-[10px] font-black uppercase tracking-widest text-amber-400 flex items-center gap-1.5">
              <Film className="w-3.5 h-3.5" /> Obras Assistidas
            </span>
            <div className="text-2xl font-black font-mono text-white mt-1">
              {campaignKpis.totalMovies}
            </div>
            <div className="text-[11px] text-zinc-400 mt-0.5">
              Média de <strong className="text-zinc-200">{campaignKpis.avgRuntime} min</strong> por filme
            </div>
          </div>

          <div className="bg-zinc-950/70 border border-zinc-800 rounded-2xl p-3.5">
            <span className="text-[10px] font-black uppercase tracking-widest text-purple-400 flex items-center gap-1.5">
              <Star className="w-3.5 h-3.5" /> {isYearFilterActive ? 'Sua Média no Ano' : 'Sua Média Geral'}
            </span>
            <div className="text-2xl font-black font-mono text-white mt-1">
              {campaignKpis.avgUserRating}
            </div>
            <div className="text-[11px] text-zinc-400 mt-0.5">
              <strong className="text-amber-300">{campaignKpis.masterpiecesCount} obras</strong> com nota 9.000+
            </div>
          </div>

          <div className="bg-zinc-950/70 border border-zinc-800 rounded-2xl p-3.5">
            <span className="text-[10px] font-black uppercase tracking-widest text-emerald-400 flex items-center gap-1.5">
              <Trophy className="w-3.5 h-3.5" /> {isYearFilterActive ? `Oscars Vistos em ${selectedYear}` : 'Glória do Oscar Vista'}
            </span>
            <div className="text-2xl font-black font-mono text-white mt-1">
              🏆 {campaignKpis.oscarWinsTotal}{' '}
              <span className="text-sm text-zinc-500">/ 🎬 {campaignKpis.oscarNomsTotal}</span>
            </div>
            <div className="text-[11px] text-zinc-400 mt-0.5">
              Em <strong className="text-emerald-300">{campaignKpis.moviesWithOscarWin} filmes</strong> premiados pela Academia
            </div>
          </div>
        </div>
      </section>

      {/* =====================================================================
          ALA 1: RESUMO COMPACTO RPG & ANATOMIA DO XP (COLAPSÁVEL)
         ===================================================================== */}
      {showSection('xp_rpg') && (
        <section className="flex flex-col gap-6">
          <div className="rounded-2xl border border-amber-500/30 bg-zinc-950/90 px-5 py-3.5 shadow-xl flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-3 min-w-0">
              <div className="w-10 h-10 rounded-xl bg-amber-500/15 border border-amber-400/45 flex flex-col items-center justify-center shrink-0">
                <span className="text-[8px] font-black uppercase text-amber-400 leading-none">NV</span>
                <span className="text-base font-black font-mono text-white leading-none mt-0.5">
                  {activeXp?.level || 1}
                </span>
              </div>
              <div className="min-w-0">
                <div className="text-[10px] font-black uppercase tracking-widest text-amber-300">
                  ⚡ Resumo RPG &amp; 7 Motores de XP
                </div>
                <div className="text-xs sm:text-sm font-black text-white truncate">
                  “{activeXp?.levelTitle || 'Turista da Sessão da Tarde'}” •{' '}
                  <span className="text-emerald-300 font-mono">
                    {(activeXp?.totalXp || 0).toLocaleString('pt-BR')} XP
                  </span>{' '}
                  •{' '}
                  <span className="text-amber-300 font-mono">
                    🪙 {goldOverview.coinsBalance.toLocaleString('pt-BR')}
                  </span>
                </div>
              </div>
            </div>

            <button
              type="button"
              onClick={() => setShowRpgSubsystems((prev) => !prev)}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-amber-500/15 hover:bg-amber-500/25 border border-amber-400/40 text-amber-200 text-xs font-black uppercase tracking-wider cursor-pointer transition-all shrink-0"
            >
              <span>{showRpgSubsystems ? 'Recolher Raio-X RPG' : 'Expandir 7 Motores RPG'}</span>
              {showRpgSubsystems ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
            </button>
          </div>

          {showRpgSubsystems && (
            <>
              {/* Card Principal de Nível, Patente e Barra Multicor de XP */}
              <div className="relative overflow-hidden rounded-3xl border border-amber-500/35 bg-gradient-to-br from-zinc-950 via-amber-950/15 to-zinc-950 p-5 sm:p-7 shadow-[0_20px_60px_rgba(0,0,0,0.65)]">
            <div className="pointer-events-none absolute -top-24 -right-16 w-96 h-96 bg-amber-500/10 rounded-full blur-3xl" />
            <div className="pointer-events-none absolute -bottom-24 -left-16 w-80 h-80 bg-purple-500/10 rounded-full blur-3xl" />

            <div className="relative z-10 flex flex-col gap-6">
              {/* Identidade RPG + Barra de Level Up */}
              <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-center">
                {/* Emblema Nível + Classe */}
                <div className="xl:col-span-7 flex flex-col sm:flex-row sm:items-center gap-5">
                  <div className="relative w-24 h-24 rounded-3xl bg-gradient-to-br from-amber-400 via-yellow-500 to-amber-700 p-[2px] shrink-0 shadow-[0_0_35px_rgba(245,158,11,0.35)]">
                    <div className="w-full h-full rounded-[22px] bg-zinc-950 flex flex-col items-center justify-center">
                      <span className="text-[10px] font-black uppercase tracking-widest text-amber-400">
                        NÍVEL
                      </span>
                      <span className="text-4xl font-black font-mono text-white leading-none mt-0.5">
                        {activeXp?.level || 1}
                      </span>
                    </div>
                  </div>

                  <div className="flex flex-col gap-1.5 min-w-0">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="text-[10px] font-black uppercase tracking-widest px-2.5 py-0.5 rounded-md bg-amber-500/20 border border-amber-400/50 text-amber-300">
                        👑 Patente Oficial Desbloqueada
                      </span>
                      <span className="text-[11px] font-bold text-cyan-300">
                        {rpgData.characterSubclass}
                      </span>
                    </div>
                    <h2 className="text-xl sm:text-2xl font-black bg-gradient-to-r from-white via-amber-100 to-amber-300 bg-clip-text text-transparent leading-tight">
                      “{activeXp?.levelTitle || 'Turista da Sessão da Tarde'}”
                    </h2>

                    {/* Barra de Progresso do Nível Atual */}
                    <div className="mt-1 flex flex-col gap-1.5">
                      <div className="flex items-center justify-between text-xs font-mono">
                        <span className="text-zinc-300 font-bold">
                          Progresso Nv.{activeXp?.level}:{' '}
                          <strong className="text-amber-300">
                            {activeXp?.xpInCurrentLevel || 0} / {activeXp?.xpNeededForNextLevel || 300} XP
                          </strong>{' '}
                          ({activeXp?.progressPercentage || 0}%)
                        </span>
                        <span className="text-emerald-300 font-black">
                          Faltam {activeXp?.xpRemaining || 0} XP p/ Nv.{(activeXp?.level || 1) + 1}
                        </span>
                      </div>
                      <div className="w-full h-3 rounded-full bg-zinc-900 border border-zinc-800 p-0.5 overflow-hidden">
                        <div
                          className="h-full rounded-full bg-gradient-to-r from-amber-500 via-yellow-400 to-emerald-400 transition-all duration-700"
                          style={{
                            width: `${Math.min(100, Math.max(3, activeXp?.progressPercentage || 0))}%`,
                          }}
                        />
                      </div>
                    </div>
                  </div>
                </div>

                {/* XP Total + Próximo Título */}
                <div className="xl:col-span-5 grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                  <div className="rounded-2xl bg-zinc-900/80 border border-emerald-500/30 p-4 flex flex-col justify-between">
                    <span className="text-[10px] font-black uppercase tracking-widest text-emerald-300 flex items-center gap-1.5">
                      <Sparkles className="w-3.5 h-3.5 text-amber-400" /> XP Global da Conta
                    </span>
                    <div className="text-3xl font-black font-mono text-white mt-1">
                      {(activeXp?.totalXp || 0).toLocaleString('pt-BR')}{' '}
                      <span className="text-sm text-emerald-400">XP</span>
                    </div>
                    <span className="text-[11px] text-zinc-400 mt-1">
                      Soma real de Filmes + Troféus + Países + Anos
                    </span>
                  </div>

                  <div className="rounded-2xl bg-zinc-900/80 border border-purple-500/30 p-4 flex flex-col justify-between">
                    <span className="text-[10px] font-black uppercase tracking-widest text-purple-300 flex items-center gap-1.5">
                      <Target className="w-3.5 h-3.5 text-purple-400" /> Próxima Patente
                    </span>
                    {activeXp?.nextTitleMilestone ? (
                      <>
                        <div className="text-sm font-black text-white leading-snug mt-1 line-clamp-2">
                          Nv.{activeXp.nextTitleMilestone.level}: “{activeXp.nextTitleMilestone.title}”
                        </div>
                        <span className="text-[11px] text-amber-300 font-bold mt-1">
                          Faltam {activeXp.nextTitleMilestone.level - (activeXp.level || 1)} nível(is)!
                        </span>
                      </>
                    ) : (
                      <div className="text-sm font-black text-amber-300 mt-2">
                        👑 Nível Máximo Lendário Alcançado!
                      </div>
                    )}
                  </div>
                </div>
              </div>

              {/* Barra Empilhada da Composição de XP (4 Motores do Jogo) */}
              <div className="rounded-2xl bg-zinc-900/75 border border-zinc-800/90 p-4 flex flex-col gap-3">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                  <span className="text-xs font-black uppercase tracking-wider text-zinc-200 flex items-center gap-2">
                    <Zap className="w-4 h-4 text-amber-400" />
                    Anatomia Completa do XP — De Onde Vem o Seu Poder?
                  </span>
                  <span className="text-[11px] font-mono text-zinc-400">
                    7 Sistemas Integrados • 100% Tempo Real
                  </span>
                </div>

                {/* Barra Segmentada */}
                <div className="w-full h-4 rounded-full bg-zinc-950 border border-zinc-800 overflow-hidden flex p-0.5 gap-0.5">
                  <div
                    style={{ width: `${pctTrophiesXp}%` }}
                    className="h-full bg-purple-500 rounded-l-full transition-all"
                    title={`Troféus: ${trophiesXp} XP (${pctTrophiesXp}%)`}
                  />
                  <div
                    style={{ width: `${pctMoviesXp}%` }}
                    className="h-full bg-amber-400 transition-all"
                    title={`Catálogo de Filmes: ${moviesXp} XP (${pctMoviesXp}%)`}
                  />
                  <div
                    style={{ width: `${pctTimeMachineXp}%` }}
                    className="h-full bg-cyan-400 transition-all"
                    title={`Máquina do Tempo: ${timeMachineXp} XP (${pctTimeMachineXp}%)`}
                  />
                  <div
                    style={{ width: `${pctCountriesXp}%` }}
                    className="h-full bg-emerald-400 transition-all"
                    title={`Desafio 195 Países: ${countriesXp} XP (${pctCountriesXp}%)`}
                  />
                  <div
                    style={{ width: `${pctObservatoryXp}%` }}
                    className="h-full bg-indigo-400 transition-all"
                    title={`Observatório Astral: ${observatoryXp} XP (${pctObservatoryXp}%)`}
                  />
                  <div
                    style={{ width: `${pctWalkOfFameXp}%` }}
                    className="h-full bg-rose-400 transition-all"
                    title={`Álbum da Fama: ${walkOfFameXp} XP (${pctWalkOfFameXp}%)`}
                  />
                  <div
                    style={{ width: `${pctGuildaXp}%` }}
                    className="h-full bg-gradient-to-r from-fuchsia-400 via-emerald-300 to-amber-300 rounded-r-full transition-all"
                    title={`Guilda do Destino: +${guildaXp} XP (${pctGuildaXp}%) • Sessão +${secretDrawXp} • Quimera +${chimeraXp} • Bingo +${bingoXp}`}
                  />
                </div>

                {/* Legenda dos 6 Motores */}
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5 pt-1">
                  <div className="flex items-center justify-between rounded-xl bg-zinc-950/90 border border-purple-500/30 px-3 py-2">
                    <div className="flex items-center gap-2">
                      <span className="w-2.5 h-2.5 rounded-full bg-purple-500" />
                      <span className="text-xs font-bold text-zinc-200">🏆 Troféus</span>
                    </div>
                    <span className="text-xs font-mono font-black text-purple-300">
                      +{trophiesXp.toLocaleString('pt-BR')} XP ({pctTrophiesXp}%)
                    </span>
                  </div>

                  <div className="flex items-center justify-between rounded-xl bg-zinc-950/90 border border-amber-500/30 px-3 py-2">
                    <div className="flex items-center gap-2">
                      <span className="w-2.5 h-2.5 rounded-full bg-amber-400" />
                      <span className="text-xs font-bold text-zinc-200">
                        🎬 Filmes ({xpSources.movies?.count || 0}×10)
                      </span>
                    </div>
                    <span className="text-xs font-mono font-black text-amber-300">
                      +{moviesXp.toLocaleString('pt-BR')} XP ({pctMoviesXp}%)
                    </span>
                  </div>

                  <div className="flex items-center justify-between rounded-xl bg-zinc-950/90 border border-cyan-500/30 px-3 py-2">
                    <div className="flex items-center gap-2">
                      <span className="w-2.5 h-2.5 rounded-full bg-cyan-400" />
                      <span className="text-xs font-bold text-zinc-200">⏳ Máquina do Tempo</span>
                    </div>
                    <span className="text-xs font-mono font-black text-cyan-300">
                      +{timeMachineXp.toLocaleString('pt-BR')} XP ({pctTimeMachineXp}%)
                    </span>
                  </div>

                  <div className="flex items-center justify-between rounded-xl bg-zinc-950/90 border border-emerald-500/30 px-3 py-2">
                    <div className="flex items-center gap-2">
                      <span className="w-2.5 h-2.5 rounded-full bg-emerald-400" />
                      <span className="text-xs font-bold text-zinc-200">🌍 Desafio 195</span>
                    </div>
                    <span className="text-xs font-mono font-black text-emerald-300">
                      +{countriesXp.toLocaleString('pt-BR')} XP ({pctCountriesXp}%)
                    </span>
                  </div>

                  <div className="flex items-center justify-between rounded-xl bg-zinc-950/90 border border-indigo-500/30 px-3 py-2">
                    <div className="flex items-center gap-2 min-w-0">
                      <span className="w-2.5 h-2.5 rounded-full bg-indigo-400 shrink-0" />
                      <span className="text-xs font-bold text-zinc-200 truncate">
                        🔭 Observatório Astral
                      </span>
                    </div>
                    <span className="text-xs font-mono font-black text-indigo-300 shrink-0">
                      +{observatoryXp.toLocaleString('pt-BR')} XP ({pctObservatoryXp}%)
                    </span>
                  </div>

                  <div className="flex items-center justify-between rounded-xl bg-zinc-950/90 border border-rose-500/30 px-3 py-2">
                    <div className="flex items-center gap-2">
                      <span className="w-2.5 h-2.5 rounded-full bg-rose-400" />
                      <span className="text-xs font-bold text-zinc-200">
                        🌟 Álbum da Fama{' '}
                        <span className="text-[10px] font-normal text-zinc-400">(Atores &amp; Diretores)</span>
                      </span>
                    </div>
                    <span className="text-xs font-mono font-black text-rose-300">
                      +{walkOfFameXp.toLocaleString('pt-BR')} XP ({pctWalkOfFameXp}%)
                    </span>
                  </div>

                  <div className="sm:col-span-2 lg:col-span-3 flex flex-wrap items-center justify-between gap-2 rounded-xl bg-zinc-950/90 border border-fuchsia-500/35 px-3.5 py-2.5">
                    <div className="flex flex-wrap items-center gap-2.5">
                      <span className="w-2.5 h-2.5 rounded-full bg-gradient-to-r from-fuchsia-400 via-emerald-300 to-amber-300 shrink-0" />
                      <span className="text-xs font-black text-zinc-100">⚔️ Guilda do Destino</span>
                      <div className="flex flex-wrap items-center gap-1.5 text-[10px] font-mono">
                        <span className="px-2 py-0.5 rounded-md bg-fuchsia-500/15 border border-fuchsia-400/30 text-fuchsia-300">
                          🃏 Sessão +{secretDrawXp.toLocaleString('pt-BR')} XP
                        </span>
                        <span className="px-2 py-0.5 rounded-md bg-emerald-500/15 border border-emerald-400/30 text-emerald-300">
                          🧬 Quimera +{chimeraXp.toLocaleString('pt-BR')} XP
                        </span>
                        <span className="px-2 py-0.5 rounded-md bg-amber-500/15 border border-amber-400/30 text-amber-300">
                          🎯 Bingo +{bingoXp.toLocaleString('pt-BR')} XP
                        </span>
                      </div>
                    </div>
                    <span className="text-xs font-mono font-black text-amber-200">
                      +{guildaXp.toLocaleString('pt-BR')} XP ({pctGuildaXp}%)
                    </span>
                  </div>
                </div>
              </div>

              {/* Barra Empilhada & Extrato Oficial da Economia de Ouro (🪙) */}
              <div className="rounded-2xl bg-zinc-900/75 border border-amber-500/35 p-4 flex flex-col gap-3.5">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                  <span className="text-xs font-black uppercase tracking-wider text-amber-200 flex items-center gap-2">
                    <span>🪙</span>
                    Economia Oficial do Ouro — Ganhos, Gastos &amp; Fontes (Curva dos Dois Extremos)
                  </span>
                  <div className="flex flex-wrap items-center gap-2 text-[11px] font-mono">
                    <span className="px-2.5 py-0.5 rounded-lg bg-emerald-500/15 border border-emerald-400/40 text-emerald-300 font-black">
                      Ganhos: +{goldOverview.totalEarned.toLocaleString('pt-BR')} 🪙
                    </span>
                    <span className="px-2.5 py-0.5 rounded-lg bg-rose-500/15 border border-rose-400/40 text-rose-300 font-black">
                      Gastos: -{goldOverview.spentCoins.toLocaleString('pt-BR')} 🪙
                    </span>
                    <span className="px-2.5 py-0.5 rounded-lg bg-amber-500/20 border border-amber-400/60 text-amber-200 font-black">
                      Saldo: 🪙 {goldOverview.coinsBalance.toLocaleString('pt-BR')}
                    </span>
                  </div>
                </div>

                {/* Barra Segmentada das Fontes de Ouro */}
                <div className="w-full h-3.5 rounded-full bg-zinc-950 border border-zinc-800 overflow-hidden flex p-0.5 gap-0.5">
                  <div
                    style={{ width: `${goldOverview.pctMovies}%` }}
                    className="h-full bg-amber-400 rounded-l-full transition-all"
                    title={`Catálogo de Filmes: +${goldOverview.moviesGold} 🪙 (${goldOverview.pctMovies}%)`}
                  />
                  <div
                    style={{ width: `${goldOverview.pctSecret}%` }}
                    className="h-full bg-fuchsia-400 transition-all"
                    title={`Sessão Secreta: +${goldOverview.secretGold} 🪙 (${goldOverview.pctSecret}%)`}
                  />
                  <div
                    style={{ width: `${goldOverview.pctChimera}%` }}
                    className="h-full bg-emerald-400 transition-all"
                    title={`Quimera Cinéfila: +${goldOverview.chimeraGold} 🪙 (${goldOverview.pctChimera}%)`}
                  />
                  <div
                    style={{ width: `${goldOverview.pctBingo}%` }}
                    className="h-full bg-sky-400 transition-all"
                    title={`Pergaminhos 4×4: +${goldOverview.bingoGold} 🪙 (${goldOverview.pctBingo}%)`}
                  />
                  <div
                    style={{ width: `${goldOverview.pctObservatory}%` }}
                    className="h-full bg-cyan-400 transition-all"
                    title={`Observatório Astral: +${goldOverview.observatoryGold} 🪙 (${goldOverview.pctObservatory}%)`}
                  />
                  <div
                    style={{ width: `${goldOverview.pctMystery}%` }}
                    className="h-full bg-purple-400 rounded-r-full transition-all"
                    title={`Relicário 35mm: +${goldOverview.mysteryBoxGold} 🪙 (${goldOverview.pctMystery}%)`}
                  />
                </div>

                {/* Fontes de Ouro em Cards */}
                <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2">
                  <div className="rounded-xl bg-zinc-950/90 border border-amber-500/35 px-3 py-2 flex flex-col gap-0.5">
                    <span className="text-[10px] font-black text-amber-300">
                      🎬 Novos Filmes ({goldOverview.rewardedMoviesCount}×)
                    </span>
                    <span className="text-xs font-mono font-black text-white">
                      +{goldOverview.moviesGold.toLocaleString('pt-BR')} 🪙 ({goldOverview.pctMovies}%)
                    </span>
                  </div>
                  <div className="rounded-xl bg-zinc-950/90 border border-fuchsia-500/35 px-3 py-2 flex flex-col gap-0.5">
                    <span className="text-[10px] font-black text-fuchsia-300">🃏 Sessão Secreta</span>
                    <span className="text-xs font-mono font-black text-white">
                      +{goldOverview.secretGold.toLocaleString('pt-BR')} 🪙 ({goldOverview.pctSecret}%)
                    </span>
                  </div>
                  <div className="rounded-xl bg-zinc-950/90 border border-emerald-500/35 px-3 py-2 flex flex-col gap-0.5">
                    <span className="text-[10px] font-black text-emerald-300">🧬 Quimera Cinéfila</span>
                    <span className="text-xs font-mono font-black text-white">
                      +{goldOverview.chimeraGold.toLocaleString('pt-BR')} 🪙 ({goldOverview.pctChimera}%)
                    </span>
                  </div>
                  <div className="rounded-xl bg-zinc-950/90 border border-sky-500/35 px-3 py-2 flex flex-col gap-0.5">
                    <span className="text-[10px] font-black text-sky-300">🎯 Bingo 4×4</span>
                    <span className="text-xs font-mono font-black text-white">
                      +{goldOverview.bingoGold.toLocaleString('pt-BR')} 🪙 ({goldOverview.pctBingo}%)
                    </span>
                  </div>
                  <div className="rounded-xl bg-zinc-950/90 border border-cyan-500/35 px-3 py-2 flex flex-col gap-0.5">
                    <span className="text-[10px] font-black text-cyan-300">🔭 Observatório</span>
                    <span className="text-xs font-mono font-black text-white">
                      +{goldOverview.observatoryGold.toLocaleString('pt-BR')} 🪙 ({goldOverview.pctObservatory}%)
                    </span>
                  </div>
                  <div className="rounded-xl bg-zinc-950/90 border border-purple-500/35 px-3 py-2 flex flex-col gap-0.5">
                    <span className="text-[10px] font-black text-purple-300">
                      🎰 Relicário ({goldOverview.boxesOpened}×)
                    </span>
                    <span className="text-xs font-mono font-black text-white">
                      +{goldOverview.mysteryBoxGold.toLocaleString('pt-BR')} 🪙 ({goldOverview.pctMystery}%)
                    </span>
                  </div>
                </div>

                {/* Detalhamento das 6 Faixas de Votos TMDB ("Dois Extremos", teto 25 🪙) */}
                <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2 pt-1 border-t border-zinc-800/80">
                  {MOVIE_GOLD_BAND_ORDER.map((bandKey) => {
                    const meta = MOVIE_GOLD_BAND_META[bandKey];
                    const row = goldOverview.byBand?.[bandKey] || { count: 0, totalGold: 0 };
                    return (
                      <div
                        key={bandKey}
                        className="rounded-xl bg-zinc-950/80 border border-zinc-800/90 px-2.5 py-1.5 flex flex-col gap-0.5"
                      >
                        <div className="flex items-center justify-between text-[9.5px] font-black">
                          <span className={meta.color}>
                            {meta.icon} {meta.shortLabel}
                          </span>
                          <span className="font-mono text-zinc-500">{meta.coinsEach}🪙</span>
                        </div>
                        <div className="flex items-center justify-between text-[11px] font-mono font-black">
                          <span className="text-zinc-300">{row.count || 0}×</span>
                          <span className="text-amber-300">+{(row.totalGold || 0).toLocaleString('pt-BR')} 🪙</span>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>
          </div>

          {/* DETALHAMENTO PROFUNDO DOS SUBSISTEMAS DE XP (LAYOUT 3, 3, 3) */}
          <div className="grid grid-cols-1 xl:grid-cols-3 gap-5">
            {/* Subsistema 1: Troféus por Tier + Estrelas Infinitas */}
            <div className="rounded-3xl bg-zinc-950/90 border border-purple-500/30 p-5 flex flex-col justify-between gap-4">
              <div className="flex flex-col gap-3">
                <div className="flex items-center justify-between border-b border-zinc-800/80 pb-3">
                  <div>
                    <span className="text-[10px] font-black uppercase tracking-widest text-purple-400">
                      Sistema de Conquistas
                    </span>
                    <h3 className="text-base font-black text-white flex items-center gap-2 flex-wrap">
                      <span>
                        🏆 {xpSources.trophies?.totalUnlocked || 0} / {xpSources.trophies?.totalAvailable || 0} Troféus
                      </span>
                      {(xpSources.trophies?.extraStarsCount || 0) > 0 && (
                        <span className="text-xs font-mono font-black text-cyan-300 bg-cyan-500/15 border border-cyan-400/35 px-2 py-0.5 rounded-lg">
                          + {xpSources.trophies.extraStarsCount}★ Infinitos
                        </span>
                      )}
                    </h3>
                  </div>
                  <span className="text-xs font-mono font-black px-2.5 py-1 rounded-xl bg-purple-500/20 border border-purple-400/40 text-purple-200">
                    +{trophiesXp.toLocaleString('pt-BR')} XP
                  </span>
                </div>

                <div className="flex flex-col gap-2">
                  {['platinum', 'mythic', 'gold', 'epic', 'silver', 'bronze'].map((tierKey) => {
                    const tInfo = xpSources.trophies?.byTier?.[tierKey];
                    if (!tInfo) return null;
                    const tMeta = TROPHY_TIER_META[tierKey] || {};
                    const tColor = tInfo.color || tMeta.color || 'text-zinc-200';
                    const tIcon = tInfo.icon || tMeta.icon || '🏅';
                    const tLabel = tInfo.label || tMeta.label || tierKey;
                    const tXpEach = tInfo.xpEach ?? tMeta.xpEach ?? 0;
                    const pct = tInfo.total > 0 ? Math.round((tInfo.count / tInfo.total) * 100) : 0;
                    return (
                      <div key={tierKey} className="rounded-xl bg-zinc-900/70 border border-zinc-800/90 px-3 py-2 flex flex-col gap-1">
                        <div className="flex items-center justify-between text-xs">
                          <span className={`font-black ${tColor}`}>
                            {tIcon} {tLabel} <span className="text-[10px] text-zinc-500">({tXpEach} XP)</span>
                          </span>
                          <span className="font-mono font-bold text-zinc-200">
                            {tInfo.count}/{tInfo.total}{' '}
                            <span className="text-amber-300 ml-1">+{tInfo.totalXp} XP</span>
                          </span>
                        </div>
                        <div className="w-full h-1.5 rounded-full bg-zinc-950 overflow-hidden">
                          <div className="h-full bg-purple-400 rounded-full" style={{ width: `${pct}%` }} />
                        </div>
                      </div>
                    );
                  })}

                  {/* Troféus Infinitos (Estrelas Extras ★) */}
                  {(() => {
                    const extraStarsCount = Number(xpSources.trophies?.extraStarsCount) || 0;
                    const extraStarsXp = Number(xpSources.trophies?.extraStarsXp) || 0;
                    return (
                      <div className="rounded-xl bg-gradient-to-r from-cyan-950/35 via-fuchsia-950/25 to-zinc-900/75 border border-cyan-400/35 px-3 py-2 flex flex-col gap-1">
                        <div className="flex items-center justify-between text-xs">
                          <span className="font-black text-cyan-300">
                            🌟 Infinito <span className="text-[10px] text-cyan-400/80">(55 XP / ★)</span>
                          </span>
                          <span className="font-mono font-bold text-zinc-200">
                            {extraStarsCount}★/∞{' '}
                            <span className="text-amber-300 ml-1">+{extraStarsXp} XP</span>
                          </span>
                        </div>
                        <div className="w-full h-1.5 rounded-full bg-zinc-950 overflow-hidden">
                          <div
                            className="h-full bg-gradient-to-r from-cyan-400 via-fuchsia-400 to-amber-300 rounded-full transition-all duration-500"
                            style={{ width: `${extraStarsCount > 0 ? 100 : 0}%` }}
                          />
                        </div>
                      </div>
                    );
                  })()}
                </div>
              </div>

              {onNavigateTab && (
                <button
                  type="button"
                  onClick={() => onNavigateTab('trophies')}
                  className="w-full py-2.5 rounded-xl bg-purple-500/15 hover:bg-purple-500/25 border border-purple-400/40 text-xs font-black uppercase tracking-wider text-purple-200 flex items-center justify-center gap-1.5 cursor-pointer transition-all"
                >
                  <span>Abrir Salão de Troféus</span>
                  <ChevronRight className="w-4 h-4" />
                </button>
              )}
            </div>

            {/* Subsistema 2: Desafio Mundial 195 Países por Raridade */}
            <div className="rounded-3xl bg-zinc-950/90 border border-emerald-500/30 p-5 flex flex-col justify-between gap-4">
              <div className="flex flex-col gap-3">
                <div className="flex items-center justify-between border-b border-zinc-800/80 pb-3">
                  <div>
                    <span className="text-[10px] font-black uppercase tracking-widest text-emerald-400">
                      Geopolítica Cinematográfica
                    </span>
                    <h3 className="text-base font-black text-white">
                      🌍 {xpSources.countries?.totalConqueredCount || 0} / 195 Países ONU
                    </h3>
                  </div>
                  <span className="text-xs font-mono font-black px-2.5 py-1 rounded-xl bg-emerald-500/20 border border-emerald-400/40 text-emerald-200">
                    +{countriesXp.toLocaleString('pt-BR')} XP
                  </span>
                </div>

                {xpSources.countries?.pendingCoproductionsCount > 0 && (
                  <div className="rounded-xl bg-amber-500/15 border border-amber-400/40 px-3 py-2 flex items-center gap-2 text-[11px] text-amber-200 font-bold">
                    <AlertTriangle className="w-4 h-4 text-amber-400 shrink-0" />
                    <span>
                      {xpSources.countries.pendingCoproductionsCount} coprodução(ões) aguardando bandeira oficial (XP retido!)
                    </span>
                  </div>
                )}

                <div className="flex flex-col gap-2">
                  {['mythic', 'relic', 'legendary', 'epic', 'rare', 'common'].map((rKey) => {
                    const rInfo = xpSources.countries?.byRarity?.[rKey];
                    if (!rInfo) return null;
                    const rMeta = COUNTRY_RARITY_META[rKey] || {};
                    const rColor = rInfo.color || rMeta.color || 'text-zinc-200';
                    const rIcon = rInfo.icon || rMeta.icon || '🌍';
                    const rLabel = rInfo.pluralLabel || rMeta.pluralLabel || rInfo.label || rKey;
                    const rXpEach = rInfo.xpEach ?? rMeta.xpEach ?? 0;
                    const pct = rInfo.total > 0 ? Math.round((rInfo.count / rInfo.total) * 100) : 0;
                    return (
                      <div key={rKey} className="rounded-xl bg-zinc-900/70 border border-zinc-800/90 px-3 py-2 flex flex-col gap-1">
                        <div className="flex items-center justify-between text-xs">
                          <span className={`font-black ${rColor}`}>
                            {rIcon} {rLabel} <span className="text-[10px] text-zinc-500">({rXpEach} XP)</span>
                          </span>
                          <span className="font-mono font-bold text-zinc-200">
                            {rInfo.count}/{rInfo.total}{' '}
                            <span className="text-emerald-300 ml-1">+{rInfo.totalXp} XP</span>
                          </span>
                        </div>
                        <div className="w-full h-1.5 rounded-full bg-zinc-950 overflow-hidden">
                          <div className="h-full bg-emerald-400 rounded-full" style={{ width: `${pct}%` }} />
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>

              {onNavigateTab && (
                <button
                  type="button"
                  onClick={() => onNavigateTab('challenge')}
                  className="w-full py-2.5 rounded-xl bg-emerald-500/15 hover:bg-emerald-500/25 border border-emerald-400/40 text-xs font-black uppercase tracking-wider text-emerald-200 flex items-center justify-center gap-1.5 cursor-pointer transition-all"
                >
                  <span>Abrir Passaporte 195 Países</span>
                  <ChevronRight className="w-4 h-4" />
                </button>
              )}
            </div>

            {/* Subsistema 3: Máquina do Tempo por Era & Décadas */}
            <div className="rounded-3xl bg-zinc-950/90 border border-cyan-500/30 p-5 flex flex-col justify-between gap-4">
              <div className="flex flex-col gap-3">
                <div className="flex items-center justify-between border-b border-zinc-800/80 pb-3">
                  <div>
                    <span className="text-[10px] font-black uppercase tracking-widest text-cyan-400">
                      Capacitor de Fluxo Temporal
                    </span>
                    <h3 className="text-base font-black text-white">
                      ⏳ {xpSources.timeMachine?.totalConqueredYears || 0} / {xpSources.timeMachine?.totalOfficialYears || 108} Anos
                    </h3>
                  </div>
                  <span className="text-xs font-mono font-black px-2.5 py-1 rounded-xl bg-cyan-500/20 border border-cyan-400/40 text-cyan-200">
                    +{timeMachineXp.toLocaleString('pt-BR')} XP
                  </span>
                </div>

                {/* Décadas Platinadas */}
                <div className="rounded-xl bg-zinc-900/80 border border-zinc-800 px-3 py-2 flex flex-col gap-1.5 text-xs">
                  <div className="flex items-center justify-between">
                    <span className="text-zinc-300 font-bold">
                      🏆 Relíquias de Década (10/10):
                    </span>
                    <span className="font-mono font-black text-amber-300">
                      {Object.keys(xpSources.timeMachine?.completedDecades || {}).length} décadas (+{xpSources.timeMachine?.decadesXp || 0} XP)
                    </span>
                  </div>
                  {Object.keys(xpSources.timeMachine?.completedDecades || {}).length > 0 && (
                    <div className="flex flex-wrap gap-1.5 pt-0.5">
                      {Object.values(xpSources.timeMachine.completedDecades).map((dec) => (
                        <span
                          key={dec.id}
                          className="text-[10px] font-black px-2 py-0.5 rounded-md bg-amber-500/15 border border-amber-400/40 text-amber-200"
                        >
                          👑 {dec.label}
                        </span>
                      ))}
                    </div>
                  )}
                </div>

                <div className="flex flex-col gap-2">
                  {['mythic', 'legendary', 'epic', 'rare', 'common'].map((rKey) => {
                    const rInfo = xpSources.timeMachine?.byRarity?.[rKey];
                    if (!rInfo) return null;
                    const tmMeta = TIME_MACHINE_RARITY_META[rKey] || {};
                    const tmColor = rInfo.color || tmMeta.color || 'text-zinc-200';
                    const tmIcon = rInfo.icon || tmMeta.icon || '⏳';
                    const tmLabel = rInfo.label || tmMeta.label || rKey;
                    const tmEra = rInfo.eraRangeLabel || tmMeta.eraRangeLabel || '';
                    const tmXpEach = rInfo.xp ?? rInfo.xpEach ?? tmMeta.xpEach ?? 0;
                    const pct = rInfo.total > 0 ? Math.round((rInfo.count / rInfo.total) * 100) : 0;
                    return (
                      <div key={rKey} className="rounded-xl bg-zinc-900/70 border border-zinc-800/90 px-3 py-2 flex flex-col gap-1">
                        <div className="flex items-center justify-between text-xs">
                          <span className={`font-black ${tmColor}`}>
                            {tmIcon} {tmLabel}{' '}
                            <span className="text-[10px] text-zinc-500">
                              ({tmEra} • {tmXpEach} XP)
                            </span>
                          </span>
                          <span className="font-mono font-bold text-zinc-200">
                            {rInfo.count}/{rInfo.total}{' '}
                            <span className="text-cyan-300 ml-1">+{rInfo.totalXp} XP</span>
                          </span>
                        </div>
                        <div className="w-full h-1.5 rounded-full bg-zinc-950 overflow-hidden">
                          <div className="h-full bg-cyan-400 rounded-full" style={{ width: `${pct}%` }} />
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>

              {onNavigateTab && (
                <button
                  type="button"
                  onClick={() => onNavigateTab('time_machine')}
                  className="w-full py-2.5 rounded-xl bg-cyan-500/15 hover:bg-cyan-500/25 border border-cyan-400/40 text-xs font-black uppercase tracking-wider text-cyan-200 flex items-center justify-center gap-1.5 cursor-pointer transition-all"
                >
                  <span>Abrir Máquina do Tempo</span>
                  <ChevronRight className="w-4 h-4" />
                </button>
              )}
            </div>
          </div>

          {/* LINHA CENTRAL (3 SUBSISTEMAS: UNIVERSOS + SESSÃO SECRETA + QUIMERA & BINGO -> LAYOUT 3, 3, 3) */}
          <div className="grid grid-cols-1 xl:grid-cols-3 gap-5">

            {/* Subsistema 4: Observatório Astral & Universos Conquistados */}
            <div className="relative overflow-hidden rounded-3xl bg-zinc-950/90 border border-indigo-500/35 p-5 flex flex-col justify-between gap-4">
              <div className="pointer-events-none absolute -top-16 -right-14 w-48 h-48 rounded-full bg-fuchsia-500/10 blur-3xl" />

              <div className="relative z-10 flex flex-col gap-3">
                <div className="flex items-center justify-between border-b border-zinc-800/80 pb-3">
                  <div>
                    <span className="text-[10px] font-black uppercase tracking-widest text-cyan-400">
                      Observatório &amp; Multiverso
                    </span>
                    <h3 className="text-base font-black text-white">
                      🔭 Observatório &amp; Universos
                    </h3>
                    <div className="text-[11px] font-mono text-zinc-400 mt-0.5">
                      ✨ {observatorySource.starsHarvestedCount || 0} estrelas • 🏆{' '}
                      {universeOverview.completedSagas}/{universeOverview.totalSagas} Sagas
                    </div>
                  </div>
                  <div className="flex items-center gap-1 flex-wrap justify-end shrink-0">
                    <span className="text-xs font-mono font-black px-2.5 py-1 rounded-xl bg-indigo-500/20 border border-indigo-400/40 text-indigo-200">
                      +{observatoryXp.toLocaleString('pt-BR')} XP
                    </span>
                    <span className="text-xs font-mono font-black px-2.5 py-1 rounded-xl bg-amber-500/20 border border-amber-400/50 text-amber-200">
                      +{(observatorySource.totalGold || 0).toLocaleString('pt-BR')} 🪙
                    </span>
                  </div>
                </div>

                {/* Resumo de Migração: Ganhos no Observatório + Legado Antigo */}
                <div className="rounded-xl bg-zinc-900/80 border border-cyan-500/25 px-3 py-2.5 flex flex-col gap-1.5 text-xs">
                  <div className="flex items-center justify-between">
                    <span className="text-zinc-300 font-bold">
                      🔭 Ganhos Atuais ({observatorySource.starsHarvestedCount || 0} estrelas / {observatorySource.portalsOpenedCount || 0} portais):
                    </span>
                    <span className="font-mono font-black text-cyan-300">
                      +{(observatorySource.observatoryEarnedXp || 0).toLocaleString('pt-BR')} XP
                    </span>
                  </div>
                  <div className="flex items-center justify-between text-[11px] text-zinc-400">
                    <span>🌌 Legado do Antigo Universo:</span>
                    <span className="font-mono font-bold text-indigo-300">
                      +{observatoryLegacyXp.toLocaleString('pt-BR')} XP
                    </span>
                  </div>
                  <div className="flex items-center justify-between text-[11px] text-zinc-400">
                    <span>🎬 Obras no Códice ({universeOverview.unlockedCheckpoints}/{universeOverview.totalCheckpoints} marcos):</span>
                    <span className="font-mono font-bold text-indigo-200">
                      {universeOverview.uniqueWatchedMovies}/{universeOverview.uniqueTotalMovies} ({universeOverview.moviesPct}%)
                    </span>
                  </div>
                </div>

                {/* Quebra por Tier do Códice */}
                <div className="flex flex-col gap-2">
                  {universeOverview.byTier.map((row) => (
                    <div key={row.key} className="rounded-xl bg-zinc-900/70 border border-zinc-800/90 px-3 py-2 flex flex-col gap-1">
                      <div className="flex items-center justify-between text-xs gap-2">
                        <span className={`font-black truncate ${row.color}`}>
                          {row.icon} {row.label}
                          {row.inProgress > 0 && (
                            <span className="text-[10px] font-normal text-zinc-500 ml-1">
                              ({row.inProgress} em curso)
                            </span>
                          )}
                        </span>
                        <span className="font-mono font-bold text-zinc-200 shrink-0">
                          {row.completed}/{row.total}
                          <span className="text-indigo-300 ml-1.5">+{row.earnedXp} XP</span>
                        </span>
                      </div>
                      <div className="w-full h-1.5 rounded-full bg-zinc-950 overflow-hidden">
                        <div
                          className={`h-full rounded-full transition-all ${row.barColor}`}
                          style={{ width: `${row.pct}%` }}
                        />
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              {onNavigateTab && (
                <button
                  type="button"
                  onClick={() => onNavigateTab('universes')}
                  className="relative z-10 w-full py-2.5 rounded-xl bg-indigo-500/15 hover:bg-indigo-500/25 border border-indigo-400/40 text-xs font-black uppercase tracking-wider text-indigo-200 flex items-center justify-center gap-1.5 cursor-pointer transition-all"
                >
                  <span>Abrir Códice dos Universos</span>
                  <ChevronRight className="w-4 h-4" />
                </button>
              )}
            </div>

            {/* Subsistema 5: Oráculo do Baralho (Sessão Secreta) */}
            <div className="relative overflow-hidden rounded-3xl bg-zinc-950/90 border border-fuchsia-500/35 p-5 flex flex-col justify-between gap-4">
              <div className="pointer-events-none absolute -top-16 -right-14 w-48 h-48 rounded-full bg-fuchsia-500/10 blur-3xl" />

              <div className="relative z-10 flex flex-col gap-3">
                <div className="flex items-start justify-between gap-2 border-b border-zinc-800/80 pb-3">
                  <div>
                    <span className="text-[10px] font-black uppercase tracking-widest text-fuchsia-400">
                      Oráculo do Baralho
                    </span>
                    <h3 className="text-base font-black text-white">
                      🃏 Sessão Secreta
                    </h3>
                    <div className="text-[11px] font-mono text-zinc-400 mt-0.5">
                      🎯 Fila {secretDrawOverview.activeCount}/{secretDrawOverview.activeLimit} • 🎟️{' '}
                      {secretDrawOverview.chipsRemaining}/{secretDrawOverview.chipsAllowance} • 🪃{' '}
                      {secretDrawOverview.boomerangRemaining}/{secretDrawOverview.boomerangAllowance}
                    </div>
                  </div>
                  <div className="flex flex-col items-end gap-1 shrink-0">
                    <div className="flex items-center gap-1 flex-wrap justify-end">
                      <span className="text-xs font-mono font-black px-2.5 py-1 rounded-xl bg-fuchsia-500/20 border border-fuchsia-400/40 text-fuchsia-200">
                        +{secretDrawOverview.totalXp.toLocaleString('pt-BR')} XP
                      </span>
                      <span className="text-xs font-mono font-black px-2.5 py-1 rounded-xl bg-amber-500/20 border border-amber-400/50 text-amber-200">
                        +{secretDrawOverview.totalGold.toLocaleString('pt-BR')} 🪙
                      </span>
                    </div>
                    <span className="text-[10px] font-mono font-black px-2 py-0.5 rounded-lg bg-amber-500/15 border border-amber-400/35 text-amber-200">
                      🍀 +{secretDrawOverview.sorTotal.toFixed(1)} SOR
                    </span>
                  </div>
                </div>

                {/* Radar do Baralho & Fila */}
                <div className="rounded-xl bg-zinc-900/80 border border-fuchsia-500/25 px-3 py-2.5 flex flex-col gap-1.5 text-xs">
                  <div className="flex items-center justify-between">
                    <span className="text-zinc-300 font-bold">
                      🃏 Baralho ({secretDrawOverview.availableCount} disponíveis):
                    </span>
                    <span className="font-mono font-black text-fuchsia-300">
                      {secretDrawOverview.completedCount} concluído{secretDrawOverview.completedCount === 1 ? '' : 's'}
                    </span>
                  </div>
                  <div className="flex items-center justify-between text-[11px] text-zinc-400">
                    <span>📋 Planilha Única:</span>
                    <span className="font-mono font-bold text-zinc-200">
                      {secretDrawOverview.totalUniqueRows.toLocaleString('pt-BR')} ({secretDrawOverview.watchedCount} já vistas)
                    </span>
                  </div>
                  <div className="pt-0.5 flex items-center gap-1.5 flex-wrap">
                    <span className="text-[10px] font-black px-2 py-0.5 rounded-md bg-sky-500/15 border border-sky-400/35 text-sky-200">
                      🪃 {secretDrawOverview.boomerangCount} Bumerangue
                    </span>
                    <span className="text-[10px] font-black px-2 py-0.5 rounded-md bg-rose-500/15 border border-rose-400/35 text-rose-200">
                      ✂️ {secretDrawOverview.declinedCount} Declinada(s)
                    </span>
                  </div>
                </div>

                {/* Quebra por Naipe de Dificuldade (XP + Ouro + SOR) */}
                <div className="flex flex-col gap-2">
                  {secretDrawOverview.tierRows.map((row) => (
                    <div key={row.key} className="rounded-xl bg-zinc-900/70 border border-zinc-800/90 px-3 py-2 flex flex-col gap-1">
                      <div className="flex items-center justify-between text-xs gap-2">
                        <span className={`font-black truncate ${row.color}`}>
                          {row.icon} {row.label}{' '}
                          <span className="text-[10px] text-zinc-500 font-mono">
                            ({row.xpEach} XP / {row.goldEach} 🪙 • +{row.sorWeight.toFixed(1)} SOR)
                          </span>
                        </span>
                        <span className="font-mono font-bold text-zinc-200 shrink-0">
                          {row.count}
                          <span className="text-fuchsia-300 ml-1.5">+{row.earnedXp} XP</span>
                          <span className="text-zinc-500 mx-1">e</span>
                          <span className="text-amber-300">+{row.earnedGold} 🪙</span>
                        </span>
                      </div>
                      <div className="w-full h-1.5 rounded-full bg-zinc-950 overflow-hidden">
                        <div
                          className={`h-full rounded-full transition-all ${row.barColor}`}
                          style={{ width: `${row.pct}%` }}
                        />
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              {onNavigateTab && (
                <button
                  type="button"
                  onClick={() => onNavigateTab('guilda', 'secret_draw')}
                  className="relative z-10 w-full py-2.5 rounded-xl bg-fuchsia-500/15 hover:bg-fuchsia-500/25 border border-fuchsia-400/40 text-xs font-black uppercase tracking-wider text-fuchsia-200 flex items-center justify-center gap-1.5 cursor-pointer transition-all"
                >
                  <span>Abrir Sessão Secreta</span>
                  <ChevronRight className="w-4 h-4" />
                </button>
              )}
            </div>

            {/* Subsistema 6: Quimera Cinéfila & Pergaminhos da Guilda (Bingo 4x4) */}
            <div className="relative overflow-hidden rounded-3xl bg-zinc-950/90 border border-emerald-500/35 p-5 flex flex-col justify-between gap-4">
              <div className="pointer-events-none absolute -top-16 -right-14 w-48 h-48 rounded-full bg-emerald-500/10 blur-3xl" />

              <div className="relative z-10 flex flex-col gap-3">
                <div className="flex items-start justify-between gap-2 border-b border-zinc-800/80 pb-3">
                  <div>
                    <span className="text-[10px] font-black uppercase tracking-widest text-emerald-400">
                      Guilda do Destino • Contratos &amp; Cartelas
                    </span>
                    <h3 className="text-base font-black text-white">
                      🧬 Quimera &amp; 🎯 Bingo 4×4
                    </h3>
                    <div className="text-[11px] font-mono text-zinc-400 mt-0.5">
                      🧬 Fila {chimeraOverview.activeUsed}/{chimeraOverview.activeLimit} • 🎯{' '}
                      {bingoOverview.completedSquares}/16 casas
                    </div>
                  </div>
                  <div className="flex flex-col items-end gap-1 shrink-0">
                    <div className="flex items-center gap-1 flex-wrap justify-end">
                      <span className="text-xs font-mono font-black px-2.5 py-1 rounded-xl bg-emerald-500/20 border border-emerald-400/40 text-emerald-200">
                        +{(chimeraOverview.totalXp + bingoOverview.totalXp).toLocaleString('pt-BR')} XP
                      </span>
                      <span className="text-xs font-mono font-black px-2.5 py-1 rounded-xl bg-amber-500/20 border border-amber-400/50 text-amber-200">
                        +{(chimeraOverview.totalGold + bingoOverview.totalGold).toLocaleString('pt-BR')} 🪙
                      </span>
                    </div>
                    <span className="text-[10px] font-mono font-black px-2 py-0.5 rounded-lg bg-amber-500/15 border border-amber-400/35 text-amber-200">
                      ⚔️ +{(chimeraOverview.statTotal + bingoOverview.statTotal).toFixed(1)} pts
                    </span>
                  </div>
                </div>

                {/* Bloco 1: Quimera Cinéfila */}
                <div className="rounded-xl bg-zinc-900/80 border border-emerald-500/25 px-3 py-2.5 flex flex-col gap-2 text-xs">
                  <div className="flex items-center justify-between gap-2 flex-wrap">
                    <span className="font-black text-emerald-300">🧬 Quimera Cinéfila</span>
                    <span className="font-mono font-black text-emerald-200">
                      +{chimeraOverview.totalXp.toLocaleString('pt-BR')} XP{' '}
                      <span className="text-zinc-500 mx-0.5">•</span>{' '}
                      <span className="text-amber-300">
                        +{chimeraOverview.totalGold.toLocaleString('pt-BR')} 🪙
                      </span>
                    </span>
                  </div>
                  <div className="grid grid-cols-2 gap-1.5 text-[11px] font-mono">
                    <div className="rounded-lg bg-zinc-950/75 border border-zinc-800 px-2 py-1 flex items-center justify-between">
                      <span className="text-zinc-400">Despertadas</span>
                      <span className="font-bold text-zinc-100">{chimeraOverview.claimedCount}</span>
                    </div>
                    <div className="rounded-lg bg-zinc-950/75 border border-zinc-800 px-2 py-1 flex items-center justify-between">
                      <span className="text-zinc-400">Jackpots</span>
                      <span className="font-bold text-amber-300">🎰 {chimeraOverview.totalJackpotsHit}</span>
                    </div>
                    <div className="rounded-lg bg-zinc-950/75 border border-zinc-800 px-2 py-1 flex items-center justify-between">
                      <span className="text-zinc-400">Fichas / Decl.</span>
                      <span className="font-bold text-sky-300">
                        {chimeraOverview.chipsRemaining} / {chimeraOverview.declineChipsRemaining}
                      </span>
                    </div>
                    <div className="rounded-lg bg-zinc-950/75 border border-zinc-800 px-2 py-1 flex items-center justify-between">
                      <span className="text-zinc-400">Atributos</span>
                      <span className="font-bold text-emerald-300">+{chimeraOverview.statTotal.toFixed(1)}</span>
                    </div>
                  </div>
                  {chimeraOverview.readyCount > 0 && (
                    <div className="text-[10px] font-black text-amber-300 bg-amber-500/15 border border-amber-400/40 rounded-lg px-2 py-1">
                      ✨ {chimeraOverview.readyCount} Quimera(s) pronta(s) para colher XP!
                    </div>
                  )}
                </div>

                {/* Bloco 2: Pergaminhos da Guilda (Bingo Mensal 4x4) */}
                <div className="rounded-xl bg-zinc-900/80 border border-amber-500/25 px-3 py-2.5 flex flex-col gap-2 text-xs">
                  <div className="flex items-center justify-between gap-2 flex-wrap">
                    <span className="font-black text-amber-300">🎯 Bingo Mensal 4×4</span>
                    <span className="font-mono font-black text-amber-200">
                      +{bingoOverview.totalXp.toLocaleString('pt-BR')} XP{' '}
                      <span className="text-zinc-500 mx-0.5">•</span>{' '}
                      <span className="text-yellow-300">
                        +{bingoOverview.totalGold.toLocaleString('pt-BR')} 🪙
                      </span>
                    </span>
                  </div>

                  <div className="flex flex-col gap-1">
                    <div className="flex items-center justify-between text-[11px] text-zinc-300">
                      <span>Cartela ({bingoOverview.activeMonthKey})</span>
                      <span className="font-mono font-bold text-amber-200">
                        {bingoOverview.completedSquares}/16 ({bingoOverview.boardPct}%) • {bingoOverview.completedLines}/8 lin.
                      </span>
                    </div>
                    <div className="w-full h-1.5 rounded-full bg-zinc-950 overflow-hidden">
                      <div
                        className="h-full bg-gradient-to-r from-amber-400 to-emerald-400 rounded-full transition-all"
                        style={{ width: `${bingoOverview.boardPct}%` }}
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-3 gap-1.5 text-[10px] font-mono">
                    <div className="rounded-lg bg-zinc-950/75 border border-zinc-800 px-2 py-1 flex items-center justify-between">
                      <span className="text-zinc-400">16/16</span>
                      <span className="font-bold text-zinc-100">{bingoOverview.completedBoardsCount}</span>
                    </div>
                    <div className="rounded-lg bg-zinc-950/75 border border-zinc-800 px-2 py-1 flex items-center justify-between">
                      <span className="text-zinc-400">Colhidas</span>
                      <span className="font-bold text-amber-200">{bingoOverview.claimedRewardsCount}</span>
                    </div>
                    <div className="rounded-lg bg-zinc-950/75 border border-zinc-800 px-2 py-1 flex items-center justify-between">
                      <span className="text-zinc-400">Pts</span>
                      <span className="font-bold text-emerald-300">+{bingoOverview.statTotal.toFixed(1)}</span>
                    </div>
                  </div>

                  {bingoOverview.readyToClaimCount > 0 && (
                    <div className="text-[10px] font-black text-emerald-300 bg-emerald-500/15 border border-emerald-400/40 rounded-lg px-2 py-1">
                      📜 {bingoOverview.readyToClaimCount} recompensa(s) pronta(s) no Bingo!
                    </div>
                  )}
                </div>
              </div>

              {onNavigateTab && (
                <div className="relative z-10 grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => onNavigateTab('guilda', 'chimera')}
                    className="py-2.5 rounded-xl bg-emerald-500/15 hover:bg-emerald-500/25 border border-emerald-400/40 text-[11px] font-black uppercase tracking-wider text-emerald-200 flex items-center justify-center gap-1 cursor-pointer transition-all"
                  >
                    <span>Abrir Quimera</span>
                    <ChevronRight className="w-3.5 h-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => onNavigateTab('guilda', 'bingo')}
                    className="py-2.5 rounded-xl bg-amber-500/15 hover:bg-amber-500/25 border border-amber-400/40 text-[11px] font-black uppercase tracking-wider text-amber-200 flex items-center justify-center gap-1 cursor-pointer transition-all"
                  >
                    <span>Abrir Bingo</span>
                    <ChevronRight className="w-3.5 h-3.5" />
                  </button>
                </div>
              )}
            </div>
          </div>

          {/* ÁLBUNS DA FAMA (3 ÁLBUNS SEPARADOS) */}
          <div className="grid grid-cols-1 xl:grid-cols-3 gap-5">
            {/* Subsistema 5: Álbum da Fama — Atores, Casais & Elencos */}
            <div className="relative overflow-hidden rounded-3xl bg-zinc-950/90 border border-rose-500/35 p-5 flex flex-col justify-between gap-4">
              <div className="pointer-events-none absolute -top-16 -right-14 w-48 h-48 rounded-full bg-rose-500/10 blur-3xl" />

              <div className="relative z-10 flex flex-col gap-3">
                <div className="flex items-start justify-between gap-2 border-b border-zinc-800/80 pb-3">
                  <div>
                    <span className="text-[10px] font-black uppercase tracking-widest text-rose-400">
                      Álbum da Fama • Atores, Casais &amp; Elencos
                    </span>
                    <h3 className="text-base font-black text-white">
                      🎭 {walkOfFameOverview.actors.stuck} / {walkOfFameOverview.actors.total} Coladas
                    </h3>
                    <div className="text-[11px] font-mono text-zinc-400 mt-0.5">
                      🔓 {walkOfFameOverview.actors.unlocked} Liberadas • 💎 {walkOfFameOverview.actors.diamond} Diamante • ⭐ +{walkOfFameOverview.actors.extraStars} ★
                    </div>
                  </div>
                  <div className="flex flex-col items-end gap-1 shrink-0">
                    <span className="text-xs font-mono font-black px-2.5 py-1 rounded-xl bg-rose-500/20 border border-rose-400/40 text-rose-200">
                      +{walkOfFameOverview.actors.xp.toLocaleString('pt-BR')} XP
                    </span>
                    <span className="text-[10px] font-mono font-black px-2 py-0.5 rounded-lg bg-amber-500/15 border border-amber-400/35 text-amber-200">
                      🌟 +{walkOfFameOverview.actors.carPoints.toFixed(1)} CAR
                    </span>
                  </div>
                </div>

                {/* Radar do Álbum da Fama (Atores) */}
                <div className="rounded-xl bg-zinc-900/80 border border-rose-500/25 px-3 py-2.5 flex flex-col gap-1.5 text-xs">
                  <div className="flex items-center justify-between">
                    <span className="text-zinc-300 font-bold">🎁 Pacotes Misteriosos:</span>
                    <span
                      className={`font-mono font-black ${
                        walkOfFameOverview.pendingPackCount > 0 ? 'text-amber-300' : 'text-zinc-400'
                      }`}
                    >
                      {walkOfFameOverview.pendingPackCount} lacrado(s)
                    </span>
                  </div>
                  <div className="flex items-center justify-between text-[11px] text-zinc-400">
                    <span>🎭 Créditos nas Estrelas:</span>
                    <span className="font-mono font-bold text-rose-200">
                      {walkOfFameOverview.actors.appearances} aparições
                    </span>
                  </div>
                  {(walkOfFameOverview.topStar || walkOfFameOverview.rpgClassTitle) && (
                    <div className="pt-0.5 flex items-center gap-1.5 flex-wrap">
                      {walkOfFameOverview.topStar && (
                        <span className="text-[10px] font-black px-2 py-0.5 rounded-md bg-amber-500/15 border border-amber-400/40 text-amber-200 truncate max-w-full">
                          👑 Líder: {walkOfFameOverview.topStar.icon} {walkOfFameOverview.topStar.name} (
                          {walkOfFameOverview.topStar.watchedCount} filmes)
                        </span>
                      )}
                      {walkOfFameOverview.rpgClassTitle && (
                        <span className="text-[10px] font-bold px-2 py-0.5 rounded-md bg-rose-500/15 border border-rose-400/35 text-rose-200 truncate max-w-full">
                          {walkOfFameOverview.rpgClassTitle}
                        </span>
                      )}
                    </div>
                  )}
                </div>

                {/* Quebra por Rank das Figurinhas (Atores) */}
                <WalkRankBreakdownList
                  rows={walkOfFameOverview.actors.rankRows}
                  lockedCount={walkOfFameOverview.actors.lockedRankECount}
                  lockedHint="< 15%"
                  accent="rose"
                  entityLabel="estrela(s)"
                />
              </div>

              {onNavigateTab && (
                <button
                  type="button"
                  onClick={() => onNavigateTab('walk_of_fame', 'actors')}
                  className="relative z-10 w-full py-2.5 rounded-xl bg-rose-500/15 hover:bg-rose-500/25 border border-rose-400/40 text-xs font-black uppercase tracking-wider text-rose-200 flex items-center justify-center gap-1.5 cursor-pointer transition-all"
                >
                  <span>Abrir Álbum — Atores</span>
                  <ChevronRight className="w-4 h-4" />
                </button>
              )}
            </div>

            {/* Subsistema 6: Álbum da Fama — Dubladores */}
            <div className="relative overflow-hidden rounded-3xl bg-zinc-950/90 border border-amber-500/35 p-5 flex flex-col justify-between gap-4">
              <div className="pointer-events-none absolute -top-16 -right-14 w-48 h-48 rounded-full bg-amber-500/10 blur-3xl" />

              <div className="relative z-10 flex flex-col gap-3">
                <div className="flex items-start justify-between gap-2 border-b border-zinc-800/80 pb-3">
                  <div>
                    <span className="text-[10px] font-black uppercase tracking-widest text-amber-400">
                      Álbum da Fama • Dubladores
                    </span>
                    <h3 className="text-base font-black text-white">
                      🎙️ {walkOfFameOverview.dubladores.stuck} / {walkOfFameOverview.dubladores.total} Coladas
                    </h3>
                    <div className="text-[11px] font-mono text-zinc-400 mt-0.5">
                      🔓 {walkOfFameOverview.dubladores.unlocked} Liberadas • 💎 {walkOfFameOverview.dubladores.diamond} Diamante • ⭐ +{walkOfFameOverview.dubladores.extraStars} ★
                    </div>
                  </div>
                  <div className="flex flex-col items-end gap-1 shrink-0">
                    <span className="text-xs font-mono font-black px-2.5 py-1 rounded-xl bg-amber-500/20 border border-amber-400/40 text-amber-200">
                      +{walkOfFameOverview.dubladores.xp.toLocaleString('pt-BR')} XP
                    </span>
                    <span className="text-[10px] font-mono font-black px-2 py-0.5 rounded-lg bg-amber-500/15 border border-amber-400/35 text-amber-200">
                      🌟 +{walkOfFameOverview.dubladores.carPoints.toFixed(1)} CAR
                    </span>
                  </div>
                </div>

                {/* Radar de Dubladores */}
                <div className="rounded-xl bg-zinc-900/80 border border-amber-500/25 px-3 py-2.5 flex flex-col gap-1.5 text-xs">
                  <div className="flex items-center justify-between text-[11px] text-zinc-400">
                    <span className="text-zinc-300 font-bold">🎙️ Créditos nas Vozes:</span>
                    <span className="font-mono font-black text-amber-200">
                      {walkOfFameOverview.dubladores.appearances} aparições
                    </span>
                  </div>
                  {walkOfFameOverview.dubladores.topStar && (
                    <div className="pt-0.5 flex items-center gap-1.5 flex-wrap">
                      <span className="text-[10px] font-black px-2 py-0.5 rounded-md bg-amber-500/15 border border-amber-400/40 text-amber-200 truncate max-w-full">
                        👑 Líder: {walkOfFameOverview.dubladores.topStar.icon}{' '}
                        {walkOfFameOverview.dubladores.topStar.name} (
                        {walkOfFameOverview.dubladores.topStar.watchedCount} filmes)
                      </span>
                    </div>
                  )}
                </div>

                {/* Quebra por Rank das Figurinhas (Dubladores) */}
                <WalkRankBreakdownList
                  rows={walkOfFameOverview.dubladores.rankRows}
                  lockedCount={walkOfFameOverview.dubladores.lockedRankECount}
                  lockedHint="< 15%"
                  accent="amber"
                  entityLabel="dublador(es)"
                />
              </div>

              {onNavigateTab && (
                <button
                  type="button"
                  onClick={() => onNavigateTab('walk_of_fame', 'dubladores')}
                  className="relative z-10 w-full py-2.5 rounded-xl bg-amber-500/15 hover:bg-amber-500/25 border border-amber-400/40 text-xs font-black uppercase tracking-wider text-amber-200 flex items-center justify-center gap-1.5 cursor-pointer transition-all"
                >
                  <span>Abrir Álbum — Dubladores</span>
                  <ChevronRight className="w-4 h-4" />
                </button>
              )}
            </div>

            {/* Subsistema 7: Álbum da Fama — Diretores & Roteiristas */}
            <div className="relative overflow-hidden rounded-3xl bg-zinc-950/90 border border-cyan-500/35 p-5 flex flex-col justify-between gap-4">
              <div className="pointer-events-none absolute -top-16 -right-14 w-48 h-48 rounded-full bg-cyan-500/10 blur-3xl" />

              <div className="relative z-10 flex flex-col gap-3">
                <div className="flex items-start justify-between gap-2 border-b border-zinc-800/80 pb-3">
                  <div>
                    <span className="text-[10px] font-black uppercase tracking-widest text-cyan-400">
                      Álbum da Fama • Diretores &amp; Roteiristas
                    </span>
                    <h3 className="text-base font-black text-white">
                      🎬 {walkOfFameOverview.directors.stuck} / {walkOfFameOverview.directors.total} Coladas
                    </h3>
                    <div className="text-[11px] font-mono text-zinc-400 mt-0.5">
                      🔓 {walkOfFameOverview.directors.unlocked} Liberadas • 💎 {walkOfFameOverview.directors.diamond} Cânone/Rank X++ • ⭐ +{walkOfFameOverview.directors.extraStars} ★
                    </div>
                  </div>
                  <div className="flex flex-col items-end gap-1 shrink-0">
                    <span className="text-xs font-mono font-black px-2.5 py-1 rounded-xl bg-cyan-500/20 border border-cyan-400/40 text-cyan-200">
                      +{walkOfFameOverview.directors.xp.toLocaleString('pt-BR')} XP
                    </span>
                    <span className="text-[10px] font-mono font-black px-2 py-0.5 rounded-lg bg-amber-500/15 border border-amber-400/35 text-amber-200">
                      🌟 +{walkOfFameOverview.directors.carPoints.toFixed(1)} CAR
                    </span>
                  </div>
                </div>

                {/* Radar de Diretores & Roteiristas */}
                <div className="rounded-xl bg-zinc-900/80 border border-cyan-500/25 px-3 py-2.5 flex flex-col gap-1.5 text-xs">
                  <div className="flex items-center justify-between">
                    <span className="text-zinc-300 font-bold">🎥 Obras nos Cineastas:</span>
                    <span className="font-mono font-black text-cyan-200">
                      {walkOfFameOverview.directors.appearances} créditos
                    </span>
                  </div>
                  {walkOfFameOverview.directors.topStar && (
                    <div className="pt-0.5 flex items-center gap-1.5 flex-wrap">
                      <span className="text-[10px] font-black px-2 py-0.5 rounded-md bg-amber-500/15 border border-amber-400/40 text-amber-200 truncate max-w-full">
                        👑 Líder: {walkOfFameOverview.directors.topStar.icon}{' '}
                        {walkOfFameOverview.directors.topStar.name} (
                        {walkOfFameOverview.directors.topStar.watchedCount} filmes
                        {walkOfFameOverview.directors.topStar.avgUserRating != null
                          ? ` • ★${Number(walkOfFameOverview.directors.topStar.avgUserRating).toFixed(1)}`
                          : ''}
                        )
                      </span>
                    </div>
                  )}
                </div>

                {/* Quebra por Rank das Figurinhas (Diretores) */}
                <WalkRankBreakdownList
                  rows={walkOfFameOverview.directors.rankRows}
                  lockedCount={walkOfFameOverview.directors.lockedRankECount}
                  lockedHint="< 20%"
                  isDirector
                  accent="cyan"
                  entityLabel="cineasta(s)"
                />
              </div>

              {onNavigateTab && (
                <button
                  type="button"
                  onClick={() => onNavigateTab('walk_of_fame', 'directors')}
                  className="relative z-10 w-full py-2.5 rounded-xl bg-cyan-500/15 hover:bg-cyan-500/25 border border-cyan-400/40 text-xs font-black uppercase tracking-wider text-cyan-200 flex items-center justify-center gap-1.5 cursor-pointer transition-all"
                >
                  <span>Abrir Diretores &amp; Roteiristas</span>
                  <ChevronRight className="w-4 h-4" />
                </button>
              )}
            </div>
          </div>
            </>
          )}
        </section>
      )}

      {/* =====================================================================
          ALA 2A: EVOLUÇÃO MULTI-ANO & COMPARATIVO DE TEMPORADAS
         ===================================================================== */}
      {showSection('evolution') && (
        <EvolutionLabSection
          evolution={multiYearEvolution}
          selectedYear={selectedYear}
          onSelectYear={setSelectedYear}
        />
      )}

      {/* =====================================================================
          ALA 2B: LABORATÓRIO DE NOTAS, DIVERGÊNCIAS CRÍTICAS & GÊNEROS
         ===================================================================== */}
      {showSection('pantheon') && (
        <RatingsLabSection pantheon={pantheon} ratingsLab={ratingsLab} />
      )}

      {/* =====================================================================
          ALA 2C: IDADE DO CINEMA, DURAÇÃO, MÍDIAS & SAÚDE DO CATÁLOGO
         ===================================================================== */}
      {showSection('catalog_lab') && (
        <CatalogLabSection catalogLab={catalogLab} />
      )}

      {/* =====================================================================
          ALA 3: MUSEU DE RELÍQUIAS, LOOT RARO & RECORDES EXTREMOS (EXCLUSIVO TOTAL)
         ===================================================================== */}
      {showSection('relics') && !isYearFilterActive && (
        <section className="rounded-3xl border border-purple-500/35 bg-zinc-950/90 p-5 sm:p-7 shadow-2xl flex flex-col gap-5">
          <button
            type="button"
            onClick={() => setShowRelicsMuseum((prev) => !prev)}
            className={`w-full text-left flex flex-col sm:flex-row sm:items-center justify-between gap-3 cursor-pointer group transition-colors ${
              showRelicsMuseum ? 'border-b border-zinc-800/80 pb-4' : ''
            }`}
          >
            <div>
              <span className="text-[10px] font-black uppercase tracking-widest text-purple-300">
                💎 Inventário de Itens Lendários & Curiosidades Extremas
              </span>
              <h2 className="text-xl sm:text-2xl font-black text-white mt-0.5 group-hover:text-purple-200 transition-colors">
                Museu de Relíquias & Recordes Absolutos do Catálogo
              </h2>
            </div>
            <div className="flex items-center justify-between sm:justify-end gap-3 shrink-0">
              <div className="flex flex-col sm:items-end gap-0.5">
                <span className="text-xs font-mono text-zinc-400">
                  {displayedRecords.length} Artefatos Identificados
                </span>
                {showRelicsMuseum &&
                  displayedRecords.some((r) => (r.tiedVariants?.length || 0) > 1) && (
                    <span className="text-[10px] font-mono text-amber-300/90">
                      🔄 Clique nos cards com empate para virar
                    </span>
                  )}
              </div>
              <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-purple-500/15 group-hover:bg-purple-500/25 border border-purple-400/40 text-purple-200 text-xs font-black uppercase tracking-wider transition-all">
                <span>{showRelicsMuseum ? 'Recolher' : 'Expandir'}</span>
                {showRelicsMuseum ? (
                  <ChevronUp className="w-4 h-4" />
                ) : (
                  <ChevronDown className="w-4 h-4" />
                )}
              </span>
            </div>
          </button>

          {showRelicsMuseum && (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
              {displayedRecords.map((rec) => (
                <ExtremeRecordCard key={rec.id} rec={rec} />
              ))}
            </div>
          )}
        </section>
      )}

      {/* =====================================================================
          ALA 5: DUELO TEMPORAL — ANO QUE MAIS ASSISTI vs ANO COM MAIS GRAVAÇÕES
         ===================================================================== */}
      {showSection('years') && (
        <section className="flex flex-col gap-6">
          {/* Dois Cards de Duelo Temporal Histórico (Exclusivo da Campanha Geral) */}
          {!isYearFilterActive && (
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
              {/* Esquerda: O Ano em que Você Mais Assistiu Filmes (year_seen) */}
              <div className="rounded-3xl border border-purple-500/40 bg-gradient-to-br from-zinc-950 via-purple-950/15 to-zinc-950 p-5 sm:p-6 shadow-xl flex flex-col gap-4">
                <div className="flex items-start justify-between gap-3 border-b border-zinc-800/80 pb-3">
                  <div>
                    <span className="text-[10px] font-black uppercase tracking-widest text-purple-300">
                      🍿 Recorde Pessoal de Consumo Real
                    </span>
                    <h3 className="text-lg sm:text-xl font-black text-white">
                      O Ano em que Você Mais Viu Filmes
                    </h3>
                  </div>
                  {yearShowdown.championWatchedYear && (
                    <span className="text-2xl sm:text-3xl font-black font-mono px-3.5 py-1 rounded-2xl bg-purple-500/20 border border-purple-400/50 text-purple-200">
                      {yearShowdown.championWatchedYear.year}
                    </span>
                  )}
                </div>

                {yearShowdown.championWatchedYear ? (
                  <>
                    <div className="grid grid-cols-3 gap-2.5">
                      <div className="rounded-2xl bg-zinc-900/80 border border-zinc-800 p-3">
                        <div className="text-[10px] uppercase font-bold text-zinc-400">Filmes Vistos</div>
                        <div className="text-2xl font-black font-mono text-white mt-0.5">
                          {yearShowdown.championWatchedYear.count}
                        </div>
                        <div className="text-[10px] text-purple-300 font-mono">
                          ~{yearShowdown.championWatchedYear.avgPerMonth}/mês
                        </div>
                      </div>
                      <div className="rounded-2xl bg-zinc-900/80 border border-zinc-800 p-3">
                        <div className="text-[10px] uppercase font-bold text-zinc-400">Horas no Ano</div>
                        <div className="text-2xl font-black font-mono text-cyan-300 mt-0.5">
                          {yearShowdown.championWatchedYear.hours}h
                        </div>
                        <div className="text-[10px] text-zinc-400 font-mono">de maratona</div>
                      </div>
                      <div className="rounded-2xl bg-zinc-900/80 border border-zinc-800 p-3">
                        <div className="text-[10px] uppercase font-bold text-zinc-400">Média Dada</div>
                        <div className="text-2xl font-black font-mono text-amber-300 mt-0.5">
                          {yearShowdown.championWatchedYear.avgRating}
                        </div>
                        <div className="text-[10px] text-zinc-400 font-mono">precisão</div>
                      </div>
                    </div>

                    {yearShowdown.peakMonthEver && (
                      <div className="rounded-2xl bg-purple-500/10 border border-purple-500/30 px-4 py-2.5 flex items-center justify-between text-xs">
                        <span className="text-zinc-200 font-bold">
                          🔥 Mês Mais Insano da Sua História:
                        </span>
                        <span className="font-mono font-black text-purple-200">
                          {yearShowdown.peakMonthEver.label} ({yearShowdown.peakMonthEver.count} filmes!)
                        </span>
                      </div>
                    )}

                    {/* Ranking de Todos os Anos Assistidos */}
                    <div className="flex flex-col gap-2">
                      <span className="text-[10px] font-black uppercase tracking-widest text-zinc-400">
                        Ranking Geral de Anos Assistidos
                      </span>
                      <div className="flex flex-col gap-1.5 max-h-52 overflow-y-auto pr-1">
                        {yearShowdown.watchedYearsRanked.map((yrItem, i) => {
                          const maxC = yearShowdown.championWatchedYear.count || 1;
                          const wPct = Math.round((yrItem.count / maxC) * 100);
                          return (
                            <div key={yrItem.year} className="rounded-xl bg-zinc-900/65 border border-zinc-800/80 px-3 py-2 flex flex-col gap-1">
                              <div className="flex items-center justify-between text-xs">
                                <span className="font-mono font-black text-white">
                                  #{i + 1} • Temporada {yrItem.year}
                                </span>
                                <span className="font-mono text-zinc-300">
                                  <strong className="text-purple-300">{yrItem.count} filmes</strong> • {yrItem.hours}h • ⭐ {yrItem.avgRating}
                                </span>
                              </div>
                              <div className="w-full h-1.5 rounded-full bg-zinc-950 overflow-hidden">
                                <div className="h-full bg-purple-400 rounded-full" style={{ width: `${wPct}%` }} />
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  </>
                ) : (
                  <div className="text-xs text-zinc-500 italic py-8 text-center">Sem registros de ano assistido.</div>
                )}
              </div>

              {/* Direita: O Ano com Mais Gravações / Lançamentos (release_year) */}
              <div className="rounded-3xl border border-amber-500/40 bg-gradient-to-br from-zinc-950 via-amber-950/15 to-zinc-950 p-5 sm:p-6 shadow-xl flex flex-col gap-4">
                <div className="flex items-start justify-between gap-3 border-b border-zinc-800/80 pb-3">
                  <div>
                    <span className="text-[10px] font-black uppercase tracking-widest text-amber-300">
                      🎥 Safra Favorita da História do Cinema
                    </span>
                    <h3 className="text-lg sm:text-xl font-black text-white">
                      O Ano com Mais Filmes Gravados/Lançados
                    </h3>
                  </div>
                  {yearShowdown.championReleaseYear && (
                    <span className="text-2xl sm:text-3xl font-black font-mono px-3.5 py-1 rounded-2xl bg-amber-500/20 border border-amber-400/50 text-amber-200">
                      {yearShowdown.championReleaseYear.year}
                    </span>
                  )}
                </div>

                {yearShowdown.championReleaseYear ? (
                  <>
                    {/* Destaque do Ano Campeão + Melhor Filme da Safra */}
                    <div className="rounded-2xl bg-zinc-900/80 border border-amber-500/30 p-3.5 flex items-center gap-3.5">
                      <PosterThumb
                        url={yearShowdown.championReleaseYear.bestMovie?.poster_url}
                        title={yearShowdown.championReleaseYear.bestMovie?.title}
                        className="w-14 h-20 rounded-xl"
                      />
                      <div className="min-w-0 flex-1">
                        <div className="text-xs font-black text-amber-300">
                          🏆 {yearShowdown.championReleaseYear.count} filmes gravados/lançados em {yearShowdown.championReleaseYear.year}!
                        </div>
                        <div className="text-[11px] text-zinc-300 mt-0.5">
                          Campeão da safra:{' '}
                          <strong className="text-white">
                            {yearShowdown.championReleaseYear.bestMovie?.title}
                          </strong>{' '}
                          (⭐ {Number(yearShowdown.championReleaseYear.bestMovie?.user_rating || 0).toFixed(3)})
                        </div>
                        <div className="text-[10px] font-mono text-zinc-400 mt-1">
                          {yearShowdown.championReleaseYear.hours}h somadas • Média da safra: ⭐ {yearShowdown.championReleaseYear.avgRating}
                        </div>
                      </div>
                    </div>

                    {/* Top 10 Anos de Lançamento */}
                    <div className="flex flex-col gap-2">
                      <span className="text-[10px] font-black uppercase tracking-widest text-zinc-400">
                        Top 10 Anos de Lançamento Mais Presentes ({yearShowdown.totalDistinctReleaseYears} anos distintos)
                      </span>
                      <div className="flex flex-col gap-1.5 max-h-52 overflow-y-auto pr-1">
                        {yearShowdown.releaseYearsRanked.map((ryItem, i) => {
                          const maxC = yearShowdown.championReleaseYear.count || 1;
                          const wPct = Math.round((ryItem.count / maxC) * 100);
                          return (
                            <div key={ryItem.year} className="rounded-xl bg-zinc-900/65 border border-zinc-800/80 px-3 py-2 flex flex-col gap-1">
                              <div className="flex items-center justify-between text-xs gap-2">
                                <span className="font-mono font-black text-white shrink-0">
                                  #{i + 1} • Safra {ryItem.year}
                                </span>
                                <span className="text-[11px] text-zinc-400 truncate">
                                  Top: {ryItem.bestMovie?.title}
                                </span>
                                <span className="font-mono font-black text-amber-300 shrink-0">
                                  {ryItem.count}x
                                </span>
                              </div>
                              <div className="w-full h-1.5 rounded-full bg-zinc-950 overflow-hidden">
                                <div className="h-full bg-amber-400 rounded-full" style={{ width: `${wPct}%` }} />
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  </>
                ) : (
                  <div className="text-xs text-zinc-500 italic py-8 text-center">Sem anos de lançamento.</div>
                )}
              </div>
            </div>
          )}

          {/* Gráficos Temporais: Evolução Mensal + Curva de Notas & Décadas */}
          <div className="rounded-3xl bg-zinc-950/90 border border-zinc-800/90 p-5 sm:p-6 flex flex-col gap-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-zinc-800/80 pb-3">
              <span className="text-xs font-black uppercase tracking-wider text-zinc-200 flex items-center gap-2">
                <TrendingUp className="w-4 h-4 text-purple-400" />
                Ritmo de Sessões Mês a Mês ({selectedYear})
              </span>
              {selectedYear === 'Geral' && (
                <div className="flex bg-zinc-900 p-1 rounded-xl border border-zinc-800 text-[10px] font-black uppercase">
                  {[
                    { id: 'combined', label: 'Mesclado' },
                    { id: 'grid', label: 'Grade Anual' },
                    { id: 'table', label: 'Planilha' },
                  ].map((m) => (
                    <button
                      key={m.id}
                      type="button"
                      onClick={() => setCompareMode(m.id)}
                      className={`px-3 py-1 rounded-lg cursor-pointer transition-all ${
                        compareMode === m.id
                          ? 'bg-purple-500/25 text-purple-300 border border-purple-400/40'
                          : 'text-zinc-400 hover:text-white'
                      }`}
                    >
                      {m.label}
                    </button>
                  ))}
                </div>
              )}
            </div>

            {selectedYear === 'Geral' && compareMode === 'table' ? (
              <div className="w-full overflow-x-auto border border-zinc-800 rounded-2xl bg-zinc-900/40">
                <table className="w-full text-left border-collapse text-xs">
                  <thead>
                    <tr className="bg-zinc-950 border-b border-zinc-800">
                      <th className="p-2.5 text-zinc-400 font-black uppercase">Mês</th>
                      {availableYears.map((yr) => (
                        <th key={yr} className="p-2.5 text-zinc-200 font-mono font-black text-center">{yr}</th>
                      ))}
                      <th className="p-2.5 text-amber-300 font-black uppercase text-center">Total</th>
                    </tr>
                  </thead>
                  <tbody>
                    {MONTH_NAMES.map((mName, mIdx) => {
                      let rTotal = 0;
                      return (
                        <tr key={mName} className="border-b border-zinc-800/50 hover:bg-zinc-900/50">
                          <td className="p-2.5 font-bold text-zinc-200">{mName}</td>
                          {availableYears.map((yr) => {
                            const c = monthlyComparisonData[mIdx]?.[yr] || 0;
                            rTotal += c;
                            return (
                              <td key={yr} className="p-2.5 text-center font-mono text-zinc-300">
                                {c > 0 ? c : '—'}
                              </td>
                            );
                          })}
                          <td className="p-2.5 text-center font-mono font-black text-amber-300">{rTotal}</td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            ) : selectedYear === 'Geral' && compareMode === 'grid' ? (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                {availableYears.map((yr, idx) => {
                  const colors = ['#22d3ee', '#d946ef', '#f59e0b', '#10b981', '#f43f5e', '#3b82f6'];
                  const color = colors[idx % colors.length];
                  const yrData = MONTH_NAMES.map((mName, mIdx) => ({
                    name: mName,
                    quantidade: monthlyComparisonData[mIdx]?.[yr] || 0,
                  }));
                  const yrSum = yrData.reduce((a, b) => a + b.quantidade, 0);
                  return (
                    <div key={yr} className="rounded-2xl bg-zinc-900/60 border border-zinc-800 p-3.5">
                      <div className="flex justify-between items-center mb-2">
                        <span className="text-xs font-black text-white font-mono">Ano {yr}</span>
                        <span className="text-[10px] font-mono font-bold text-cyan-300">{yrSum} filmes</span>
                      </div>
                      <div className="h-28 w-full">
                        <ResponsiveContainer width="100%" height="100%">
                          <AreaChart data={yrData} margin={{ top: 5, right: 5, left: -28, bottom: 0 }}>
                            <XAxis dataKey="name" stroke="#3f3f46" tickLine={false} tick={{ fill: '#71717a', fontSize: 9 }} />
                            <YAxis stroke="#3f3f46" tickLine={false} tick={{ fill: '#71717a', fontSize: 9 }} />
                            <Area type="monotone" dataKey="quantidade" stroke={color} strokeWidth={2} fill={color} fillOpacity={0.12} />
                          </AreaChart>
                        </ResponsiveContainer>
                      </div>
                    </div>
                  );
                })}
              </div>
            ) : (
              <div className="h-64 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  {selectedYear === 'Geral' ? (
                    <AreaChart data={monthlyComparisonData} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                      <XAxis dataKey="name" stroke="#52525b" tickLine={false} tick={{ fill: '#a1a1aa', fontSize: 11, fontWeight: 'bold' }} />
                      <YAxis stroke="#52525b" tickLine={false} tick={{ fill: '#71717a', fontSize: 10 }} />
                      <Tooltip
                        contentStyle={{ backgroundColor: '#09090b', borderColor: '#27272a', borderRadius: '12px', fontSize: '11px' }}
                      />
                      {availableYears.map((yr, idx) => {
                        const colors = ['#22d3ee', '#d946ef', '#f59e0b', '#10b981', '#f43f5e', '#3b82f6'];
                        const c = colors[idx % colors.length];
                        return (
                          <Area key={yr} type="monotone" dataKey={yr} name={`Ano ${yr}`} stroke={c} strokeWidth={2} fill={c} fillOpacity={0.05} />
                        );
                      })}
                    </AreaChart>
                  ) : (
                    <AreaChart data={monthlyData} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                      <XAxis dataKey="name" stroke="#52525b" tickLine={false} tick={{ fill: '#a1a1aa', fontSize: 11, fontWeight: 'bold' }} />
                      <YAxis stroke="#52525b" tickLine={false} tick={{ fill: '#71717a', fontSize: 10 }} />
                      <Tooltip
                        contentStyle={{ backgroundColor: '#09090b', borderColor: '#27272a', borderRadius: '12px', fontSize: '11px' }}
                      />
                      <Area type="monotone" dataKey="quantidade" name="Filmes" stroke="#d946ef" strokeWidth={2.5} fill="#d946ef" fillOpacity={0.18} />
                    </AreaChart>
                  )}
                </ResponsiveContainer>
              </div>
            )}
          </div>

          {/* Curva de Notas Pessoais + Gravações por Década */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
            <div className="rounded-3xl bg-zinc-950/90 border border-zinc-800/90 p-5 flex flex-col gap-4">
              <span className="text-xs font-black uppercase tracking-wider text-purple-300 flex items-center gap-2 border-b border-zinc-800/80 pb-3">
                <Star className="w-4 h-4" /> Curva de Distribuição das Suas Notas
              </span>
              <div className="h-60 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={ratingDistData} margin={{ top: 10, right: 10, left: -22, bottom: 0 }}>
                    <XAxis dataKey="name" stroke="#52525b" tickLine={false} tick={{ fill: '#e4e4e7', fontSize: 10, fontWeight: 'bold' }} />
                    <YAxis stroke="#52525b" tickLine={false} tick={{ fill: '#71717a', fontSize: 10 }} />
                    <Tooltip contentStyle={{ backgroundColor: '#09090b', borderColor: '#27272a', borderRadius: '12px', fontSize: '11px' }} />
                    <Bar dataKey="quantidade" name="Filmes" fill="#d946ef" shape={<CanisterBar />} barSize={26} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>

            <div className="rounded-3xl bg-zinc-950/90 border border-zinc-800/90 p-5 flex flex-col gap-4">
              <span className="text-xs font-black uppercase tracking-wider text-cyan-300 flex items-center gap-2 border-b border-zinc-800/80 pb-3">
                <Calendar className="w-4 h-4" /> Volume de Obras por Década de Lançamento
              </span>
              <div className="h-60 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={decadesChartData} margin={{ top: 10, right: 10, left: -22, bottom: 0 }}>
                    <XAxis dataKey="name" stroke="#52525b" tickLine={false} tick={{ fill: '#e4e4e7', fontSize: 10, fontWeight: 'bold' }} />
                    <YAxis stroke="#52525b" tickLine={false} tick={{ fill: '#71717a', fontSize: 10 }} />
                    <Tooltip contentStyle={{ backgroundColor: '#09090b', borderColor: '#27272a', borderRadius: '12px', fontSize: '11px' }} />
                    <Bar dataKey="quantidade" name="Filmes" fill="#22d3ee" shape={<CanisterBar />} barSize={26} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>
          </div>
        </section>
      )}

      {/* =====================================================================
          ALA 6: CABO-DE-GUERRA DE ÁUDIO, TOP PAÍSES & GUILDAS DE HOLLYWOOD
         ===================================================================== */}
      {(showSection('guilds') || showSection('atlas')) && (
        <section className="flex flex-col gap-6">
          {/* Grid de 2 Colunas Amplas: Facções de Áudio + Top 10 Países */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
            {/* Coluna 1: Facções de Áudio (Dublado, Legendado, Legenda YouTube & Original) */}
            <div className="rounded-3xl bg-zinc-950/90 border border-amber-500/30 p-5 sm:p-6 flex flex-col justify-between gap-4 shadow-xl">
              <div className="border-b border-zinc-800/80 pb-3">
                <span className="text-[10px] font-black uppercase tracking-widest text-amber-400">
                  🎙️ Preferência Auditiva
                </span>
                <h3 className="text-lg font-black text-white mt-0.5">
                  Duelo de Facções de Áudio: Dublado, Legendado, YouTube & Original
                </h3>
                <p className="text-xs text-zinc-400 mt-0.5">
                  Comparativo de volume e afinidade crítica entre todas as faixas de áudio e legenda.
                </p>
              </div>

              {/* Barra de Cabo de Guerra com as 4 Facções */}
              {(() => {
                const audioCards = [
                  {
                    key: 'dublado',
                    icon: '🎙️',
                    label: 'Dublado',
                    stats: audioFactions.dublado,
                    barCls: 'from-amber-500 to-yellow-400',
                    cardCls: 'bg-amber-500/10 border-amber-500/30',
                    titleCls: 'text-amber-300',
                    pctCls: 'text-amber-200',
                    avgCls: 'text-amber-300/90',
                  },
                  {
                    key: 'legendado',
                    icon: '💬',
                    label: 'Legendado',
                    stats: audioFactions.legendado,
                    barCls: 'from-cyan-400 to-sky-500',
                    cardCls: 'bg-cyan-500/10 border-cyan-500/30',
                    titleCls: 'text-cyan-300',
                    pctCls: 'text-cyan-200',
                    avgCls: 'text-cyan-300/90',
                  },
                  {
                    key: 'youtubeSub',
                    icon: '📺',
                    label: 'Legenda YouTube',
                    stats: audioFactions.youtubeSub || { count: 0, pct: 0, avg: '—' },
                    barCls: 'from-rose-500 to-red-400',
                    cardCls: 'bg-rose-500/10 border-rose-500/30',
                    titleCls: 'text-rose-300',
                    pctCls: 'text-rose-200',
                    avgCls: 'text-rose-300/90',
                  },
                  {
                    key: 'original',
                    icon: '🎞️',
                    label: 'Áudio Original',
                    stats: audioFactions.original || { count: 0, pct: 0, avg: '—' },
                    barCls: 'from-emerald-400 to-teal-500',
                    cardCls: 'bg-emerald-500/10 border-emerald-500/30',
                    titleCls: 'text-emerald-300',
                    pctCls: 'text-emerald-200',
                    avgCls: 'text-emerald-300/90',
                  },
                ];

                return (
                  <div className="flex flex-col gap-3">
                    <div className="w-full h-5 rounded-full bg-zinc-900 border border-zinc-800 overflow-hidden flex p-0.5 gap-0.5">
                      {audioCards.map((ac) =>
                        ac.stats.count > 0 ? (
                          <div
                            key={ac.key}
                            className={`h-full bg-gradient-to-r ${ac.barCls} rounded-full transition-all`}
                            style={{ width: `${Math.max(ac.stats.pct, 1.5)}%` }}
                            title={`${ac.label}: ${ac.stats.count} filmes (${ac.stats.pct}%)`}
                          />
                        ) : null
                      )}
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
                      {audioCards.map((ac) => (
                        <div
                          key={ac.key}
                          className={`rounded-2xl border p-3.5 flex flex-col gap-1 ${ac.cardCls}`}
                        >
                          <div className="flex items-center justify-between gap-2">
                            <span className={`font-black text-sm truncate ${ac.titleCls}`}>
                              {ac.icon} {ac.label}
                            </span>
                            <span className={`font-mono font-black shrink-0 ${ac.pctCls}`}>
                              {ac.stats.pct}%
                            </span>
                          </div>
                          <div className="text-2xl font-black font-mono text-white mt-0.5">
                            {ac.stats.count} <span className="text-xs font-normal text-zinc-400">filmes</span>
                          </div>
                          <div className={`text-[11px] font-mono font-bold ${ac.avgCls}`}>
                            Média pessoal: ⭐ {ac.stats.avg}
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                );
              })()}

              {audioFactions.outros.count > 0 && (
                <span className="text-[11px] text-zinc-500 font-mono text-center">
                  {audioFactions.outros.count} filme(s) sem classificação de áudio ou mudos ({audioFactions.outros.pct}%).
                </span>
              )}
            </div>

            {/* Coluna 2: Top 10 Países Mais Assistidos (Co-Produções vs País de Origem Real) */}
            <div className="rounded-3xl bg-zinc-950/90 border border-zinc-800/90 p-5 sm:p-6 flex flex-col justify-between gap-3 shadow-xl">
              <div className="border-b border-zinc-800/80 pb-3 flex flex-col gap-3">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <span
                      className={`text-[10px] font-black uppercase tracking-widest ${
                        countryViewMode === 'origin' ? 'text-emerald-300' : 'text-cyan-300'
                      }`}
                    >
                      🌍 Geografia Cinematográfica
                    </span>
                    <h3 className="text-lg font-black text-white mt-0.5">
                      Top 10 Países Mais Assistidos
                    </h3>
                  </div>
                  <span className="text-xs font-mono font-bold text-zinc-400 px-2.5 py-1 rounded-xl bg-zinc-900 border border-zinc-800 shrink-0">
                    {countryViewMode === 'origin'
                      ? `${Object.keys(originCountryCounts).length} produtores`
                      : `${Object.keys(countryCounts).length} territórios`}
                  </span>
                </div>

                {/* Seletor Co-Produções vs País de Origem (Desafio 195) */}
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="inline-flex items-center gap-1 bg-zinc-900/90 border border-zinc-800 p-1 rounded-xl">
                    <button
                      type="button"
                      onClick={() => setCountryViewMode('coproductions')}
                      className={`px-2.5 py-1.5 rounded-lg text-[11px] font-black transition-all cursor-pointer ${
                        countryViewMode === 'coproductions'
                          ? 'bg-cyan-400 text-slate-950 shadow-md'
                          : 'text-zinc-400 hover:text-white'
                      }`}
                    >
                      🤝 Co-Produções
                    </button>
                    <button
                      type="button"
                      onClick={() => setCountryViewMode('origin')}
                      className={`px-2.5 py-1.5 rounded-lg text-[11px] font-black transition-all cursor-pointer ${
                        countryViewMode === 'origin'
                          ? 'bg-emerald-400 text-slate-950 shadow-md'
                          : 'text-zinc-400 hover:text-white'
                      }`}
                    >
                      🎯 País de Origem
                    </button>
                  </div>

                  <span className="text-[10px] font-semibold text-zinc-400">
                    {countryViewMode === 'origin'
                      ? pendingOriginCount > 0
                        ? `1 país único por filme (Desafio 195) • ${pendingOriginCount} pendente(s)`
                        : '1 país de origem real por filme (Desafio 195)'
                      : 'Inclui todas as co-produções creditadas'}
                  </span>
                </div>
              </div>

              <div className="flex flex-col gap-2 max-h-72 overflow-y-auto pr-1">
                {(() => {
                  const activeCountries = countryViewMode === 'origin' ? originCountriesList : topCountriesList;
                  const maxCountryCount = activeCountries[0]?.count || 1;
                  const countTextCls = countryViewMode === 'origin' ? 'text-emerald-300' : 'text-cyan-300';
                  const barBgCls = countryViewMode === 'origin' ? 'bg-emerald-400/80' : 'bg-cyan-400/80';

                  if (activeCountries.length === 0) {
                    return (
                      <div className="text-xs text-zinc-500 italic py-8 text-center">
                        Nenhum país registrado neste recorte.
                      </div>
                    );
                  }

                  return activeCountries.map((c, idx) => {
                    const pct = Math.round((c.count / maxCountryCount) * 100);
                    return (
                      <div
                        key={`${countryViewMode}_${c.name}`}
                        className="rounded-xl bg-zinc-900/70 border border-zinc-800/80 px-3.5 py-2 flex flex-col gap-1"
                      >
                        <div className="flex items-center justify-between text-xs">
                          <div className="flex items-center gap-2.5 min-w-0">
                            <span className="font-mono text-zinc-500 font-bold w-5">#{idx + 1}</span>
                            {c.iso ? (
                              <img
                                src={`https://flagcdn.com/w40/${c.iso}.png`}
                                alt={c.name}
                                className="w-5 h-3.5 object-cover rounded border border-zinc-700 shrink-0"
                              />
                            ) : (
                              <span>🏳️</span>
                            )}
                            <span className="font-bold text-zinc-100 truncate">{c.name}</span>
                          </div>
                          <span className={`font-mono font-black shrink-0 ${countTextCls}`}>
                            {c.count}x
                          </span>
                        </div>
                        <div className="w-full h-1 rounded-full bg-zinc-950 overflow-hidden">
                          <div className={`h-full ${barBgCls} rounded-full`} style={{ width: `${pct}%` }} />
                        </div>
                      </div>
                    );
                  });
                })()}
              </div>
            </div>
          </div>

          {/* SALÃO DAS 6 GUILDAS DE HOLLYWOOD INTERATIVAS */}
          <InteractiveGuildsSection interactiveGuilds={interactiveGuilds} />
        </section>
      )}

      {/* =====================================================================
          ALA FINAL: MEMORY CARD — CHECKPOINTS / LINHA DO TEMPO (#1, #50, #100... + ÚLTIMO)
         ===================================================================== */}
      {showSection('checkpoints') && (
        <section className="rounded-3xl border border-cyan-500/35 bg-gradient-to-br from-zinc-950 via-cyan-950/10 to-zinc-950 p-5 sm:p-7 shadow-2xl flex flex-col gap-6">
          <div
            className={`flex flex-col lg:flex-row lg:items-center justify-between gap-4 ${
              showCheckpointsTimeline ? 'border-b border-zinc-800/80 pb-4' : ''
            }`}
          >
            <button
              type="button"
              onClick={() => setShowCheckpointsTimeline((prev) => !prev)}
              className="text-left flex-1 cursor-pointer group"
            >
              <span className="text-[10px] font-black uppercase tracking-widest text-cyan-300 flex items-center gap-1.5">
                <Save className="w-3.5 h-3.5" /> Memory Card Oficial da Sua Campanha ({checkpoints.totalCount} Saves)
              </span>
              <h2 className="text-xl sm:text-2xl font-black text-white mt-0.5 group-hover:text-cyan-200 transition-colors">
                Linha do Tempo de Checkpoints: 1º Filme, #50, #100, #150... até o Último!
              </h2>
              <p className="text-xs text-zinc-400 mt-0.5">
                Veja exatamente quais obras marcaram o início e cada marco histórico de 50 em 50 filmes da sua coleção.
              </p>
            </button>

            <div className="flex flex-wrap items-center gap-2.5 self-start lg:self-center shrink-0">
              {/* Seletor Ordem de Cadastro vs Ordem Assistida */}
              {showCheckpointsTimeline && (
                <div className="flex items-center gap-1 bg-zinc-950 border border-zinc-800 p-1 rounded-2xl">
                  <button
                    type="button"
                    onClick={() => setCheckpointMode('registration')}
                    className={`px-3.5 py-2 rounded-xl text-xs font-black transition-all cursor-pointer ${
                      checkpointMode === 'registration'
                        ? 'bg-cyan-400 text-slate-950 shadow-md'
                        : 'text-zinc-400 hover:text-white'
                    }`}
                  >
                    💾 Ordem de Cadastro
                  </button>
                  <button
                    type="button"
                    onClick={() => setCheckpointMode('watched')}
                    className={`px-3.5 py-2 rounded-xl text-xs font-black transition-all cursor-pointer ${
                      checkpointMode === 'watched'
                        ? 'bg-amber-400 text-slate-950 shadow-md'
                        : 'text-zinc-400 hover:text-white'
                    }`}
                  >
                    📅 Ordem Assistida
                  </button>
                </div>
              )}

              <button
                type="button"
                onClick={() => setShowCheckpointsTimeline((prev) => !prev)}
                className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-cyan-500/15 hover:bg-cyan-500/25 border border-cyan-400/40 text-cyan-200 text-xs font-black uppercase tracking-wider cursor-pointer transition-all"
              >
                <span>
                  {showCheckpointsTimeline
                    ? 'Recolher'
                    : `Expandir (${checkpoints.slots.length})`}
                </span>
                {showCheckpointsTimeline ? (
                  <ChevronUp className="w-4 h-4" />
                ) : (
                  <ChevronDown className="w-4 h-4" />
                )}
              </button>
            </div>
          </div>

          {/* Grid dos Save Slots (#1, #25, #50, #100, #150... + Último + Próximo Bloqueado) */}
          {showCheckpointsTimeline && (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {checkpoints.slots.map((slot) => {
              const accentCls = SLOT_ACCENTS[slot.accent] || SLOT_ACCENTS.cyan;
              return (
                <div
                  key={slot.number}
                  className={`rounded-2xl border p-4 flex flex-col justify-between gap-3 transition-all hover:-translate-y-1 ${accentCls}`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[10px] font-mono font-black uppercase px-2 py-0.5 rounded-md bg-black/50 border border-white/15">
                      {slot.badgeLabel}
                    </span>
                    <span className="text-xs font-mono font-bold opacity-80">
                      #{slot.number}
                    </span>
                  </div>

                  <div className="flex items-center gap-3">
                    <PosterThumb
                      url={slot.movie?.poster_url}
                      title={slot.movie?.title}
                      className="w-14 h-20 rounded-xl shadow-md"
                    />
                    <div className="min-w-0 flex-1">
                      <div className="text-[10px] font-black uppercase tracking-wider opacity-75">
                        {slot.slotTitle}
                      </div>
                      <h3 className="text-sm font-black text-white line-clamp-2 leading-snug mt-0.5">
                        {slot.movie?.title}
                      </h3>
                      <div className="text-[11px] font-mono text-zinc-300 mt-1 flex items-center gap-2">
                        <span>({slot.movie?.release_year || '—'})</span>
                        {Number(slot.movie?.user_rating) > 0 && (
                          <span className="text-amber-300 font-black">
                            ⭐ {Number(slot.movie.user_rating).toFixed(3)}
                          </span>
                        )}
                      </div>
                    </div>
                  </div>

                  <div className="pt-2 border-t border-white/10 flex items-center justify-between text-[10px] font-mono text-zinc-300">
                    <span>Visto: {slot.seenLabel}</span>
                    {slot.formattedSavedDate && <span>Save: {slot.formattedSavedDate}</span>}
                  </div>
                </div>
              );
            })}

            {/* Card do Próximo Marco de 50 Bloqueado */}
            {checkpoints.nextCheckpoint && (
              <div className="rounded-2xl border border-dashed border-zinc-700 bg-zinc-900/40 p-4 flex flex-col justify-between gap-3">
                <div className="flex items-center justify-between">
                  <span className="text-[10px] font-mono font-black uppercase px-2 py-0.5 rounded-md bg-zinc-800 text-zinc-400">
                    🔒 SAVE #{checkpoints.nextCheckpoint.targetNumber} • FUTURO
                  </span>
                  <Lock className="w-4 h-4 text-zinc-500" />
                </div>

                <div className="my-2">
                  <div className="text-sm font-black text-zinc-200">
                    Próximo Grande Marco #{checkpoints.nextCheckpoint.targetNumber}
                  </div>
                  <p className="text-xs text-zinc-400 mt-1">
                    Faltam <strong className="text-cyan-300">{checkpoints.nextCheckpoint.remaining} filmes</strong> para desbloquear este slot no Memory Card!
                  </p>
                </div>

                <div className="flex flex-col gap-1">
                  <div className="flex justify-between text-[10px] font-mono text-zinc-400">
                    <span>Progresso do Bloco</span>
                    <span>{checkpoints.nextCheckpoint.progressPct}%</span>
                  </div>
                  <div className="w-full h-2 rounded-full bg-zinc-950 overflow-hidden">
                    <div
                      className="h-full bg-gradient-to-r from-cyan-500 to-amber-400 rounded-full"
                      style={{ width: `${checkpoints.nextCheckpoint.progressPct}%` }}
                    />
                  </div>
                </div>
              </div>
            )}
          </div>
          )}
        </section>
      )}

      <style>{`
        @keyframes analyticsCardFlipOut {
          0% {
            transform: perspective(900px) rotateY(0deg) scale(1);
          }
          100% {
            transform: perspective(900px) rotateY(90deg) scale(1.03);
          }
        }
        @keyframes analyticsCardFlipIn {
          0% {
            transform: perspective(900px) rotateY(-90deg) scale(1.03);
          }
          100% {
            transform: perspective(900px) rotateY(0deg) scale(1);
          }
        }
      `}</style>
    </div>
  );
}
