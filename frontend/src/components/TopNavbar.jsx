import React, { useState, useMemo, useRef, useEffect } from 'react';
import axios from 'axios';
import {
  Search,
  X,
  ChevronDown,
  Globe,
  Plus,
  Target,
  Shield,
  Tv,
  Trophy,
  Headphones,
  Video,
  Building,
  Package,
  PenTool,
  Sparkles,
  Check,
  SlidersHorizontal,
  FileSpreadsheet,
  Lock
} from 'lucide-react';
import { API_BASE_URL } from '../utils/apiConfig';
import { calculateClientXpStatus } from '../utils/xpSystem';
import { computeRpgAndGuilds } from '../utils/analyticsEngine';
import { getXpBarSkinMeta } from '../data/xpBarSkins';
import LevelDetailsModal from './LevelDetailsModal';
import CountryFlag from './CountryFlag';

// Botão "Importar Planilha" ocultado da interface (função preservada no código para ajuste futuro)
const SHOW_SPREADSHEET_IMPORT_BTN = false;

export default function TopNavbar({
  searchQuery,
  setSearchQuery,

  // Tags Customizadas
  selectedTags = [],
  toggleTag,
  allTags = [],

  // Gêneros Oficiais
  selectedGenres = [],
  toggleGenre,
  allGenres = [],

  // País de Origem
  selectedCountries = [],
  toggleCountry,
  allCountries = [],

  // Diretores Frequentes
  selectedDirectors = [],
  toggleDirector = () => {},
  frequentDirectors = [],

  // Roteiristas Frequentes
  selectedWriters = [],
  toggleWriter = () => {},
  frequentWriters = [],

  // Estúdios Frequentes
  selectedStudios = [],
  toggleStudio = () => {},
  frequentStudios = [],

  // Distribuidoras Frequentes
  selectedDistributors = [],
  toggleDistributor = () => {},
  frequentDistributors = [],

  // Plataformas
  selectedPlatforms = [],
  togglePlatform = () => {},
  allPlatforms = [],

  // Oscar
  oscarFilter = null,
  setOscarFilter = () => {},

  // Tipo de Áudio
  selectedAudios = [],
  toggleAudio,
  allAudios = [],

  clearCategory = () => {},
  clearFilters,
  onAddMovie,
  onOpenImport,
  activeTab = 'catalog',
  setActiveTab = () => {},
  movies = [],
  xpStatus = null,
  tagCounts = {},
  genreCounts = {},
  countryCounts = {},
  directorCounts = {},
  writerCounts = {},
  studioCounts = {},
  distributorCounts = {},
  platformCounts = {},
  audioCounts = {},
  walkOfFamePackCount = 0,
  chimeraReadyCount = 0,
  guildReadyCount = 0,
  onLockApp = null
}) {
  const [openDropdown, setOpenDropdown] = useState(null);
  const [dropdownSearch, setDropdownSearch] = useState('');
  const [mobileFiltersOpen, setMobileFiltersOpen] = useState(false);
  const [isLevelModalOpen, setIsLevelModalOpen] = useState(false);
  const [liveXpStatus, setLiveXpStatus] = useState(xpStatus);
  const [equippedXpBarSkin, setEquippedXpBarSkin] = useState('classic');
  const [bazaarProfile, setBazaarProfile] = useState(null);
  const [filterSortModes, setFilterSortModes] = useState(() => {
    const defaults = {
      tags: 'alpha',
      genres: 'alpha',
      countries: 'alpha',
      directors: 'alpha',
      writers: 'alpha',
      studios: 'alpha',
      distributors: 'alpha',
      platforms: 'alpha',
      audios: 'alpha',
    };
    try {
      const saved = localStorage.getItem('cine_catalog_filter_sort_modes');
      if (saved) return { ...defaults, ...JSON.parse(saved) };
    } catch {
      // ignore storage errors
    }
    return defaults;
  });
  const navRef = useRef(null);

  const setCategorySortMode = (catKey, mode) => {
    setFilterSortModes((prev) => {
      const next = { ...prev, [catKey]: mode };
      try {
        localStorage.setItem('cine_catalog_filter_sort_modes', JSON.stringify(next));
      } catch {
        // ignore storage errors
      }
      return next;
    });
  };

  useEffect(() => {
    if (xpStatus) {
      setLiveXpStatus(xpStatus);
    }
  }, [xpStatus]);

  useEffect(() => {
    const handleXpSync = (e) => {
      if (e?.detail) {
        setLiveXpStatus(e.detail);
        if (e.detail.goldEconomy && e.detail.goldEconomy.coinsBalance !== undefined) {
          setBazaarProfile((prev) =>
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
    window.addEventListener('cine-xp-status-sync', handleXpSync);
    return () => window.removeEventListener('cine-xp-status-sync', handleXpSync);
  }, []);

  useEffect(() => {
    let mounted = true;
    axios
      .get(`${API_BASE_URL}/guild-bazaar/status`)
      .then((res) => {
        if (mounted && res.data?.success && res.data?.data) {
          setBazaarProfile(res.data.data);
          if (res.data.data.equippedXpBarSkin) {
            setEquippedXpBarSkin(res.data.data.equippedXpBarSkin);
          }
        }
      })
      .catch(() => {});

    const onProfileSync = (ev) => {
      if (ev?.detail) {
        setBazaarProfile(ev.detail);
        if (ev.detail.equippedXpBarSkin) {
          setEquippedXpBarSkin(ev.detail.equippedXpBarSkin);
        }
      }
    };
    window.addEventListener('cine-harlequin-profile-sync', onProfileSync);
    return () => {
      mounted = false;
      window.removeEventListener('cine-harlequin-profile-sync', onProfileSync);
    };
  }, []);

  const xpBarSkinMeta = getXpBarSkinMeta(equippedXpBarSkin);

  // Fecha dropdown ao clicar fora ou apertar ESC
  useEffect(() => {
    const handleClickOutside = (e) => {
      if (navRef.current && !navRef.current.contains(e.target)) {
        setOpenDropdown(null);
        setDropdownSearch('');
      }
    };
    const handleKeyDown = (e) => {
      if (e.key === 'Escape') {
        setOpenDropdown(null);
        setDropdownSearch('');
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, []);

  const handleToggleDropdown = (key) => {
    setOpenDropdown((prev) => (prev === key ? null : key));
    setDropdownSearch('');
  };

  // Lógica de RPG / Ficha de Personagem baseada no catálogo
  const rpgStats = useMemo(() => {
    const totalMovies = movies.length;
    let totalMinutes = 0;
    let ratingSum = 0;
    let ratingCount = 0;

    const genreCounts = {};
    const directorCounts = {};
    const writerCounts = {};

    movies.forEach((m) => {
      if (m.runtime) totalMinutes += Number(m.runtime);
      const r = Number(m.user_rating);
      if (r > 0) {
        ratingSum += r;
        ratingCount++;
      }

      const genresList = m.genres || [];
      genresList.forEach((g) => {
        if (g && g.trim()) {
          const name = g.trim();
          genreCounts[name] = (genreCounts[name] || 0) + 1;
        }
      });

      const directorsList = Array.isArray(m.directors) && m.directors.length > 0
        ? m.directors
        : m.director
          ? [m.director]
          : [];
      directorsList.forEach((d) => {
        if (d && d.trim()) {
          const name = d.trim();
          directorCounts[name] = (directorCounts[name] || 0) + 1;
        }
      });

      const writersList = Array.isArray(m.writers)
        ? m.writers
        : typeof m.writers === 'string'
          ? m.writers.split(',').map((x) => x.trim())
          : [];
      writersList.forEach((w) => {
        if (w && w.trim()) {
          const name = w.trim();
          writerCounts[name] = (writerCounts[name] || 0) + 1;
        }
      });
    });

    const totalHours = Math.round(totalMinutes / 60);
    const avgRating = ratingCount > 0 ? ratingSum / ratingCount : 0;

    let topGenre = '';
    let maxGenre = 0;
    Object.keys(genreCounts).forEach((g) => {
      if (genreCounts[g] > maxGenre) {
        maxGenre = genreCounts[g];
        topGenre = g;
      }
    });

    let topDirector = '';
    let maxDirector = 0;
    Object.keys(directorCounts).forEach((d) => {
      if (directorCounts[d] > maxDirector) {
        maxDirector = directorCounts[d];
        topDirector = d;
      }
    });

    let topWriter = '';
    let maxWriter = 0;
    Object.keys(writerCounts).forEach((w) => {
      if (writerCounts[w] > maxWriter) {
        maxWriter = writerCounts[w];
        topWriter = w;
      }
    });

    const fallbackXp = calculateClientXpStatus(movies);
    const activeXp = liveXpStatus || fallbackXp;
    const rpgSummary = computeRpgAndGuilds(movies, movies, activeXp);

    return {
      totalMovies,
      totalHours,
      avgRating,
      topGenre: topGenre ? `${topGenre} (${maxGenre}x)` : 'N/A',
      topDirector: topDirector ? `${topDirector} (${maxDirector}x)` : 'N/A',
      topWriter: topWriter ? `${topWriter} (${maxWriter}x)` : 'N/A',
      xp: activeXp.totalXp,
      level: activeXp.level,
      nextLevelXp: activeXp.nextLevelThresholdXp,
      xpPercentage: activeXp.progressPercentage,
      className: activeXp.levelTitle,
      xpStatus: activeXp,
      rpgCharacterClass: rpgSummary?.characterClass || null,
      rpgTotalStatPoints: rpgSummary?.totalStatPoints || 0,
    };
  }, [movies, liveXpStatus]);

  const sortedCountries = useMemo(() => {
    return [...allCountries].sort((a, b) => {
      if (a === 'Desconhecido') return 1;
      if (b === 'Desconhecido') return -1;
      return a.localeCompare(b, 'pt');
    });
  }, [allCountries]);

  // Configuração das categorias de dropdown
  const filterCategories = [
    {
      key: 'tags',
      label: 'Minhas Tags',
      shortLabel: 'Tags',
      icon: Target,
      options: allTags,
      selected: selectedTags,
      onToggle: toggleTag,
      hint: 'Combina as selecionadas',
      align: 'left',
      supportsSortToggle: true,
      countsMap: tagCounts
    },
    {
      key: 'genres',
      label: 'Gêneros Oficiais',
      shortLabel: 'Gêneros',
      icon: Shield,
      options: allGenres,
      selected: selectedGenres,
      onToggle: toggleGenre,
      hint: 'Combina os selecionados',
      align: 'left',
      supportsSortToggle: true,
      countsMap: genreCounts
    },
    {
      key: 'countries',
      label: 'País de Origem',
      shortLabel: 'Países',
      icon: Globe,
      options: sortedCountries,
      selected: selectedCountries,
      onToggle: toggleCountry,
      hint: 'Combina os selecionados',
      isCountry: true,
      align: 'left',
      supportsSortToggle: true,
      countsMap: countryCounts
    },
    {
      key: 'directors',
      label: 'Diretores Frequentes',
      shortLabel: 'Diretores',
      icon: Video,
      options: frequentDirectors,
      selected: selectedDirectors,
      onToggle: toggleDirector,
      hint: '2+ filmes no catálogo',
      align: 'left',
      supportsSortToggle: true,
      countsMap: directorCounts
    },
    {
      key: 'writers',
      label: 'Roteiristas Frequentes',
      shortLabel: 'Roteiristas',
      icon: PenTool,
      options: frequentWriters,
      selected: selectedWriters,
      onToggle: toggleWriter,
      hint: '2+ filmes no catálogo',
      align: 'left',
      supportsSortToggle: true,
      countsMap: writerCounts
    },
    {
      key: 'studios',
      label: 'Estúdios Frequentes',
      shortLabel: 'Estúdios',
      icon: Building,
      options: frequentStudios,
      selected: selectedStudios,
      onToggle: toggleStudio,
      hint: '3+ filmes no catálogo',
      align: 'right',
      supportsSortToggle: true,
      countsMap: studioCounts
    },
    {
      key: 'distributors',
      label: 'Distribuidoras Frequentes',
      shortLabel: 'Distribuidoras',
      icon: Package,
      options: frequentDistributors,
      selected: selectedDistributors,
      onToggle: toggleDistributor,
      hint: '3+ filmes no catálogo',
      align: 'right',
      supportsSortToggle: true,
      countsMap: distributorCounts
    },
    {
      key: 'platforms',
      label: 'Visto Em (Plataforma)',
      shortLabel: 'Plataforma',
      icon: Tv,
      options: allPlatforms,
      selected: selectedPlatforms,
      onToggle: togglePlatform,
      hint: 'Qualquer selecionada',
      align: 'right',
      supportsSortToggle: true,
      countsMap: platformCounts
    },
    {
      key: 'audios',
      label: 'Tipo de Áudio',
      shortLabel: 'Áudio',
      icon: Headphones,
      options: allAudios,
      selected: selectedAudios,
      onToggle: toggleAudio,
      hint: 'Qualquer selecionado',
      align: 'right',
      supportsSortToggle: true,
      countsMap: audioCounts
    }
  ];

  // Lista unificada de chips ativos para fácil remoção em 1 clique
  const activeChips = useMemo(() => {
    const chips = [];
    selectedTags.forEach((v) => chips.push({ key: `tag-${v}`, label: `Tag: ${v}`, onRemove: () => toggleTag(v) }));
    selectedGenres.forEach((v) => chips.push({ key: `genre-${v}`, label: `Gênero: ${v}`, onRemove: () => toggleGenre(v) }));
    selectedCountries.forEach((v) => chips.push({ key: `country-${v}`, label: `País: ${v}`, onRemove: () => toggleCountry(v) }));
    selectedDirectors.forEach((v) => chips.push({ key: `dir-${v}`, label: `Diretor: ${v}`, onRemove: () => toggleDirector(v) }));
    selectedWriters.forEach((v) => chips.push({ key: `wri-${v}`, label: `Roteiro: ${v}`, onRemove: () => toggleWriter(v) }));
    selectedStudios.forEach((v) => chips.push({ key: `stu-${v}`, label: `Estúdio: ${v}`, onRemove: () => toggleStudio(v) }));
    selectedDistributors.forEach((v) => chips.push({ key: `dist-${v}`, label: `Distrib.: ${v}`, onRemove: () => toggleDistributor(v) }));
    selectedPlatforms.forEach((v) => chips.push({ key: `plat-${v}`, label: `Visto em: ${v}`, onRemove: () => togglePlatform(v) }));
    selectedAudios.forEach((v) => chips.push({ key: `aud-${v}`, label: `Áudio: ${v}`, onRemove: () => toggleAudio(v) }));
    if (oscarFilter === 'wins') {
      chips.push({ key: 'oscar-wins', label: '🏆 Ganhadores do Oscar', onRemove: () => setOscarFilter(null) });
    } else if (oscarFilter === 'nominations') {
      chips.push({ key: 'oscar-noms', label: '🎬 Indicados ao Oscar', onRemove: () => setOscarFilter(null) });
    }
    return chips;
  }, [
    selectedTags,
    selectedGenres,
    selectedCountries,
    selectedDirectors,
    selectedWriters,
    selectedStudios,
    selectedDistributors,
    selectedPlatforms,
    selectedAudios,
    oscarFilter,
    toggleTag,
    toggleGenre,
    toggleCountry,
    toggleDirector,
    toggleWriter,
    toggleStudio,
    toggleDistributor,
    togglePlatform,
    toggleAudio,
    setOscarFilter
  ]);

  const totalActiveFilterCount = activeChips.length + (searchQuery.trim() ? 1 : 0);

  return (
    <header
      ref={navRef}
      className="sticky top-0 z-40 w-full bg-zinc-950/92 backdrop-blur-xl border-b border-zinc-800/80 shadow-[0_8px_30px_rgba(0,0,0,0.6)]"
    >
      {/* LINHA 1: Esquerda (Marca + Modo) | Centro (Busca) | Direita (XP + Ações) */}
      <div className="px-3 sm:px-6 lg:px-10 pt-2.5 pb-2 flex flex-wrap md:flex-nowrap items-center justify-between gap-2.5 sm:gap-3">
        
        {/* Esquerda: Marca */}
        <div className="flex items-center gap-2.5 sm:gap-3.5 shrink-0">
          <button
            type="button"
            onClick={() => {
              setActiveTab('catalog');
              window.scrollTo({ top: 0, behavior: 'smooth' });
            }}
            className="flex items-center gap-2 sm:gap-2.5 cursor-pointer group shrink-0"
          >
            <div className="bg-amber-500 text-slate-950 text-[10px] font-black px-2 py-1 rounded tracking-widest uppercase shadow-md shadow-amber-500/10 group-hover:bg-amber-400 transition-colors">
              CRÍTICO
            </div>
            <h1 className="text-sm sm:text-lg font-black tracking-wide bg-gradient-to-r from-zinc-100 to-zinc-400 bg-clip-text text-transparent">
              CINE CATALOG
            </h1>
          </button>
        </div>

        {/* Centro: Barra de Pesquisa Rápida */}
        <div className="flex-1 min-w-[200px] max-w-md mx-auto md:mx-3 order-3 md:order-2 w-full md:w-auto">
          <div className="relative">
            <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-amber-500/80 pointer-events-none" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => {
                setSearchQuery(e.target.value);
                if (
                  activeTab !== 'catalog' &&
                  activeTab !== 'time_machine' &&
                  activeTab !== 'universes' &&
                  e.target.value.trim()
                ) {
                  setActiveTab('catalog');
                }
              }}
              placeholder="Buscar título, diretor, roteirista ou tag..."
              className="w-full bg-zinc-900/75 border border-zinc-800 focus:border-amber-500/60 rounded-xl py-2 pl-10 pr-8 text-xs text-zinc-200 placeholder-zinc-500 focus:outline-none focus:ring-1 focus:ring-amber-500/25 transition-all duration-300"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => setSearchQuery('')}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 text-zinc-500 hover:text-zinc-200 p-0.5 rounded transition-colors cursor-pointer"
                title="Limpar busca"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            )}
          </div>
        </div>

        {/* Direita: Ficha RPG + Botão Mobile Filtros + Planilha + Adicionar + Lock */}
        <div className="flex items-center gap-2 sm:gap-2.5 order-2 md:order-3 shrink-0">
          
          {/* Mini HUD RPG (Abre o Modal Detalhado de Nível, Troféus e XP) */}
          <div className="relative">
            <button
              type="button"
              onClick={() => {
                setOpenDropdown(null);
                setIsLevelModalOpen(true);
              }}
              className={`flex items-center gap-2.5 px-3 py-1.5 rounded-xl border transition-all duration-300 cursor-pointer ${
                isLevelModalOpen
                  ? 'bg-amber-500/15 border-amber-500/60 text-amber-300 shadow-[0_0_15px_rgba(245,158,11,0.2)]'
                  : 'bg-zinc-900/70 border-zinc-800/80 hover:border-amber-500/40 text-zinc-200'
              }`}
              title={`LVL ${rpgStats.level} • ${rpgStats.className}${
                rpgStats.rpgCharacterClass?.className
                  ? ` | Classe RPG: ${rpgStats.rpgCharacterClass.classIcon || ''} ${rpgStats.rpgCharacterClass.className} (${rpgStats.rpgCharacterClass.unlockedClassesCount}/${rpgStats.rpgCharacterClass.totalClassesCount})`
                  : ''
              } (${rpgStats.xp.toLocaleString('pt-BR')} XP) — Clique para abrir detalhes completos`}
            >
              <Sparkles className="w-3.5 h-3.5 text-amber-400 shrink-0" />
              <div className="flex flex-col items-start leading-none gap-1">
                <div className="flex items-center gap-1.5 text-[10px] font-black uppercase tracking-wider">
                  <span className="text-amber-400 shrink-0">LVL {rpgStats.level}</span>
                  <span className="text-zinc-600 hidden sm:inline">•</span>
                  <span className="text-zinc-200 max-w-[125px] lg:max-w-[165px] xl:max-w-[205px] truncate hidden sm:inline">
                    {rpgStats.className}
                  </span>
                  <span className="ml-0.5 inline-flex items-center gap-0.5 px-1.5 py-0.2 rounded-md bg-amber-500/15 border border-amber-400/40 text-[9.5px] font-mono font-black text-amber-300 shrink-0">
                    <span>🪙</span>
                    <span>
                      {(
                        bazaarProfile?.coinsBalance ??
                        rpgStats.xpStatus?.goldEconomy?.coinsBalance ??
                        rpgStats.xpStatus?.sources?.movies?.totalGold ??
                        0
                      ).toLocaleString('pt-BR')}
                    </span>
                  </span>
                </div>
                <div className={`w-full h-1.5 rounded-full overflow-hidden border ${xpBarSkinMeta.trackClass}`}>
                  <div
                    className={`${xpBarSkinMeta.barClass} h-full rounded-full transition-all duration-700`}
                    style={{
                      width: `${Math.max(rpgStats.xpPercentage > 0 ? 4 : 0, rpgStats.xpPercentage)}%`,
                      boxShadow: xpBarSkinMeta.glowStyle,
                    }}
                  />
                </div>
              </div>
            </button>
          </div>

          {/* Botão Mobile para expandir/recolher barra de filtros */}
          {activeTab === 'catalog' && (
            <button
              type="button"
              onClick={() => setMobileFiltersOpen((prev) => !prev)}
              className={`lg:hidden flex items-center gap-1.5 px-3 py-2 rounded-xl border text-xs font-black uppercase tracking-wider transition-all cursor-pointer ${
                mobileFiltersOpen || activeChips.length > 0
                  ? 'bg-amber-500/15 border-amber-500/40 text-amber-400'
                  : 'bg-zinc-900 border-zinc-800 text-zinc-300'
              }`}
            >
              <SlidersHorizontal className="w-3.5 h-3.5" />
              <span>Filtros</span>
              {activeChips.length > 0 && (
                <span className="bg-amber-500 text-slate-950 text-[9px] font-black px-1.5 py-0.2 rounded-full">
                  {activeChips.length}
                </span>
              )}
            </button>
          )}

          {/* Botão: Importar Planilha (.csv / .xlsx) — oculto temporariamente da UI */}
          {SHOW_SPREADSHEET_IMPORT_BTN && onOpenImport && (
            <button
              type="button"
              onClick={onOpenImport}
              title="Importar filmes novos de uma planilha (.xlsx ou .csv)"
              className="flex items-center gap-1.5 bg-zinc-900 hover:bg-zinc-800 border border-emerald-500/40 hover:border-emerald-400/70 text-emerald-400 text-xs font-black uppercase tracking-wider px-3 py-2 rounded-xl transition-all duration-300 shadow-lg shadow-emerald-500/5 hover:scale-[1.02] cursor-pointer shrink-0"
            >
              <FileSpreadsheet className="w-4 h-4" />
              <span className="hidden xl:inline">Importar Planilha</span>
              <span className="xl:hidden">Planilha</span>
            </button>
          )}

          {/* Botão Principal: Adicionar Filme */}
          <button
            type="button"
            onClick={onAddMovie}
            className="flex items-center gap-1.5 bg-amber-500 hover:bg-amber-400 text-slate-950 text-xs font-black uppercase tracking-wider px-3.5 py-2 rounded-xl transition-all duration-300 shadow-lg shadow-amber-500/15 hover:scale-[1.02] cursor-pointer shrink-0"
          >
            <Plus className="w-4 h-4 stroke-[2.5]" />
            <span className="hidden sm:inline">Adicionar Filme</span>
            <span className="sm:hidden">Novo</span>
          </button>

          {onLockApp && (
            <button
              type="button"
              onClick={onLockApp}
              title="Bloquear acesso ao catálogo (PIN)"
              aria-label="Bloquear acesso ao catálogo"
              className="p-2 rounded-xl bg-zinc-900/90 hover:bg-zinc-800 border border-zinc-800 hover:border-amber-500/40 text-zinc-400 hover:text-amber-300 transition-colors cursor-pointer shrink-0"
            >
              <Lock className="w-4 h-4" />
            </button>
          )}
        </div>
      </div>

      {/* LINHA 2: Barra de Navegação das Abas (Limpa, Alinhada e Centralizada) */}
      <div className="px-3 sm:px-6 lg:px-10 pb-2.5 flex items-center justify-center border-t border-zinc-900/90 pt-1.5">
        <div className="w-full max-w-fit overflow-x-auto scrollbar-hide flex items-center flex-nowrap gap-1 bg-zinc-900/75 p-1 rounded-xl border border-zinc-800/75">
          <button
            type="button"
            onClick={() => {
              setActiveTab('catalog');
              setOpenDropdown(null);
            }}
            className={`px-3 py-1.5 text-[10px] uppercase font-black tracking-widest rounded-lg transition-all duration-300 cursor-pointer whitespace-nowrap shrink-0 ${
              activeTab === 'catalog'
                ? 'bg-amber-500 text-slate-950 shadow-md shadow-amber-500/10'
                : 'text-zinc-400 hover:text-zinc-200'
            }`}
          >
            🎥 Catálogo
          </button>
          <button
            type="button"
            onClick={() => {
              setActiveTab('analytics');
              setOpenDropdown(null);
            }}
            className={`px-3 py-1.5 text-[10px] uppercase font-black tracking-widest rounded-lg transition-all duration-300 cursor-pointer whitespace-nowrap shrink-0 ${
              activeTab === 'analytics'
                ? 'bg-amber-500 text-slate-950 shadow-md shadow-amber-500/10'
                : 'text-zinc-400 hover:text-zinc-200'
            }`}
          >
            📊 Estatísticas
          </button>
          <button
            type="button"
            onClick={() => {
              setActiveTab('studio_boulevard');
              setOpenDropdown(null);
            }}
            title="Boulevard dos Estúdios: fachadas de cinema das suas produtoras favoritas"
            className={`px-3 py-1.5 text-[10px] uppercase font-black tracking-widest rounded-lg transition-all duration-300 cursor-pointer whitespace-nowrap shrink-0 ${
              activeTab === 'studio_boulevard'
                ? 'bg-red-500 text-white shadow-md shadow-red-500/25'
                : 'text-red-300/90 hover:text-red-200 hover:bg-red-500/10'
            }`}
          >
            🎭 Boulevard dos Estúdios
          </button>
          {(() => {
            const pendingCoprodCount = Number(
              liveXpStatus?.sources?.countries?.pendingCoproductionsCount || 0
            );
            return (
              <button
                type="button"
                onClick={() => {
                  setActiveTab('challenge');
                  setOpenDropdown(null);
                }}
                title={
                  pendingCoprodCount > 0
                    ? `Desafio 195 • ${pendingCoprodCount} coprodução(ões) pendente(s) na Central de Curadoria!`
                    : 'Desafio 195: Mapa-Múndi & Central de Curadoria de Coproduções'
                }
                className={`inline-flex items-center px-3 py-1.5 text-[10px] uppercase font-black tracking-widest rounded-lg transition-all duration-300 cursor-pointer whitespace-nowrap shrink-0 ${
                  activeTab === 'challenge'
                    ? 'bg-emerald-500 text-slate-950 shadow-md shadow-emerald-500/20'
                    : pendingCoprodCount > 0
                    ? 'text-amber-200 bg-amber-500/15 ring-1 ring-amber-400/70 hover:bg-amber-500/25 shadow-[0_0_16px_rgba(251,191,36,0.3)]'
                    : 'text-emerald-400/90 hover:text-emerald-300 hover:bg-emerald-500/10'
                }`}
              >
                <span>🌍 Desafio 195</span>
                {pendingCoprodCount > 0 && (
                  <span className="ml-1.5 inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded-full bg-amber-400 text-slate-950 text-[9px] font-black animate-pulse shadow">
                    ⚠️ {pendingCoprodCount}
                  </span>
                )}
              </button>
            );
          })()}
          <button
            type="button"
            onClick={() => {
              setActiveTab('walk_of_fame');
              setOpenDropdown(null);
            }}
            title={
              walkOfFamePackCount > 0
                ? `${walkOfFamePackCount} pacotinho(s) misterioso(s) aguardando abertura no Álbum da Fama`
                : 'Álbum da Fama: Atores, Vozes, Casais & Diretores'
            }
            className={`inline-flex items-center px-3 py-1.5 text-[10px] uppercase font-black tracking-widest rounded-lg transition-all duration-300 cursor-pointer whitespace-nowrap shrink-0 ${
              activeTab === 'walk_of_fame'
                ? 'bg-gradient-to-r from-amber-400 to-yellow-300 text-slate-950 shadow-md shadow-amber-400/25'
                : walkOfFamePackCount > 0
                ? 'text-amber-200 bg-rose-500/15 ring-1 ring-rose-400/60 hover:bg-rose-500/25 shadow-[0_0_16px_rgba(244,63,94,0.28)]'
                : 'text-amber-300/90 hover:text-amber-200 hover:bg-amber-400/10'
            }`}
          >
            <span>📖 Álbum da Fama</span>
            {walkOfFamePackCount > 0 && (
              <span className="ml-1.5 inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded-full bg-rose-500 text-white text-[9px] font-black animate-pulse shadow">
                🎁 {walkOfFamePackCount}
              </span>
            )}
          </button>
          <button
            type="button"
            onClick={() => {
              setActiveTab('trophies');
              setOpenDropdown(null);
            }}
            className={`px-3 py-1.5 text-[10px] uppercase font-black tracking-widest rounded-lg transition-all duration-300 cursor-pointer whitespace-nowrap shrink-0 ${
              activeTab === 'trophies'
                ? 'bg-amber-400 text-slate-950 shadow-md shadow-amber-400/25'
                : 'text-amber-400/90 hover:text-amber-300 hover:bg-amber-400/10'
            }`}
          >
            🏆 Troféus
          </button>
          <button
            type="button"
            onClick={() => {
              setActiveTab('time_machine');
              setOpenDropdown(null);
            }}
            className={`px-3 py-1.5 text-[10px] uppercase font-black tracking-widest rounded-lg transition-all duration-300 cursor-pointer whitespace-nowrap shrink-0 ${
              activeTab === 'time_machine'
                ? 'bg-cyan-400 text-slate-950 shadow-md shadow-cyan-400/25'
                : 'text-cyan-300/90 hover:text-cyan-200 hover:bg-cyan-400/10'
            }`}
          >
            ⏳ Máquina do Tempo
          </button>
          <button
            type="button"
            onClick={() => {
              setActiveTab('universes');
              setOpenDropdown(null);
            }}
            className={`px-3 py-1.5 text-[10px] uppercase font-black tracking-widest rounded-lg transition-all duration-300 cursor-pointer whitespace-nowrap shrink-0 ${
              activeTab === 'universes'
                ? 'bg-indigo-400 text-slate-950 shadow-md shadow-indigo-400/25'
                : 'text-indigo-300/90 hover:text-indigo-200 hover:bg-indigo-400/10'
            }`}
          >
            🌌 Códice dos Universos
          </button>

          {(() => {
            const totalGuildBadgeCount = Number(guildReadyCount || chimeraReadyCount || 0);
            return (
              <button
                type="button"
                onClick={() => {
                  setActiveTab('guilda');
                  setOpenDropdown(null);
                }}
                title={
                  totalGuildBadgeCount > 0
                    ? `Guilda do Destino • ${totalGuildBadgeCount} recompensa(s) pronta(s) para colher XP!`
                    : 'Guilda do Destino: Classe RPG, Sessão Secreta, Quimera, Bingo Mensal & Observatório Astral'
                }
                className={`inline-flex items-center px-3 py-1.5 text-[10px] uppercase font-black tracking-widest rounded-lg transition-all duration-300 cursor-pointer whitespace-nowrap shrink-0 ${
                  activeTab === 'guilda'
                    ? 'bg-gradient-to-r from-amber-400 via-fuchsia-500 to-emerald-400 text-slate-950 shadow-md shadow-amber-400/25'
                    : totalGuildBadgeCount > 0
                    ? 'text-amber-200 bg-amber-500/15 ring-1 ring-amber-400/70 hover:bg-amber-500/25 shadow-[0_0_18px_rgba(251,191,36,0.35)]'
                    : 'text-amber-200/90 hover:text-white hover:bg-amber-500/15'
                }`}
              >
                <span>⚔️ Guilda do Destino</span>
                {totalGuildBadgeCount > 0 && (
                  <span className="ml-1.5 inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded-full bg-amber-400 text-slate-950 text-[9px] font-black animate-pulse shadow">
                    ✨ {totalGuildBadgeCount}
                  </span>
                )}
              </button>
            );
          })()}
          <button
            type="button"
            onClick={() => {
              setActiveTab('retrospective');
              setOpenDropdown(null);
            }}
            title="Retrospectiva Anual: Noite de Gala, Guilda & Cartões Postáveis"
            className={`px-3 py-1.5 text-[10px] uppercase font-black tracking-widest rounded-lg transition-all duration-300 cursor-pointer whitespace-nowrap shrink-0 ${
              activeTab === 'retrospective'
                ? 'bg-gradient-to-r from-amber-400 via-rose-500 to-amber-400 text-slate-950 shadow-md shadow-rose-500/25'
                : 'text-rose-300/90 hover:text-amber-200 hover:bg-rose-500/10'
            }`}
          >
            🎞️ Retrospectiva
          </button>
        </div>
      </div>

      {/* LINHA 2: Barra Horizontal de Filtros Compactos em Dropdowns (Apenas na aba Catálogo) */}
      {activeTab === 'catalog' && (
        <div
          className={`${
            mobileFiltersOpen ? 'flex' : 'hidden lg:flex'
          } flex-col border-t border-zinc-900/90 bg-zinc-950/60 px-4 sm:px-6 lg:px-10 py-2.5 gap-2`}
        >
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-[10px] uppercase font-black tracking-widest text-zinc-500 mr-1 hidden xl:flex items-center gap-1.5">
              <SlidersHorizontal className="w-3 h-3 text-amber-500" />
              Filtros:
            </span>

            {/* 9 Categorias baseadas em listas */}
            {filterCategories.map((cat) => {
              const Icon = cat.icon;
              const isOpen = openDropdown === cat.key;
              const count = cat.selected.length;
              const isActive = count > 0;

              const activeSortMode = cat.supportsSortToggle ? (filterSortModes[cat.key] || 'alpha') : 'alpha';

              const baseOptions = cat.supportsSortToggle
                ? [...cat.options].sort((a, b) => {
                    if (activeSortMode === 'freq' && cat.countsMap) {
                      const diff = (cat.countsMap[b] || 0) - (cat.countsMap[a] || 0);
                      if (diff !== 0) return diff;
                    }
                    if (cat.isCountry) {
                      if (a === 'Desconhecido') return 1;
                      if (b === 'Desconhecido') return -1;
                    }
                    return a.localeCompare(b, 'pt');
                  })
                : cat.options;

              const filteredOptions = dropdownSearch.trim()
                ? baseOptions.filter((opt) =>
                    opt.toLowerCase().includes(dropdownSearch.toLowerCase().trim())
                  )
                : baseOptions;

              return (
                <div key={cat.key} className="relative">
                  <button
                    type="button"
                    onClick={() => handleToggleDropdown(cat.key)}
                    className={`flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border text-[11px] font-bold transition-all duration-200 cursor-pointer ${
                      isActive
                        ? 'bg-amber-500/15 border-amber-500/50 text-amber-300 shadow-[0_0_12px_rgba(245,158,11,0.12)]'
                        : isOpen
                          ? 'bg-zinc-800/90 border-zinc-700 text-zinc-100'
                          : 'bg-zinc-900/60 border-zinc-800/90 text-zinc-300 hover:border-zinc-700 hover:text-zinc-100'
                    }`}
                  >
                    <Icon className={`w-3.5 h-3.5 ${isActive || isOpen ? 'text-amber-400' : 'text-zinc-400'}`} />
                    <span>{cat.shortLabel}</span>
                    {isActive && (
                      <span className="bg-amber-500 text-slate-950 text-[9px] font-black px-1.5 rounded-full leading-tight">
                        {count}
                      </span>
                    )}
                    <ChevronDown
                      className={`w-3 h-3 text-zinc-500 transition-transform duration-200 ${
                        isOpen ? 'rotate-180 text-amber-400' : ''
                      }`}
                    />
                  </button>

                  {/* Menu Suspenso (Popover) */}
                  {isOpen && (
                    <div
                      className={`max-sm:fixed max-sm:left-3 max-sm:right-3 max-sm:top-44 max-sm:w-auto sm:absolute sm:top-full mt-2 w-72 sm:w-80 max-w-[calc(100vw-1.5rem)] bg-zinc-950/98 backdrop-blur-2xl border border-zinc-800 rounded-2xl p-3.5 shadow-[0_15px_50px_rgba(0,0,0,0.85)] z-50 flex flex-col gap-2.5 ${
                        cat.align === 'right' ? 'sm:right-0' : 'sm:left-0'
                      }`}
                    >
                      {/* Cabeçalho do Dropdown */}
                      <div className="flex items-center justify-between border-b border-zinc-800/80 pb-2">
                        <div className="flex flex-col">
                          <span className="text-[11px] font-black uppercase tracking-wider text-zinc-100">
                            {cat.label}
                          </span>
                          <span className="text-[9px] text-zinc-500 font-semibold">{cat.hint}</span>
                        </div>
                        {isActive && (
                          <button
                            type="button"
                            onClick={() => clearCategory(cat.key)}
                            className="text-[10px] font-black uppercase tracking-wider text-amber-400 hover:text-amber-300 hover:underline cursor-pointer"
                          >
                            Limpar ({count})
                          </button>
                        )}
                      </div>

                      {/* Alternância de Ordenação Interna: [ 🔤 A-Z ] / [ 🔥 Mais Frequentes ] */}
                      {cat.supportsSortToggle && (
                        <div className="grid grid-cols-2 gap-1 bg-zinc-900/90 p-1 rounded-xl border border-zinc-800/80">
                          <button
                            type="button"
                            onClick={() => setCategorySortMode(cat.key, 'alpha')}
                            className={`text-[10px] font-bold py-1 px-2 rounded-lg transition-all cursor-pointer flex items-center justify-center gap-1 ${
                              activeSortMode === 'alpha'
                                ? 'bg-amber-500 text-slate-950 font-black shadow-sm'
                                : 'text-zinc-400 hover:text-zinc-200'
                            }`}
                          >
                            <span>🔤</span>
                            <span>A-Z</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => setCategorySortMode(cat.key, 'freq')}
                            className={`text-[10px] font-bold py-1 px-2 rounded-lg transition-all cursor-pointer flex items-center justify-center gap-1 ${
                              activeSortMode === 'freq'
                                ? 'bg-amber-500 text-slate-950 font-black shadow-sm'
                                : 'text-zinc-400 hover:text-zinc-200'
                            }`}
                          >
                            <span>🔥</span>
                            <span>Mais Frequentes</span>
                          </button>
                        </div>
                      )}

                      {/* Busca rápida interna quando houver mais de 8 itens */}
                      {cat.options.length > 8 && (
                        <div className="relative">
                          <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-zinc-500" />
                          <input
                            type="text"
                            autoFocus
                            value={dropdownSearch}
                            onChange={(e) => setDropdownSearch(e.target.value)}
                            placeholder={`Filtrar em ${cat.shortLabel.toLowerCase()}...`}
                            className="w-full bg-zinc-900 border border-zinc-800 focus:border-amber-500/50 rounded-lg py-1.5 pl-8 pr-3 text-xs text-zinc-200 placeholder-zinc-500 focus:outline-none"
                          />
                        </div>
                      )}

                      {/* Opções */}
                      <div className="max-h-64 overflow-y-auto pr-1 scrollbar-hide">
                        {filteredOptions.length === 0 ? (
                          <span className="text-xs text-zinc-500 italic block py-3 text-center">
                            Nenhuma opção encontrada...
                          </span>
                        ) : cat.isCountry ? (
                          <div className="flex flex-col gap-1">
                            {filteredOptions.map((countryName) => {
                              const isSelected = cat.selected.includes(countryName);
                              const itemCount = cat.countsMap ? (cat.countsMap[countryName] ?? 0) : null;
                              return (
                                <button
                                  key={countryName}
                                  type="button"
                                  onClick={() => cat.onToggle(countryName)}
                                  className={`text-xs px-2.5 py-1.5 rounded-lg border font-semibold flex items-center justify-between gap-2 transition-all cursor-pointer text-left ${
                                    isSelected
                                      ? 'bg-amber-500 text-slate-950 border-amber-400 font-bold'
                                      : 'bg-zinc-900/50 text-zinc-300 border-zinc-800/80 hover:border-zinc-700 hover:text-zinc-100'
                                  }`}
                                >
                                  <span className="flex items-center gap-2 min-w-0 truncate">
                                    <CountryFlag
                                      country={countryName}
                                      size="w20"
                                      imgClassName="w-4 h-3 object-cover rounded-sm border border-zinc-800 shrink-0"
                                      fallbackClassName="text-xs shrink-0"
                                    />
                                    <span className="truncate">{countryName}</span>
                                  </span>
                                  <span className="flex items-center gap-1.5 shrink-0">
                                    {itemCount !== null && (
                                      <span
                                        className={`text-[10px] font-mono px-1.5 py-0.2 rounded ${
                                          isSelected
                                            ? 'bg-slate-950/15 text-slate-950 font-black'
                                            : 'bg-zinc-800/70 text-zinc-400'
                                        }`}
                                      >
                                        ({itemCount})
                                      </span>
                                    )}
                                    {isSelected && <Check className="w-3.5 h-3.5 shrink-0" />}
                                  </span>
                                </button>
                              );
                            })}
                          </div>
                        ) : (
                          <div className="flex flex-wrap gap-1.5">
                            {filteredOptions.map((item) => {
                              const isSelected = cat.selected.includes(item);
                              const itemCount = cat.countsMap ? (cat.countsMap[item] ?? 0) : null;
                              return (
                                <button
                                  key={item}
                                  type="button"
                                  onClick={() => cat.onToggle(item)}
                                  className={`text-xs px-2.5 py-1.5 rounded-lg border font-semibold transition-all duration-150 flex items-center gap-1 cursor-pointer ${
                                    isSelected
                                      ? 'bg-amber-500 text-slate-950 border-amber-400 font-bold shadow-[0_0_10px_rgba(245,158,11,0.25)]'
                                      : 'bg-zinc-900/60 text-zinc-300 border-zinc-800 hover:border-zinc-700 hover:text-zinc-100'
                                  }`}
                                >
                                  {isSelected && <Check className="w-3 h-3 shrink-0" />}
                                  <span>{item}</span>
                                  {itemCount !== null && (
                                    <span
                                      className={`text-[10px] font-mono ${
                                        isSelected ? 'text-slate-950/80 font-black' : 'text-zinc-500'
                                      }`}
                                    >
                                      ({itemCount})
                                    </span>
                                  )}
                                </button>
                              );
                            })}
                          </div>
                        )}
                      </div>
                    </div>
                  )}
                </div>
              );
            })}

            {/* 10ª Categoria: Premiações (Oscar) */}
            <div className="relative">
              <button
                type="button"
                onClick={() => handleToggleDropdown('oscar')}
                className={`flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border text-[11px] font-bold transition-all duration-200 cursor-pointer ${
                  oscarFilter !== null
                    ? 'bg-amber-500/15 border-amber-500/50 text-amber-300 shadow-[0_0_12px_rgba(245,158,11,0.12)]'
                    : openDropdown === 'oscar'
                      ? 'bg-zinc-800/90 border-zinc-700 text-zinc-100'
                      : 'bg-zinc-900/60 border-zinc-800/90 text-zinc-300 hover:border-zinc-700 hover:text-zinc-100'
                }`}
              >
                <Trophy
                  className={`w-3.5 h-3.5 ${
                    oscarFilter !== null || openDropdown === 'oscar' ? 'text-amber-400' : 'text-zinc-400'
                  }`}
                />
                <span>Oscar</span>
                {oscarFilter !== null && (
                  <span className="bg-amber-500 text-slate-950 text-[9px] font-black px-1.5 rounded-full leading-tight">
                    1
                  </span>
                )}
                <ChevronDown
                  className={`w-3 h-3 text-zinc-500 transition-transform duration-200 ${
                    openDropdown === 'oscar' ? 'rotate-180 text-amber-400' : ''
                  }`}
                />
              </button>

              {openDropdown === 'oscar' && (
                <div className="absolute right-0 top-full mt-2 w-64 bg-zinc-950/98 backdrop-blur-2xl border border-zinc-800 rounded-2xl p-3.5 shadow-[0_15px_50px_rgba(0,0,0,0.85)] z-50 flex flex-col gap-2">
                  <div className="flex items-center justify-between border-b border-zinc-800/80 pb-2">
                    <span className="text-[11px] font-black uppercase tracking-wider text-zinc-100">
                      Premiações (Oscar)
                    </span>
                    {oscarFilter !== null && (
                      <button
                        type="button"
                        onClick={() => setOscarFilter(null)}
                        className="text-[10px] font-black uppercase tracking-wider text-amber-400 hover:text-amber-300 hover:underline cursor-pointer"
                      >
                        Limpar
                      </button>
                    )}
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      setOscarFilter(oscarFilter === 'wins' ? null : 'wins');
                      setOpenDropdown(null);
                    }}
                    className={`text-xs px-3 py-2 rounded-xl border font-bold flex items-center justify-between gap-2 transition-all cursor-pointer ${
                      oscarFilter === 'wins'
                        ? 'bg-amber-500 text-slate-950 border-amber-400 font-black'
                        : 'bg-zinc-900/50 text-zinc-300 border-zinc-800 hover:border-amber-500/40 hover:text-amber-300'
                    }`}
                  >
                    <span className="flex items-center gap-2">
                      <span>🏆</span>
                      <span>Ganhadores do Oscar</span>
                    </span>
                    {oscarFilter === 'wins' && <Check className="w-3.5 h-3.5" />}
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setOscarFilter(oscarFilter === 'nominations' ? null : 'nominations');
                      setOpenDropdown(null);
                    }}
                    className={`text-xs px-3 py-2 rounded-xl border font-bold flex items-center justify-between gap-2 transition-all cursor-pointer ${
                      oscarFilter === 'nominations'
                        ? 'bg-zinc-100 text-slate-950 border-zinc-300 font-black'
                        : 'bg-zinc-900/50 text-zinc-300 border-zinc-800 hover:border-zinc-700 hover:text-zinc-100'
                    }`}
                  >
                    <span className="flex items-center gap-2">
                      <span>🎬</span>
                      <span>Indicados ao Oscar</span>
                    </span>
                    {oscarFilter === 'nominations' && <Check className="w-3.5 h-3.5" />}
                  </button>
                </div>
              )}
            </div>

            {/* Botão rápido "Limpar Todos" na própria linha quando houver filtro ativo */}
            {totalActiveFilterCount > 0 && (
              <button
                type="button"
                onClick={() => {
                  clearFilters();
                  setOpenDropdown(null);
                }}
                className="ml-auto text-[10px] font-black uppercase tracking-wider text-amber-400 hover:text-amber-300 bg-amber-500/10 hover:bg-amber-500/20 border border-amber-500/30 px-2.5 py-1.5 rounded-lg transition-colors flex items-center gap-1 cursor-pointer"
              >
                <X className="w-3 h-3" />
                Limpar Tudo ({totalActiveFilterCount})
              </button>
            )}
          </div>

          {/* Faixa enxuta de Chips Ativos (aparece somente quando há filtros marcados nos dropdowns) */}
          {activeChips.length > 0 && (
            <div className="flex flex-wrap items-center gap-1.5 pt-1.5 border-t border-zinc-900/80">
              <span className="text-[9px] uppercase font-black tracking-wider text-zinc-500 mr-1">
                Ativos:
              </span>
              {activeChips.map((chip) => (
                <button
                  key={chip.key}
                  type="button"
                  onClick={chip.onRemove}
                  className="inline-flex items-center gap-1 text-[10px] font-bold bg-amber-500/15 hover:bg-rose-500/20 text-amber-300 hover:text-rose-300 border border-amber-500/30 hover:border-rose-500/40 px-2 py-0.5 rounded-md transition-colors cursor-pointer"
                  title="Clique para remover este filtro"
                >
                  <span>{chip.label}</span>
                  <X className="w-3 h-3" />
                </button>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Modal Detalhado do Nível, Troféus e Extrato Oficial de XP & Ouro */}
      <LevelDetailsModal
        isOpen={isLevelModalOpen}
        onClose={() => setIsLevelModalOpen(false)}
        xpStatus={rpgStats.xpStatus}
        xpBarSkinId={equippedXpBarSkin}
        bazaarProfile={bazaarProfile}
        catalogStats={rpgStats}
        onNavigateTab={(tab, subTab) => {
          setActiveTab(tab);
          if (subTab) {
            window.dispatchEvent(new CustomEvent('cine-guilda-navigate', { detail: { mode: subTab } }));
          }
        }}
      />
    </header>
  );
}
