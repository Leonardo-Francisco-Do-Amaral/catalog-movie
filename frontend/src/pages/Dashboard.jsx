import React, { useState, useEffect, useMemo, useCallback, useRef, Suspense } from 'react';
import axios from 'axios';
import TopNavbar from '../components/TopNavbar';
import MovieCard from '../components/MovieCard';
import MovieFormModal from '../components/MovieFormModal';
const SpreadsheetImportModal = React.lazy(() => import('../components/SpreadsheetImportModal'));
const AnalyticsDashboard = React.lazy(() => import('../components/AnalyticsDashboard'));
const UniverseCodexPage = React.lazy(() => import('./UniverseCodexPage'));
const PrincipalPage = React.lazy(() => import('./PrincipalPage'));
const GuildaDestinoPage = React.lazy(() => import('./GuildaDestinoPage'));
const RetrospectivePage = React.lazy(() => import('./RetrospectivePage'));
import WalkOfFamePackToast from '../components/WalkOfFamePackToast';
import PS5TrophyToastContainer, { triggerTrophyBatch } from '../components/PS5TrophyToastContainer';
import TimeMachineToastContainer from '../components/TimeMachineToastContainer';
import WorldChallengeToastContainer from '../components/WorldChallengeToastContainer';
import XPGainToastContainer from '../components/XPGainToastContainer';
import UniverseVictoryBanner from '../components/UniverseVictoryBanner';
import UniverseMusicPlayer from '../components/UniverseMusicPlayer';
import HarlequinGlobalCompanion from '../components/HarlequinGlobalCompanion';
import ApiRefreshToastContainer, { triggerApiRefreshToast } from '../components/ApiRefreshToastContainer';
import FutureCapsuleMatchedToast from '../components/retrospective/FutureCapsuleMatchedToast';
import PhysicalShelfMatchedToast from '../components/physicalShelf/PhysicalShelfMatchedToast';
import {
  calculateClientXpStatus,
  computeXpGainEvent,
  triggerXPGainToast,
  triggerTimeMachineUnlock,
  triggerWalkOfFamePackToast,
  dispatchXpStatusUpdate,
  syncRpgProgressBaseline,
} from '../utils/xpSystem';
import { Film, RefreshCw, AlertTriangle, ChevronLeft, ChevronRight } from 'lucide-react';
import { API_BASE_URL } from '../utils/apiConfig';

const getIsMobileCatalogViewport = () =>
  typeof window !== 'undefined' && window.innerWidth < 768;

const getSavedCatalogPageSize = (isMobile) => {
  const fallback = isMobile ? 50 : 'all';
  try {
    const key = isMobile
      ? 'cine_catalog_page_size_mobile'
      : 'cine_catalog_page_size_desktop';
    const raw = localStorage.getItem(key);
    if (raw === '50' || raw === '100') return Number(raw);
    if (raw === 'all') return 'all';
    return fallback;
  } catch {
    return fallback;
  }
};

const buildVisiblePageNumbers = (current, total) => {
  if (total <= 7) {
    return Array.from({ length: total }, (_, idx) => idx + 1);
  }
  const pages = new Set([1, total, current - 1, current, current + 1]);
  const sorted = Array.from(pages)
    .filter((p) => p >= 1 && p <= total)
    .sort((a, b) => a - b);

  const items = [];
  for (let i = 0; i < sorted.length; i++) {
    if (i > 0 && sorted[i] - sorted[i - 1] > 1) {
      items.push(`ellipsis-${sorted[i - 1]}`);
    }
    items.push(sorted[i]);
  }
  return items;
};

// Remove acentos para busca textual inteligente em Português
const stripAccents = (str) =>
  str
    ? String(str)
        .normalize('NFD')
        .replace(/[\u0300-\u036f]/g, '')
        .toLowerCase()
    : '';

// Função de normalização de estúdios/distribuidoras (padronização de dados das APIs)
const normalizeName = (text) => {
  if (!text) return "";
  const name = text.toLowerCase().trim();
  if (name === "dc" || name.includes("dc entertainment") || name === "dc comics") return "DC Entertainment";
  if (name.includes("warner")) return "Warner Bros.";
  if (name.includes("disney") || name.includes("pixar")) return "Disney / Pixar";
  if (name.includes("universal")) return "Universal Pictures";
  if (name.includes("paramount")) return "Paramount";
  if (name.includes("sony") || name.includes("columbia")) return "Sony Pictures";
  if (name.includes("netflix")) return "Netflix";
  if (name.includes("a24")) return "A24";
  if (name.includes("lionsgate") || name.includes("liongate")) return "Lionsgate";
  if (name.includes("paris filmes")) return "Paris Filmes";
  return text.trim();
};

// Divide uma string de distribuidoras por delimitadores como "-", "/" ou "e"
const getDistributorsList = (distributorStr) => {
  if (!distributorStr) return [];
  return distributorStr
    .split(/\s+-\s*|\s*-\s+|\s*\/\s*|\s*,\s*|\s+e\s+/)
    .map(d => normalizeName(d.trim()))
    .filter(Boolean);
};

// Dados mockados de fallback baseados na planilha do usuário para rodar imediatamente
const MOCK_MOVIES = [
  {
    id: 1,
    title: 'As Vantagens de Ser Invisível',
    original_title: 'The Perks of Being a Wallflower',
    release_year: 2012,
    runtime: 103,
    synopsis: 'Charlie é um jovem tímido que luta contra a depressão e o luto enquanto tenta se adaptar a uma nova escola. Sua vida muda completamente quando conhece dois irmãos carismáticos, Sam e Patrick, que o apresentam ao mundo da música, da amizade verdadeira e do primeiro amor.',
    poster_url: 'https://image.tmdb.org/t/p/w500/9e3Dz7aCANy5aRUQF745IlNloJ1.jpg',
    user_rating: 9.581,
    imdb_rating: 7.9,
    metacritic_score: 67,
    tags: ['Colegio/Escola', 'Emocionante', 'Personagem LGBT', 'Final Epico', 'Natal', 'Abuso Familiar', 'Tragico'],
    genres: ['Drama', 'Romance'],
    audio_type: 'Dublado',
    countries: ['Estados Unidos']
  },
  {
    id: 2,
    title: 'O Nevoeiro',
    original_title: 'The Mist',
    release_year: 2007,
    runtime: 126,
    synopsis: 'Após uma violenta tempestade, uma misteriosa e densa névoa encobre uma pequena cidade do Maine. David Drayton e seu filho ficam presos em um supermercado local com outros moradores, descobrindo que terríveis criaturas assassinas espreitam na névoa.',
    poster_url: 'https://image.tmdb.org/t/p/w500/5243HlCpeR6Q2a4W0QGjZ0b5K56.jpg',
    user_rating: 8.987,
    imdb_rating: 7.1,
    metacritic_score: 58,
    tags: ['Gore', 'Final Epico', 'Emocionante', 'Aliens', 'Tragico'],
    genres: ['Horror', 'Ficção Científica', 'Suspense'],
    audio_type: 'Dublado',
    countries: ['Estados Unidos']
  },
  {
    id: 3,
    title: 'Vingadores: Era de Ultron',
    original_title: 'Avengers: Age of Ultron',
    release_year: 2015,
    runtime: 141,
    synopsis: 'Quando Tony Stark tenta reiniciar um programa de manutenção de paz desativado, as coisas vão mal e os super-heróis mais poderosos da Terra devem parar o terrível Ultron antes que ele execute seus planos de extinguir a humanidade.',
    poster_url: 'https://image.tmdb.org/t/p/w500/t98g7w04Nf5f2g4wU2b5J7v7sXs.jpg',
    user_rating: 8.888,
    imdb_rating: 7.3,
    metacritic_score: 66,
    tags: ['Marvel', 'Super hero', 'Super poder'],
    genres: ['Ação', 'Aventura', 'Ficção Científica'],
    audio_type: 'Dublado',
    countries: ['Estados Unidos']
  },
  {
    id: 4,
    title: 'Deixa Ela Entrar',
    original_title: 'Låt den rätte komma in',
    release_year: 2008,
    runtime: 114,
    synopsis: 'Oskar é um garoto frágil de 12 anos hostilizado na escola. Ele se apaixona por sua nova vizinha, Eli, uma garota misteriosa e pálida que só sai à noite e guarda um segredo terrível envolvendo mortes brutais na vizinhança.',
    poster_url: 'https://image.tmdb.org/t/p/w500/vGvF0a4Nf5f3e4w5v8X3s7s6s5X.jpg',
    user_rating: 8.960,
    imdb_rating: 7.9,
    metacritic_score: 82,
    tags: ['Vampiro', 'Criança Malvada', 'Colegio/Escola', 'Abuso Familiar', 'Suspense', 'Horror'],
    genres: ['Horror', 'Drama', 'Fantasia'],
    audio_type: 'Legendado',
    countries: ['Suécia']
  },
  {
    id: 5,
    title: 'A Caça',
    original_title: 'Jagten',
    release_year: 2012,
    runtime: 115,
    synopsis: 'Lucas é um homem solitário tentando reconstruir sua vida após o divórcio. Ele consegue um emprego em uma creche local e começa a se recuperar, mas uma mentira inocente contada por uma criança transforma sua vida em um pesadelo de paranoia e linchamento social.',
    poster_url: 'https://image.tmdb.org/t/p/w500/x26G2w4Nf5f4e4w5v8X3s7s6s5Y.jpg',
    user_rating: 8.910,
    imdb_rating: 8.3,
    metacritic_score: 77,
    tags: ['Fatos Reais', 'Colegio/Escola', 'Preconceito', 'Drama'],
    genres: ['Drama', 'Suspense'],
    audio_type: 'Legendado',
    countries: ['Dinamarca']
  },
  {
    id: 6,
    title: 'O Anjo Malvado',
    original_title: 'The Good Son',
    release_year: 1993,
    runtime: 97,
    synopsis: 'Após a morte de sua mãe, o garoto Mark vai passar um tempo com seu tio e primo Henry. Mark logo percebe que Henry demonstra um comportamento sádico e violento por trás de seu rosto angelical, colocando a família em perigo mortal.',
    poster_url: 'https://image.tmdb.org/t/p/w500/y6wG2w4Nf5f5e4w5v8X3s7s6s5Z.jpg',
    user_rating: 8.770,
    imdb_rating: 6.4,
    metacritic_score: 45,
    tags: ['Criança Malvada', 'Abuso Familiar', 'Tragico', 'Suspense'],
    genres: ['Suspense', 'Drama', 'Horror'],
    audio_type: 'Dublado',
    countries: ['Estados Unidos']
  },
  {
    id: 7,
    title: 'Vingadores: Ultimato',
    original_title: 'Avengers: Endgame',
    release_year: 2019,
    runtime: 181,
    synopsis: 'Após Thanos eliminar metade de toda a vida no universo, os Vingadores restantes devem se reunir mais uma vez para reverter as ações do Titã Louco e restaurar o equilíbrio do universo a qualquer custo.',
    poster_url: 'https://image.tmdb.org/t/p/w500/9gk22w4Nf5f6e4w5v8X3s7s6s5A.jpg',
    user_rating: 9.800,
    imdb_rating: 8.4,
    metacritic_score: 78,
    tags: ['Marvel', 'Super Poder', 'Super Hero', 'Emocionante', 'Final Epico'],
    genres: ['Ação', 'Aventura', 'Ficção Científica'],
    audio_type: 'Dublado',
    countries: ['Estados Unidos']
  },
  {
    id: 8,
    title: 'O Quarto de Jack',
    original_title: 'Room',
    release_year: 2015,
    runtime: 118,
    synopsis: 'Jack é um garoto de cinco anos que vive sob o cuidado de sua mãe num pequeno quarto sem janelas. Para Jack, aquele espaço representa todo o universo conhecido. Ao planejar uma fuga arriscada, os dois encaram as maravilhas e perigos do mundo exterior.',
    poster_url: 'https://image.tmdb.org/t/p/w500/2gk22w4Nf5f7e4w5v8X3s7s6s5B.jpg',
    user_rating: 8.950,
    imdb_rating: 8.1,
    metacritic_score: 86,
    tags: ['Sequestro', 'Abuso Familiar', 'Emocionante', 'Drama'],
    genres: ['Drama', 'Suspense'],
    audio_type: 'Legendado',
    countries: ['Irlanda', 'Estados Unidos', 'Canadá', 'Reino Unido']
  }
];

export default function Dashboard({ onLockApp = null }) {
  const [allMovies, setAllMovies] = useState([]);
  const [filteredMovies, setFilteredMovies] = useState([]);
  const [activeTab, setActiveTab] = useState('home');
  const [homeSubTab, setHomeSubTab] = useState('overview');
  const [catalogSubTab, setCatalogSubTab] = useState('movies');
  
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedTags, setSelectedTags] = useState([]);
  const [selectedGenres, setSelectedGenres] = useState([]);
  const [selectedCountries, setSelectedCountries] = useState([]);
  const [selectedAudios, setSelectedAudios] = useState([]);
  const [selectedPlatforms, setSelectedPlatforms] = useState([]);
  const [selectedDirectors, setSelectedDirectors] = useState([]);
  const [selectedWriters, setSelectedWriters] = useState([]);
  const [selectedStudios, setSelectedStudios] = useState([]);
  const [selectedDistributors, setSelectedDistributors] = useState([]);
  const [oscarFilter, setOscarFilter] = useState(null); // 'wins' | 'nominations' | null
  const [isFormOpen, setIsFormOpen] = useState(false);
  const [editingMovie, setEditingMovie] = useState(null);
  const [reviewSearchQuery, setReviewSearchQuery] = useState('');
  const [initialReleaseYear, setInitialReleaseYear] = useState('');
  const [initialTmdbId, setInitialTmdbId] = useState(null);
  const [activeSecretDrawCard, setActiveSecretDrawCard] = useState(null);
  const [secretDrawRefreshKey, setSecretDrawRefreshKey] = useState(0);
  const [isImportOpen, setIsImportOpen] = useState(false);
  const [reviewedMovieIds, setReviewedMovieIds] = useState([]);
  const [walkOfFamePacks, setWalkOfFamePacks] = useState([]);
  const [secretReadyCount, setSecretReadyCount] = useState(0);
  const [chimeraReadyCount, setChimeraReadyCount] = useState(0);
  const [bingoReadyCount, setBingoReadyCount] = useState(0);
  const [observatoryReadyCount, setObservatoryReadyCount] = useState(0);
  const [futureCapsuleReadyCount, setFutureCapsuleReadyCount] = useState(0);
  const [futureCapsuleAlertCount, setFutureCapsuleAlertCount] = useState(0);
  const [physicalShelfPendingCount, setPhysicalShelfPendingCount] = useState(0);
  const [retroSubTab, setRetroSubTab] = useState('retro');
  const [toastWalkOfFamePacks, setToastWalkOfFamePacks] = useState([]);
  const [walkOfFameRefreshKey, setWalkOfFameRefreshKey] = useState(0);
  const activeTabRef = useRef(activeTab);
  const homeSubTabRef = useRef(homeSubTab);
  const checkMovieInFlightRef = useRef(0);
  const knownWalkPackIdsRef = useRef(new Set());
  const openedWalkPackIdsRef = useRef(new Set());

  useEffect(() => {
    activeTabRef.current = activeTab;
  }, [activeTab]);

  useEffect(() => {
    homeSubTabRef.current = homeSubTab;
  }, [homeSubTab]);

  const handleDismissWalkPackToast = useCallback(() => {
    setToastWalkOfFamePacks([]);
  }, []);

  const fetchWalkOfFamePacks = useCallback(async () => {
    try {
      const res = await axios.get(`${API_BASE_URL}/walk-of-fame/packs`);
      if (res.data?.success && res.data?.data) {
        const nextPending = res.data.data.pendingPacks || [];
        const nextIds = new Set(nextPending.map((p) => p.packId).filter(Boolean));
        knownWalkPackIdsRef.current = nextIds;
        for (const id of nextIds) {
          openedWalkPackIdsRef.current.delete(id);
        }
        setWalkOfFamePacks(nextPending);
      }
    } catch {
      // ignora erro se backend estiver offline
    }
  }, []);

  const fetchGuildReadyCounts = useCallback(async (onlyTarget = 'all') => {
    const loaders = [
      { key: 'secret', url: `${API_BASE_URL}/secret-draw/status`, setter: setSecretReadyCount },
      { key: 'chimera', url: `${API_BASE_URL}/chimeras/status`, setter: setChimeraReadyCount },
      { key: 'bingo', url: `${API_BASE_URL}/bingo/status`, setter: setBingoReadyCount },
      { key: 'observatory', url: `${API_BASE_URL}/observatory/status`, setter: setObservatoryReadyCount },
    ].filter((item) => onlyTarget === 'all' || item.key === onlyTarget);

    await Promise.allSettled(
      loaders.map(async ({ url, setter }) => {
        try {
          const res = await axios.get(url);
          if (res.data?.success && res.data?.data) {
            setter(Number(res.data.data.readyToClaimCount || 0));
          }
        } catch {
          // ignora erro se backend estiver offline
        }
      })
    );
  }, []);

  const fetchFutureCapsuleReadyCount = useCallback(async () => {
    try {
      let includeLab = false;
      try {
        includeLab = window.localStorage.getItem('future_capsule_show_lab') === '1';
      } catch {
        includeLab = false;
      }
      const res = await axios.get(`${API_BASE_URL}/future-capsules/ready-count`, {
        params: { includeLab },
      });
      if (res.data?.success && res.data?.data) {
        const readyCnt = Number(res.data.data.readyCount || 0);
        const alertCnt = Number(res.data.data.releaseAlertCount || 0);
        const alerts = Array.isArray(res.data.data.releaseAlerts)
          ? res.data.data.releaseAlerts
          : [];
        setFutureCapsuleReadyCount(readyCnt);
        setFutureCapsuleAlertCount(alertCnt);

        if (alerts.length > 0) {
          try {
            const seenRaw = window.sessionStorage.getItem('cine_capsule_release_toast_seen_ids') || '';
            const seenSet = new Set(seenRaw.split(',').filter(Boolean));
            const unseen = alerts.filter(
              (a) => !seenSet.has(`${a.id}:${a.activeAlertKind || 'premiere'}`)
            );
            if (unseen.length > 0) {
              unseen.forEach((a) => seenSet.add(`${a.id}:${a.activeAlertKind || 'premiere'}`));
              window.sessionStorage.setItem(
                'cine_capsule_release_toast_seen_ids',
                Array.from(seenSet).join(',')
              );
              triggerApiRefreshToast({
                isCapsuleReleaseAlert: true,
                alerts: unseen,
              });
            }
          } catch {
            // ignore sessionStorage errors
          }
        }
      }
    } catch {
      // ignora erro se backend estiver offline
    }
  }, []);

  const fetchPhysicalShelfReadyCount = useCallback(async () => {
    try {
      let includeLab = false;
      try {
        includeLab = window.localStorage.getItem('future_capsule_show_lab') === '1';
      } catch {
        includeLab = false;
      }
      const res = await axios.get(`${API_BASE_URL}/physical-shelf/ready-count`, {
        params: { includeLab: includeLab ? '1' : '0' },
      });
      if (res.data?.success && res.data?.data) {
        setPhysicalShelfPendingCount(Number(res.data.data.pendingCount || 0));
      }
    } catch {
      // ignora erro se backend estiver offline
    }
  }, []);

  const checkMovieWalkOfFamePacks = useCallback(
    async (movieId, movieTitle) => {
      if (!movieId && !movieTitle) return;
      const knownBefore = new Set(knownWalkPackIdsRef.current);
      checkMovieInFlightRef.current += 1;
      try {
        let res = null;
        try {
          res = await axios.post(`${API_BASE_URL}/walk-of-fame/check-movie`, {
            movieId,
            movieTitle,
          });
        } catch (firstErr) {
          await new Promise((resolve) => setTimeout(resolve, 800));
          res = await axios.post(`${API_BASE_URL}/walk-of-fame/check-movie`, {
            movieId,
            movieTitle,
          });
          void firstErr;
        }

        if (res?.data?.success && res?.data?.data) {
          const { createdPacks = [], pendingPacks = [] } = res.data.data;
          const nextIds = new Set(pendingPacks.map((p) => p.packId).filter(Boolean));
          for (const id of nextIds) {
            knownWalkPackIdsRef.current.add(id);
            openedWalkPackIdsRef.current.delete(id);
          }
          setWalkOfFamePacks(pendingPacks);

          const packsToToast =
            createdPacks.length > 0
              ? createdPacks
              : pendingPacks.filter(
                  (p) =>
                    p.packId &&
                    !knownBefore.has(p.packId) &&
                    Number(p.triggerMovieId) === Number(movieId)
                );

          if (packsToToast.length > 0) {
            const newlyCreatedSet = new Set(packsToToast.map((p) => p.packId).filter(Boolean));
            const toastSource =
              pendingPacks.length >= packsToToast.length ? pendingPacks : packsToToast;
            const enrichedPacks = toastSource.map((p) => ({
              ...p,
              isNewFromLastMovie: newlyCreatedSet.has(p.packId),
              newlyCreatedCount: packsToToast.length,
              totalPendingCount: toastSource.length,
            }));
            triggerWalkOfFamePackToast(enrichedPacks);
          }
          if (activeTabRef.current === 'home' && homeSubTabRef.current === 'walk_of_fame') {
            setWalkOfFameRefreshKey((k) => k + 1);
          }
        }
      } catch (err) {
        console.warn('[Dashboard] Falha ao checar pacotinho do Álbum da Fama:', err?.message || err);
        fetchWalkOfFamePacks();
      } finally {
        checkMovieInFlightRef.current = Math.max(0, checkMovieInFlightRef.current - 1);
      }
    },
    [fetchWalkOfFamePacks]
  );

  const handleWalkOfFamePacksChanged = useCallback((packs) => {
    const safePacks = Array.isArray(packs) ? packs : [];
    if (checkMovieInFlightRef.current > 0) {
      return;
    }
    const pendingIdSet = new Set(safePacks.map((p) => p.packId).filter(Boolean));
    for (const prevId of knownWalkPackIdsRef.current) {
      if (!pendingIdSet.has(prevId)) {
        openedWalkPackIdsRef.current.add(prevId);
      }
    }
    knownWalkPackIdsRef.current = pendingIdSet;
    for (const id of pendingIdSet) {
      openedWalkPackIdsRef.current.delete(id);
    }
    setWalkOfFamePacks(safePacks);
    setToastWalkOfFamePacks((prev) => {
      if (prev.length === 0) return prev;
      return prev.filter((p) => p.isDemo || !p.packId || pendingIdSet.has(p.packId));
    });
  }, []);

  useEffect(() => {
    const onWalkPackToast = (e) => {
      const detail = e?.detail;
      const rawIncoming = Array.isArray(detail)
        ? detail
        : Array.isArray(detail?.packs)
        ? detail.packs
        : detail
        ? [detail]
        : [];
      const incoming = rawIncoming.filter(
        (p) => p && (p.isDemo || !p.packId || !openedWalkPackIdsRef.current.has(p.packId))
      );
      if (incoming.length === 0) return;
      setToastWalkOfFamePacks((prev) => {
        const existingIds = new Set(incoming.map((p) => p.packId).filter(Boolean));
        return [...incoming, ...prev.filter((p) => !p.packId || !existingIds.has(p.packId))];
      });
    };
    window.addEventListener('cine-walk-pack-toast', onWalkPackToast);
    return () => window.removeEventListener('cine-walk-pack-toast', onWalkPackToast);
  }, []);

  // Calcula diretores, roteiristas, estúdios e distribuidoras frequentes no catálogo + contagens por filme único
  const {
    frequentDirectors,
    frequentWriters,
    frequentStudios,
    frequentDistributors,
    directorCounts,
    writerCounts,
    studioCounts,
    distributorCounts,
  } = useMemo(() => {
    const dCounts = {};
    const wCounts = {};
    const sCounts = {};
    const distCounts = {};

    allMovies.forEach(movie => {
      const directorsList = Array.isArray(movie.directors) && movie.directors.length > 0
        ? movie.directors
        : (movie.director ? [movie.director] : []);
      new Set(directorsList.map(d => (d ? String(d).trim() : '')).filter(Boolean)).forEach(directorName => {
        dCounts[directorName] = (dCounts[directorName] || 0) + 1;
      });

      const writersList = movie.writers || [];
      new Set(writersList.map(w => (w ? String(w).trim() : '')).filter(Boolean)).forEach(writerName => {
        wCounts[writerName] = (wCounts[writerName] || 0) + 1;
      });
      
      const studiosList = movie.studios || [];
      new Set(studiosList.map(s => normalizeName(s)).filter(Boolean)).forEach(cleanStudio => {
        sCounts[cleanStudio] = (sCounts[cleanStudio] || 0) + 1;
      });

      if (movie.distributor) {
        new Set(getDistributorsList(movie.distributor)).forEach(cleanDist => {
          distCounts[cleanDist] = (distCounts[cleanDist] || 0) + 1;
        });
      }
    });

    const directors = Object.keys(dCounts).filter(d => dCounts[d] >= 2);
    const writers = Object.keys(wCounts).filter(w => wCounts[w] >= 2);
    const studios = Object.keys(sCounts).filter(s => sCounts[s] >= 3);
    const distributors = Object.keys(distCounts).filter(d => distCounts[d] >= 3);

    return { 
      frequentDirectors: directors.sort(), 
      frequentWriters: writers.sort(), 
      frequentStudios: studios.sort(), 
      frequentDistributors: distributors.sort(),
      directorCounts: dCounts,
      writerCounts: wCounts,
      studioCounts: sCounts,
      distributorCounts: distCounts,
    };
  }, [allMovies]);

  const [allTags, setAllTags] = useState([]);
  const [systemTags, setSystemTags] = useState([]);
  const [tagTaxonomy, setTagTaxonomy] = useState(null);
  const [allGenres, setAllGenres] = useState([]);
  const [allCountries, setAllCountries] = useState([]);
  const [allAudios, setAllAudios] = useState([]);
  const [allPlatforms, setAllPlatforms] = useState([]);
  const [sortBy, setSortBy] = useState('seen_desc');
  const [gridCols, setGridCols] = useState(() => {
    try {
      const saved = Number(localStorage.getItem('cine_catalog_grid_columns'));
      return [5, 7, 10].includes(saved) ? saved : 5;
    } catch {
      return 5;
    }
  });
  const [isMobileCatalogViewport, setIsMobileCatalogViewport] = useState(getIsMobileCatalogViewport);
  const [pageSize, setPageSize] = useState(() =>
    getSavedCatalogPageSize(getIsMobileCatalogViewport())
  );
  const [currentPage, setCurrentPage] = useState(1);
  const catalogGridTopRef = useRef(null);

  useEffect(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return;
    const mq = window.matchMedia('(max-width: 767px)');
    const onViewportChange = (e) => {
      setIsMobileCatalogViewport(e.matches);
      setPageSize(getSavedCatalogPageSize(e.matches));
      setCurrentPage(1);
    };
    mq.addEventListener('change', onViewportChange);
    return () => mq.removeEventListener('change', onViewportChange);
  }, []);

  const handleSelectPageSize = (nextSize) => {
    setPageSize(nextSize);
    setCurrentPage(1);
    try {
      const key = isMobileCatalogViewport
        ? 'cine_catalog_page_size_mobile'
        : 'cine_catalog_page_size_desktop';
      localStorage.setItem(key, String(nextSize));
    } catch {
      // ignore storage errors
    }
  };

  const handleSelectGridCols = (cols) => {
    setGridCols(cols);
    try {
      localStorage.setItem('cine_catalog_grid_columns', String(cols));
    } catch {
      // ignore storage errors
    }
  };

  // Contagens por filme único para Tags, Gêneros, Países, Plataformas e Áudios nos dropdowns de filtros
  const { tagCounts, genreCounts, countryCounts, platformCounts, audioCounts } = useMemo(() => {
    const tCounts = {};
    const gCounts = {};
    const cCounts = {};
    const pCounts = {};
    const aCounts = {};

    allMovies.forEach((movie) => {
      new Set(movie.tags || []).forEach((tag) => {
        if (tag) tCounts[tag] = (tCounts[tag] || 0) + 1;
      });
      new Set(movie.genres || []).forEach((genre) => {
        if (genre) gCounts[genre] = (gCounts[genre] || 0) + 1;
      });
      if (movie.countries && movie.countries.length > 0) {
        new Set(movie.countries.map((c) => c.trim()).filter(Boolean)).forEach((country) => {
          cCounts[country] = (cCounts[country] || 0) + 1;
        });
      } else {
        cCounts['Desconhecido'] = (cCounts['Desconhecido'] || 0) + 1;
      }
      if (movie.platform && movie.platform.trim()) {
        const plat = movie.platform.trim();
        pCounts[plat] = (pCounts[plat] || 0) + 1;
      }
      if (movie.audio_type && movie.audio_type.trim()) {
        const aud = movie.audio_type.trim();
        aCounts[aud] = (aCounts[aud] || 0) + 1;
      }
    });

    systemTags.forEach((tag) => {
      if (tag && tCounts[tag] === undefined) {
        tCounts[tag] = 0;
      }
    });
    allPlatforms.forEach((plat) => {
      if (plat && pCounts[plat] === undefined) {
        pCounts[plat] = 0;
      }
    });

    return {
      tagCounts: tCounts,
      genreCounts: gCounts,
      countryCounts: cCounts,
      platformCounts: pCounts,
      audioCounts: aCounts,
    };
  }, [allMovies, systemTags, allPlatforms]);

  const [loading, setLoading] = useState(true);
  const [usingMock, setUsingMock] = useState(false);
  const [xpStatus, setXpStatus] = useState(null);
  const [walkOfFameScope, setWalkOfFameScope] = useState('actors');
  const [guildaSubTab, setGuildaSubTab] = useState('class');

  const handleNavigateTab = useCallback((nextTab, nextScope = null) => {
    if (nextTab === 'home') {
      if (
        ['overview', 'trophies', 'walk_of_fame', 'challenge', 'studio_boulevard', 'physical_shelf'].includes(nextScope)
      ) {
        setHomeSubTab(nextScope);
      } else if (nextScope === null) {
        // mantém sub-aba atual ou volta ao saguão se explicitamente solicitado
      }
      setActiveTab('home');
      return;
    }
    if (
      nextTab === 'trophies' ||
      nextTab === 'challenge' ||
      nextTab === 'studio_boulevard' ||
      nextTab === 'physical_shelf'
    ) {
      setHomeSubTab(nextTab);
      setActiveTab('home');
      return;
    }
    if (nextTab === 'directors_album') {
      setWalkOfFameScope('directors');
      setHomeSubTab('walk_of_fame');
      setActiveTab('home');
      return;
    }
    if (nextTab === 'walk_of_fame') {
      if (nextScope) {
        setWalkOfFameScope(
          ['directors', 'dubladores', 'composers', 'casais', 'grupos', 'recent3'].includes(nextScope)
            ? nextScope
            : 'actors'
        );
      }
      setHomeSubTab('walk_of_fame');
      setActiveTab('home');
      return;
    }
    if (nextTab === 'universes') {
      setCatalogSubTab('universes');
      setActiveTab('catalog');
      return;
    }
    if (nextTab === 'catalog') {
      if (nextScope === 'universes' || nextScope === 'movies') {
        setCatalogSubTab(nextScope);
      }
      setActiveTab('catalog');
      return;
    }
    if (nextTab === 'time_machine') {
      setRetroSubTab('time_machine');
      setActiveTab('retrospective');
      return;
    }
    if (
      nextTab === 'secret_draw' ||
      nextTab === 'chimera' ||
      nextTab === 'bingo' ||
      nextTab === 'observatory'
    ) {
      setGuildaSubTab(nextTab);
      setActiveTab('guilda');
      return;
    }
    if (nextTab === 'guilda') {
      setGuildaSubTab(
        ['class', 'secret_draw', 'chimera', 'bingo', 'observatory', 'bazaar'].includes(nextScope)
          ? nextScope
          : 'class'
      );
      setActiveTab('guilda');
      return;
    }
    if (nextTab === 'retrospective' && nextScope) {
      setRetroSubTab(
        ['future', 'time_machine', 'retro'].includes(nextScope) ? nextScope : 'retro'
      );
    }
    setActiveTab(nextTab);
  }, []);

  const unlockedTrophyIdsRef = useRef(new Set());
  const initialTrophyScanDoneRef = useRef(false);
  const xpStatusRef = useRef(null);

  const applyXpStatus = useCallback((nextXp, options = {}) => {
    if (!nextXp) return;
    xpStatusRef.current = nextXp;
    setXpStatus(nextXp);
    dispatchXpStatusUpdate(nextXp, options);
  }, []);

  useEffect(() => {
    const onExternalXpSync = (e) => {
      if (e?.detail) {
        xpStatusRef.current = e.detail;
        setXpStatus(e.detail);
      }
    };
    window.addEventListener('cine-xp-status-sync', onExternalXpSync);
    return () => window.removeEventListener('cine-xp-status-sync', onExternalXpSync);
  }, []);

  useEffect(() => {
    const checkHashTab = () => {
      const h = window.location.hash.toLowerCase();
      if (h === '#principal' || h === '#home') {
        setHomeSubTab('overview');
        setActiveTab('home');
      } else if (h === '#trofeus' || h === '#trophies') {
        setHomeSubTab('trophies');
        setActiveTab('home');
      } else if (h === '#195' || h === '#desafio195') {
        setHomeSubTab('challenge');
        setActiveTab('home');
      } else if (h === '#boulevard' || h === '#estudios') {
        setHomeSubTab('studio_boulevard');
        setActiveTab('home');
      } else if (h === '#estante' || h === '#estante-fisica' || h === '#shelf') {
        setHomeSubTab('physical_shelf');
        setActiveTab('home');
      } else if (h === '#diretores' || h === '#directors') {
        setWalkOfFameScope('directors');
        setHomeSubTab('walk_of_fame');
        setActiveTab('home');
      } else if (h === '#dubladores' || h === '#vozes') {
        setWalkOfFameScope('dubladores');
        setHomeSubTab('walk_of_fame');
        setActiveTab('home');
      } else if (h === '#compositores' || h === '#composers') {
        setWalkOfFameScope('composers');
        setHomeSubTab('walk_of_fame');
        setActiveTab('home');
      } else if (h === '#raio-x' || h === '#ultimos-filmes' || h === '#recent3') {
        setWalkOfFameScope('recent3');
        setHomeSubTab('walk_of_fame');
        setActiveTab('home');
      } else if (h === '#casais') {
        setWalkOfFameScope('casais');
        setHomeSubTab('walk_of_fame');
        setActiveTab('home');
      } else if (h === '#elencos' || h === '#grupos') {
        setWalkOfFameScope('grupos');
        setHomeSubTab('walk_of_fame');
        setActiveTab('home');
      } else if (h === '#album' || h === '#walk_of_fame') {
        setWalkOfFameScope('actors');
        setHomeSubTab('walk_of_fame');
        setActiveTab('home');
      } else if (h === '#universos' || h === '#codice') {
        setCatalogSubTab('universes');
        setActiveTab('catalog');
      } else if (h === '#catalogo') {
        setCatalogSubTab('movies');
        setActiveTab('catalog');
      } else if (h === '#maquina-do-tempo' || h === '#tempo') {
        setRetroSubTab('time_machine');
        setActiveTab('retrospective');
      } else if (h === '#guilda' || h === '#rpg' || h === '#guilda-destino') {
        setGuildaSubTab('class');
        setActiveTab('guilda');
      } else if (h === '#secret' || h === '#sessao-secreta' || h === '#secret_draw') {
        setGuildaSubTab('secret_draw');
        setActiveTab('guilda');
      } else if (h === '#chimera' || h === '#quimera' || h === '#quimera-cinefila') {
        setGuildaSubTab('chimera');
        setActiveTab('guilda');
      } else if (h === '#observatory' || h === '#observatorio' || h === '#observatorio-astral') {
        setGuildaSubTab('observatory');
        setActiveTab('guilda');
      } else if (h === '#futuro' || h === '#capsula' || h === '#capsula-futuro') {
        setRetroSubTab('future');
        setActiveTab('retrospective');
      } else if (h === '#retro' || h === '#retrospectiva') {
        setRetroSubTab('retro');
        setActiveTab('retrospective');
      }
    };
    checkHashTab();
    window.addEventListener('hashchange', checkHashTab);
    return () => window.removeEventListener('hashchange', checkHashTab);
  }, []);

  const checkTrophyUnlocks = useCallback(async (currentMovies = allMovies, forceAlerts = false, evalOptions = {}) => {
    const shouldEvaluate = Boolean(evalOptions?.shouldEvaluate);
    try {
      // 1. Leitura rápida em cache no carregamento inicial; só reavalia tudo em mutações explícitas (ex: importação)
      const res = shouldEvaluate
        ? await axios.post(`${API_BASE_URL}/trophies/evaluate`, { markNew: true })
        : await axios.get(`${API_BASE_URL}/trophies`);
      if (res.data?.success && res.data?.data) {
        const newlyUnlocked = res.data.data.newlyUnlocked || [];
        const progressedTrophies = res.data.data.progressedTrophies || [];
        if (progressedTrophies.length > 0 || newlyUnlocked.length > 0) {
          triggerTrophyBatch({
            progressed: progressedTrophies,
            unlocked: newlyUnlocked,
          });
        }
        if (newlyUnlocked.length > 0) {
          axios.post(`${API_BASE_URL}/trophies/ack-new`, {
            trophyIds: newlyUnlocked.map((x) => x.id),
          }).catch(() => {});
        }
        (res.data.data.trophies || []).forEach((t) => {
          if (t.kind === 'rank' && Array.isArray(t.ranks)) {
            t.ranks.forEach((r) => {
              if (r.is_unlocked) unlockedTrophyIdsRef.current.add(r.id);
            });
          } else if (t.is_unlocked) {
            unlockedTrophyIdsRef.current.add(t.id);
          }
        });
        initialTrophyScanDoneRef.current = true;
        if (res.data.data.xpStatus) {
          applyXpStatus(res.data.data.xpStatus, { commitBaseline: true });
          return res.data.data.xpStatus;
        }
        return null;
      }
    } catch (err) {
      console.warn('[Dashboard] Backend indisponível ao verificar troféus:', err?.message);
    }

    if (Array.isArray(currentMovies) && currentMovies.length > 0) {
      initialTrophyScanDoneRef.current = true;
      const localXp = calculateClientXpStatus(currentMovies, []);
      applyXpStatus(localXp, { commitBaseline: true });
      return localXp;
    }
    return null;
  }, [allMovies, applyXpStatus]);

  // Função para carregar todos os dados do banco
  const fetchData = async (options = { runTrophyScan: true, silent: false }) => {
    const isSilent = Boolean(options?.silent);
    if (!isSilent) {
      setLoading(true);
    }
    try {
      const [allRes, platformsRes, tagsRes] = await Promise.all([
        axios.get(`${API_BASE_URL}/movies/all`),
        axios.get(`${API_BASE_URL}/platforms/active`),
        axios.get(`${API_BASE_URL}/tags/all`).catch(() => ({ data: { data: [] } }))
      ]);

      const loadedMovies = allRes.data.data || [];
      const loadedSystemTags = (tagsRes?.data?.data || []).map((t) => t.name).filter(Boolean);
      setSystemTags(loadedSystemTags);
      if (tagsRes?.data?.taxonomy) {
        setTagTaxonomy(tagsRes.data.taxonomy);
      }
      syncRpgProgressBaseline({ movies: loadedMovies });
      setAllMovies(loadedMovies);
      setAllPlatforms((platformsRes.data.data || []).map(p => p.platform));
      setUsingMock(false);
      if (options.runTrophyScan !== false) {
        await checkTrophyUnlocks(loadedMovies);
      }
      return loadedMovies;
    } catch {
      console.warn('[Dashboard] Backend indisponível. Utilizando dados mockados de demonstração.');
      syncRpgProgressBaseline({ movies: MOCK_MOVIES });
      setAllMovies(MOCK_MOVIES);
      setAllPlatforms(['Netflix', 'My Family Cine', 'Cinema', 'Prime Video', 'Youtube', 'HBO MAX']);
      setUsingMock(true);
      if (options.runTrophyScan !== false) {
        await checkTrophyUnlocks(MOCK_MOVIES);
      }
      return MOCK_MOVIES;
    } finally {
      if (!isSilent) {
        setLoading(false);
      }
    }
  };

  // Carregar dados iniciais
  useEffect(() => {
    fetchData();
  }, []);

  useEffect(() => {
    fetchWalkOfFamePacks();
    fetchGuildReadyCounts();
    fetchFutureCapsuleReadyCount();
    fetchPhysicalShelfReadyCount();
  }, [fetchWalkOfFamePacks, fetchGuildReadyCounts, fetchFutureCapsuleReadyCount, fetchPhysicalShelfReadyCount]);

  useEffect(() => {
    const onSecretSync = () => fetchGuildReadyCounts('secret');
    const onChimeraSync = () => fetchGuildReadyCounts('chimera');
    const onBingoSync = () => fetchGuildReadyCounts('bingo');
    const onObservatorySync = () => fetchGuildReadyCounts('observatory');
    const onFutureCapsuleSync = () => fetchFutureCapsuleReadyCount();
    const onPhysicalShelfSync = (e) => {
      if (typeof e?.detail?.pendingCount === 'number') {
        setPhysicalShelfPendingCount(Number(e.detail.pendingCount || 0));
        return;
      }
      fetchPhysicalShelfReadyCount();
    };
    window.addEventListener('cine-secret-draw-sync', onSecretSync);
    window.addEventListener('cine-chimera-sync', onChimeraSync);
    window.addEventListener('cine-bingo-sync', onBingoSync);
    window.addEventListener('cine-observatory-sync', onObservatorySync);
    window.addEventListener('cine-future-capsules-sync', onFutureCapsuleSync);
    window.addEventListener('cine-physical-shelf-sync', onPhysicalShelfSync);
    return () => {
      window.removeEventListener('cine-secret-draw-sync', onSecretSync);
      window.removeEventListener('cine-chimera-sync', onChimeraSync);
      window.removeEventListener('cine-bingo-sync', onBingoSync);
      window.removeEventListener('cine-observatory-sync', onObservatorySync);
      window.removeEventListener('cine-future-capsules-sync', onFutureCapsuleSync);
      window.removeEventListener('cine-physical-shelf-sync', onPhysicalShelfSync);
    };
  }, [fetchGuildReadyCounts, fetchFutureCapsuleReadyCount, fetchPhysicalShelfReadyCount]);

  // Extrai tags, gêneros, países e áudios únicos de todos os filmes da base para os filtros
  useEffect(() => {
    if (allMovies.length > 0 || systemTags.length > 0) {
      const tagSet = new Set();
      const genreSet = new Set();
      const countrySet = new Set();
      const audioSet = new Set();

      allMovies.forEach(movie => {
        // Extrai tags
        if (movie.tags) {
          movie.tags.forEach(tag => tagSet.add(tag));
        }
        // Extrai gêneros oficiais
        if (movie.genres) {
          movie.genres.forEach(genre => genreSet.add(genre));
        }
        // Extrai países de origem
        if (movie.countries && movie.countries.length > 0) {
          movie.countries.forEach(country => countrySet.add(country.trim()));
        } else {
          countrySet.add('Desconhecido');
        }
        // Extrai tipos de áudio da planilha
        if (movie.audio_type && movie.audio_type.trim()) {
          audioSet.add(movie.audio_type.trim());
        }
      });

      // Inclui todas as tags cadastradas no sistema
      systemTags.forEach(tag => tagSet.add(tag));

      setAllTags(Array.from(tagSet).sort());
      setAllGenres(Array.from(genreSet).sort());
      setAllCountries(Array.from(countrySet).sort());
      setAllAudios(Array.from(audioSet).sort());
    }
  }, [allMovies, systemTags]);

  // Executa os filtros de busca, tags, gêneros, países, áudio e ordenação em tempo real no cliente
  useEffect(() => {
    let result = [...allMovies];

    // 1. Filtro por Busca Textual sem acentos (Título, Original, Ano, Diretor, Roteirista, Tag ou Gênero)
    if (searchQuery.trim()) {
      const query = stripAccents(searchQuery.trim());
      result = result.filter(movie => 
        stripAccents(movie.title).includes(query) ||
        stripAccents(movie.original_title).includes(query) ||
        String(movie.release_year || '').includes(query) ||
        movie.directors?.some(dir => stripAccents(dir).includes(query)) ||
        movie.writers?.some(wri => stripAccents(wri).includes(query)) ||
        movie.tags?.some(tag => stripAccents(tag).includes(query)) ||
        movie.genres?.some(genre => stripAccents(genre).includes(query))
      );
    }

    // 2. Filtro por Tags Customizadas (AND) - Deve conter TODAS as tags selecionadas
    if (selectedTags.length > 0) {
      result = result.filter(movie => 
        selectedTags.every(tag => movie.tags?.includes(tag))
      );
    }

    // 3. Filtro por Gêneros Oficiais (AND) - Deve conter TODOS os gêneros selecionados
    if (selectedGenres.length > 0) {
      result = result.filter(movie => 
        selectedGenres.every(genre => movie.genres?.includes(genre))
      );
    }

    // 4. Filtro por País de Origem (AND) - Deve conter TODOS os países selecionados
    if (selectedCountries.length > 0) {
      result = result.filter(movie => {
        if (!movie.countries || movie.countries.length === 0) {
          return selectedCountries.includes('Desconhecido') && selectedCountries.length === 1;
        }
        return selectedCountries.every(country => 
          movie.countries.some(mc => mc.trim() === country.trim())
        );
      });
    }

    // 5. Filtro por Tipo de Áudio (OR) - Pode ter qualquer um dos áudios selecionados
    if (selectedAudios.length > 0) {
      result = result.filter(movie => 
        selectedAudios.includes(movie.audio_type)
      );
    }

    // 4.6. Filtro por Visto Em / Plataforma (OR) - Pode ter qualquer uma das plataformas selecionadas
    if (selectedPlatforms.length > 0) {
      result = result.filter(movie => 
        selectedPlatforms.includes(movie.platform)
      );
    }

    // Filtro por Diretor Frequente (OR)
    if (selectedDirectors.length > 0) {
      result = result.filter(movie => {
        const directorsList = Array.isArray(movie.directors) && movie.directors.length > 0
          ? movie.directors
          : (movie.director ? [movie.director] : []);
        return directorsList.some(d => selectedDirectors.includes(d));
      });
    }

    // Filtro por Roteirista Frequente (OR)
    if (selectedWriters.length > 0) {
      result = result.filter(movie => {
        const writersList = movie.writers || [];
        return writersList.some(w => selectedWriters.includes(w));
      });
    }

    // Filtro por Estúdio Frequente (OR)
    if (selectedStudios.length > 0) {
      result = result.filter(movie => {
        const studiosList = movie.studios || [];
        return studiosList.some(s => {
          const normalized = normalizeName(s);
          return normalized && selectedStudios.includes(normalized);
        });
      });
    }

    // Filtro por Distribuidora Frequente (OR)
    if (selectedDistributors.length > 0) {
      result = result.filter(movie => {
        const dists = getDistributorsList(movie.distributor);
        return dists.some(d => selectedDistributors.includes(d));
      });
    }

    // 5.7. Filtro por Premiações do Oscar
    if (oscarFilter === 'wins') {
      result = result.filter(movie => (Number(movie.oscar_wins) || 0) > 0);
    } else if (oscarFilter === 'nominations') {
      result = result.filter(movie => (Number(movie.oscar_nominations) || 0) > 0);
    }

    // 6. Ordenação Dinâmica
    result.sort((a, b) => {
      if (sortBy === 'title') {
        return (a.title || '').localeCompare(b.title || '', 'pt');
      }
      if (sortBy === 'user_rating') {
        const ratingA = Number(a.user_rating) || 0;
        const ratingB = Number(b.user_rating) || 0;
        return ratingB - ratingA;
      }
      if (sortBy === 'imdb_rating') {
        const ratingA = Number(a.imdb_rating) || 0;
        const ratingB = Number(b.imdb_rating) || 0;
        return ratingB - ratingA;
      }
      if (sortBy === 'metacritic') {
        const scoreA = Number(a.metacritic_score) || 0;
        const scoreB = Number(b.metacritic_score) || 0;
        return scoreB - scoreA;
      }
      if (sortBy === 'runtime_desc') {
        const rA = Number(a.runtime) || 0;
        const rB = Number(b.runtime) || 0;
        return rB - rA;
      }
      if (sortBy === 'runtime_asc') {
        const rA = Number(a.runtime) || 999999;
        const rB = Number(b.runtime) || 999999;
        return rA - rB;
      }
      if (sortBy === 'release_desc') {
        const yA = Number(a.release_year) || 0;
        const yB = Number(b.release_year) || 0;
        return yB - yA;
      }
      if (sortBy === 'release_asc') {
        const yA = Number(a.release_year) || 9999;
        const yB = Number(b.release_year) || 9999;
        return yA - yB;
      }
      if (sortBy === 'seen_desc') {
        const yrA = Number(a.year_seen) || 0;
        const yrB = Number(b.year_seen) || 0;
        if (yrB !== yrA) return yrB - yrA;
        const moA = Number(a.month_seen) || 0;
        const moB = Number(b.month_seen) || 0;
        if (moB !== moA) return moB - moA;
        const dateA = a.watched_at ? new Date(a.watched_at).getTime() : 0;
        const dateB = b.watched_at ? new Date(b.watched_at).getTime() : 0;
        if (dateB !== dateA) return dateB - dateA;
        return (Number(b.id) || 0) - (Number(a.id) || 0);
      }
      if (sortBy === 'seen_asc') {
        const yrA = Number(a.year_seen) || 9999;
        const yrB = Number(b.year_seen) || 9999;
        if (yrA !== yrB) return yrA - yrB;
        const moA = Number(a.month_seen) || 13;
        const moB = Number(b.month_seen) || 13;
        if (moA !== moB) return moA - moB;
        return (Number(a.id) || 0) - (Number(b.id) || 0);
      }
      if (sortBy === 'vistos') {
        const votesA = typeof a.vote_count === 'string' ? parseInt(a.vote_count.replace(/,/g, ''), 10) : (a.vote_count || 0);
        const votesB = typeof b.vote_count === 'string' ? parseInt(b.vote_count.replace(/,/g, ''), 10) : (b.vote_count || 0);
        return votesB - votesA;
      }
      // Ordenação por Data de Cadastro no Banco (watched_at decrescente)
      const dateA = a.watched_at ? new Date(a.watched_at).getTime() : 0;
      const dateB = b.watched_at ? new Date(b.watched_at).getTime() : 0;
      if (dateB !== dateA) return dateB - dateA;
      return (Number(b.id) || 0) - (Number(a.id) || 0);
    });

    setFilteredMovies(result);
    setCurrentPage(1);
  }, [searchQuery, selectedTags, selectedGenres, selectedCountries, selectedAudios, selectedPlatforms, selectedDirectors, selectedWriters, selectedStudios, selectedDistributors, oscarFilter, sortBy, allMovies]);

  const effectivePageLimit = pageSize === 'all' ? null : Number(pageSize);
  const totalFilteredCount = filteredMovies.length;
  const totalPages = effectivePageLimit
    ? Math.max(1, Math.ceil(totalFilteredCount / effectivePageLimit))
    : 1;
  const safeCurrentPage = Math.min(Math.max(1, currentPage), totalPages);
  const pageRangeStart =
    totalFilteredCount === 0
      ? 0
      : effectivePageLimit
        ? (safeCurrentPage - 1) * effectivePageLimit + 1
        : 1;
  const pageRangeEnd = effectivePageLimit
    ? Math.min(safeCurrentPage * effectivePageLimit, totalFilteredCount)
    : totalFilteredCount;

  const displayedMovies = useMemo(() => {
    if (!effectivePageLimit) return filteredMovies;
    const startIdx = (safeCurrentPage - 1) * effectivePageLimit;
    return filteredMovies.slice(startIdx, startIdx + effectivePageLimit);
  }, [filteredMovies, effectivePageLimit, safeCurrentPage]);

  const visiblePageNumbers = useMemo(
    () => buildVisiblePageNumbers(safeCurrentPage, totalPages),
    [safeCurrentPage, totalPages]
  );

  const handleGoToPage = (targetPage) => {
    const clamped = Math.max(1, Math.min(totalPages, targetPage));
    setCurrentPage(clamped);
    if (catalogGridTopRef.current) {
      catalogGridTopRef.current.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  };

  // Alterna tag no filtro
  const toggleTag = (tag) => {
    setSelectedTags(prev => 
      prev.includes(tag) 
        ? prev.filter(t => t !== tag) 
        : [...prev, tag]
    );
  };

  const toggleGenre = (genre) => {
    setSelectedGenres(prev => 
      prev.includes(genre) 
        ? prev.filter(g => g !== genre) 
        : [...prev, genre]
    );
  };

  const toggleCountry = (country) => {
    setSelectedCountries(prev => 
      prev.includes(country) 
        ? prev.filter(c => c !== country) 
        : [...prev, country]
    );
  };

  const toggleAudio = (audio) => {
    setSelectedAudios(prev => 
      prev.includes(audio) 
        ? prev.filter(a => a !== audio) 
        : [...prev, audio]
    );
  };

  const togglePlatform = (platform) => {
    setSelectedPlatforms(prev => 
      prev.includes(platform) 
        ? prev.filter(p => p !== platform) 
        : [...prev, platform]
    );
  };

  const toggleDirector = (director) => {
    setSelectedDirectors(prev => 
      prev.includes(director) 
        ? prev.filter(d => d !== director) 
        : [...prev, director]
    );
  };

  const toggleWriter = (writer) => {
    setSelectedWriters(prev => 
      prev.includes(writer) 
        ? prev.filter(w => w !== writer) 
        : [...prev, writer]
    );
  };

  const toggleStudio = (studio) => {
    setSelectedStudios(prev => 
      prev.includes(studio) 
        ? prev.filter(s => s !== studio) 
        : [...prev, studio]
    );
  };

  const toggleDistributor = (distributor) => {
    setSelectedDistributors(prev => 
      prev.includes(distributor) 
        ? prev.filter(d => d !== distributor) 
        : [...prev, distributor]
    );
  };

  // Limpa apenas uma categoria de filtro específica
  const clearCategory = (categoryKey) => {
    switch (categoryKey) {
      case 'tags': setSelectedTags([]); break;
      case 'genres': setSelectedGenres([]); break;
      case 'countries': setSelectedCountries([]); break;
      case 'directors': setSelectedDirectors([]); break;
      case 'writers': setSelectedWriters([]); break;
      case 'studios': setSelectedStudios([]); break;
      case 'distributors': setSelectedDistributors([]); break;
      case 'platforms': setSelectedPlatforms([]); break;
      case 'audios': setSelectedAudios([]); break;
      case 'oscar': setOscarFilter(null); break;
      default: break;
    }
  };

  // Limpa todos os filtros ativos
  const clearFilters = () => {
    setSearchQuery('');
    setSelectedTags([]);
    setSelectedGenres([]);
    setSelectedCountries([]);
    setSelectedAudios([]);
    setSelectedPlatforms([]);
    setSelectedDirectors([]);
    setSelectedWriters([]);
    setSelectedStudios([]);
    setSelectedDistributors([]);
    setOscarFilter(null);
  };

  const hasActiveFilters =
    searchQuery.trim() !== '' ||
    selectedTags.length > 0 ||
    selectedGenres.length > 0 ||
    selectedCountries.length > 0 ||
    selectedAudios.length > 0 ||
    selectedPlatforms.length > 0 ||
    selectedDirectors.length > 0 ||
    selectedWriters.length > 0 ||
    selectedStudios.length > 0 ||
    selectedDistributors.length > 0 ||
    oscarFilter !== null;

  const handleDeleteMovie = async (movieId) => {
    try {
      await axios.delete(`${API_BASE_URL}/movies/${movieId}`);
      console.log(`[Dashboard] Filme ${movieId} deletado com sucesso.`);
      await fetchData(); // Recarrega os dados do banco após a exclusão
      await fetchWalkOfFamePacks();
    } catch (err) {
      console.error('[Dashboard] Erro ao excluir filme:', err);
      alert('Erro ao excluir filme do banco de dados.');
    }
  };

  const [apiRefreshJob, setApiRefreshJob] = useState(null);
  const apiRefreshPollRef = useRef(null);

  useEffect(() => {
    return () => {
      if (apiRefreshPollRef.current) {
        clearInterval(apiRefreshPollRef.current);
      }
    };
  }, []);

  // Aplica atualização seletiva de métricas no estado local sem sobrescrever campos manuais
  const handleApplyApiRefreshPayload = useCallback(
    (payload) => {
      if (!payload?.success || !payload?.movieId || !payload?.metrics) return;
      const m = payload.metrics;
      setAllMovies((prev) =>
        prev.map((item) =>
          (item.movie_id || item.id) === payload.movieId
            ? {
                ...item,
                imdb_rating: m.imdb_rating,
                metacritic_score: m.metacritic_score,
                rotten_tomatoes_score: m.rotten_tomatoes_score,
                vote_count: m.vote_count,
                oscar_wins: m.oscar_wins,
                oscar_nominations: m.oscar_nominations,
              }
            : item
        )
      );

      const newlyUnlocked = payload.newlyUnlocked || [];
      const progressedTrophies = payload.progressedTrophies || [];
      if (progressedTrophies.length > 0 || newlyUnlocked.length > 0) {
        triggerTrophyBatch({
          progressed: progressedTrophies,
          unlocked: newlyUnlocked,
        });
      }
      if (Array.isArray(newlyUnlocked) && newlyUnlocked.length > 0) {
        axios
          .post(`${API_BASE_URL}/trophies/ack-new`, {
            trophyIds: newlyUnlocked.map((x) => x.id),
          })
          .catch(() => {});
      }
      if (Array.isArray(payload.timeMachineUnlocks) && payload.timeMachineUnlocks.length > 0) {
        triggerTimeMachineUnlock(payload.timeMachineUnlocks);
      }
      if (payload.xpGain && payload.xpGain.gainedXp > 0) {
        triggerXPGainToast(payload.xpGain, payload.xpStatus);
      } else if (payload.xpStatus) {
        applyXpStatus(payload.xpStatus, { commitBaseline: true });
      }
    },
    [applyXpStatus]
  );

  // Acionado no Catálogo: atualiza em lote TODOS os filmes do catálogo (APENAS notas externas, votos/visualizações e Oscars)
  const handleStartCatalogApiRefresh = useCallback(async () => {
    if (apiRefreshJob?.status === 'running') return;
    try {
      const startRes = await axios.post(`${API_BASE_URL}/movies/refresh-all-api-metrics/start`);
      if (!startRes.data?.success) {
        throw new Error(startRes.data?.error || 'Falha ao iniciar atualização.');
      }
      const { jobId, total } = startRes.data;
      setApiRefreshJob({
        jobId,
        status: 'running',
        total,
        processed: 0,
        updatedCount: 0,
        unchangedCount: 0,
        errorCount: 0,
        currentTitle: '',
      });

      if (apiRefreshPollRef.current) clearInterval(apiRefreshPollRef.current);

      apiRefreshPollRef.current = setInterval(async () => {
        try {
          const statusRes = await axios.get(`${API_BASE_URL}/movies/refresh-all-api-metrics/status/${jobId}`);
          const job = statusRes.data?.data;
          if (!job) return;
          setApiRefreshJob(job);

          if (job.status !== 'running') {
            clearInterval(apiRefreshPollRef.current);
            apiRefreshPollRef.current = null;
            setApiRefreshJob(null);

            // Aplica apenas as métricas atualizadas em memória sem perder filtros ou scroll
            if (Array.isArray(job.updatedMovies) && job.updatedMovies.length > 0) {
              const updatesById = new Map(job.updatedMovies.map((u) => [u.movieId, u.metrics]));
              setAllMovies((prev) =>
                prev.map((item) => {
                  const m = updatesById.get(item.movie_id || item.id);
                  return m
                    ? {
                        ...item,
                        imdb_rating: m.imdb_rating,
                        metacritic_score: m.metacritic_score,
                        rotten_tomatoes_score: m.rotten_tomatoes_score,
                        vote_count: m.vote_count,
                        oscar_wins: m.oscar_wins,
                        oscar_nominations: m.oscar_nominations,
                      }
                    : item;
                })
              );
            }

            const te = job.trophyEvaluation;
            if (te) {
              const newlyUnlocked = te.newlyUnlocked || [];
              const progressedTrophies = te.progressedTrophies || [];
              if (progressedTrophies.length > 0 || newlyUnlocked.length > 0) {
                triggerTrophyBatch({ progressed: progressedTrophies, unlocked: newlyUnlocked });
              }
              if (newlyUnlocked.length > 0) {
                axios
                  .post(`${API_BASE_URL}/trophies/ack-new`, {
                    trophyIds: newlyUnlocked.map((x) => x.id),
                  })
                  .catch(() => {});
              }
              if (Array.isArray(te.timeMachineUnlocks) && te.timeMachineUnlocks.length > 0) {
                triggerTimeMachineUnlock(te.timeMachineUnlocks);
              }
              if (te.xpGain && te.xpGain.gainedXp > 0) {
                triggerXPGainToast(te.xpGain, te.xpStatus);
              } else if (te.xpStatus) {
                applyXpStatus(te.xpStatus, { commitBaseline: true });
              }
            }

            triggerApiRefreshToast({
              isBatch: true,
              ...job,
            });
          }
        } catch (pollErr) {
          console.error('[Dashboard] Erro no polling de atualização da API:', pollErr);
        }
      }, 450);
    } catch (err) {
      console.error('[Dashboard] Erro ao iniciar atualização global da API:', err);
      triggerApiRefreshToast({
        title: 'Atualização Global do Catálogo',
        error: err.response?.data?.error || err.message,
      });
    }
  }, [apiRefreshJob?.status, applyXpStatus]);

  const handleCancelCatalogApiRefresh = useCallback(async () => {
    if (!apiRefreshJob?.jobId) return;
    try {
      await axios.post(`${API_BASE_URL}/movies/refresh-all-api-metrics/cancel/${apiRefreshJob.jobId}`);
    } catch {
      // ignore cancel errors
    }
  }, [apiRefreshJob?.jobId]);

  return (
    <div className="flex flex-col min-h-screen bg-zinc-950 text-zinc-100 font-sans">
      
      {/* Barra Superior Fixa com Busca, Abas, Ficha RPG e Filtros em Dropdowns */}
      <TopNavbar
        searchQuery={searchQuery}
        setSearchQuery={setSearchQuery}
        
        selectedTags={selectedTags}
        toggleTag={toggleTag}
        allTags={allTags}
        
        selectedGenres={selectedGenres}
        toggleGenre={toggleGenre}
        allGenres={allGenres}
        
        selectedCountries={selectedCountries}
        toggleCountry={toggleCountry}
        allCountries={allCountries}

        selectedDirectors={selectedDirectors}
        toggleDirector={toggleDirector}
        frequentDirectors={frequentDirectors}

        selectedWriters={selectedWriters}
        toggleWriter={toggleWriter}
        frequentWriters={frequentWriters}

        selectedStudios={selectedStudios}
        toggleStudio={toggleStudio}
        frequentStudios={frequentStudios}

        selectedDistributors={selectedDistributors}
        toggleDistributor={toggleDistributor}
        frequentDistributors={frequentDistributors}

        selectedPlatforms={selectedPlatforms}
        togglePlatform={togglePlatform}
        allPlatforms={allPlatforms}

        oscarFilter={oscarFilter}
        setOscarFilter={setOscarFilter}
        
        selectedAudios={selectedAudios}
        toggleAudio={toggleAudio}
        allAudios={allAudios}
        
        clearCategory={clearCategory}
        clearFilters={clearFilters}
        onAddMovie={() => {
          setEditingMovie(null);
          setInitialReleaseYear('');
          setInitialTmdbId(null);
          setReviewSearchQuery('');
          setIsFormOpen(true);
        }}
        onOpenImport={() => setIsImportOpen(true)}
        activeTab={activeTab}
        catalogSubTab={catalogSubTab}
        setActiveTab={handleNavigateTab}
        movies={allMovies}
        xpStatus={xpStatus}
        tagCounts={tagCounts}
        genreCounts={genreCounts}
        countryCounts={countryCounts}
        directorCounts={directorCounts}
        writerCounts={writerCounts}
        studioCounts={studioCounts}
        distributorCounts={distributorCounts}
        platformCounts={platformCounts}
        audioCounts={audioCounts}
        walkOfFamePackCount={walkOfFamePacks.length}
        chimeraReadyCount={chimeraReadyCount}
        guildReadyCount={secretReadyCount + chimeraReadyCount + bingoReadyCount + observatoryReadyCount}
        futureCapsuleReadyCount={futureCapsuleReadyCount}
        futureCapsuleAlertCount={futureCapsuleAlertCount}
        physicalShelfPendingCount={physicalShelfPendingCount}
        onLockApp={onLockApp}
      />

      {/* Painel Central e Conteúdo da Grelha em Largura Total */}
      <main className="flex-1 w-full flex flex-col gap-5 sm:gap-8 px-3 sm:px-6 lg:px-10 py-4 sm:py-6 lg:py-8">
        
        {/* Banner informativo de Mocks se o backend não estiver no ar */}
        {usingMock && (
          <div className="flex items-center gap-3 bg-amber-500/10 border border-amber-500/20 px-4 py-3 rounded-xl text-amber-400 text-xs font-semibold">
            <AlertTriangle className="w-5 h-5 text-amber-500 shrink-0" />
            <span>
              <strong>Modo de Demonstração Ativo:</strong> Conexão com o backend indisponível. Exibindo dados locais extraídos da sua planilha para demonstração visual das interações.
            </span>
          </div>
        )}

        {loading ? (
          <div className="flex-grow min-h-[60vh] flex flex-col items-center justify-center gap-4">
            <RefreshCw className="w-8 h-8 text-amber-500 animate-spin" />
            <span className="text-zinc-500 text-sm font-semibold tracking-wider uppercase">Carregando Catálogo...</span>
          </div>
        ) : activeTab === 'home' ||
          activeTab === 'analytics' ||
          activeTab === 'retrospective' ||
          activeTab === 'guilda' ? (
          <Suspense
            fallback={
              <div className="flex-grow min-h-[55vh] flex flex-col items-center justify-center gap-3">
                <RefreshCw className="w-7 h-7 text-amber-400 animate-spin" />
                <span className="text-zinc-500 text-xs font-black uppercase tracking-widest">
                  Carregando módulo...
                </span>
              </div>
            }
          >
            {activeTab === 'home' ? (
              <PrincipalPage
                movies={allMovies}
                xpStatus={xpStatus}
                activeSubTab={homeSubTab}
                onSubTabChange={setHomeSubTab}
                onNavigateTab={handleNavigateTab}
                onAddMovie={() => {
                  setEditingMovie(null);
                  setInitialReleaseYear('');
                  setInitialTmdbId(null);
                  setReviewSearchQuery('');
                  setIsFormOpen(true);
                }}
                onOpenMovieFormPrefilled={(item) => {
                  setEditingMovie(null);
                  setActiveSecretDrawCard(item?.secretDrawCardPayload || null);
                  setInitialReleaseYear(item?.releaseYear ? String(item.releaseYear) : '');
                  setInitialTmdbId(item?.tmdbId ? Number(item.tmdbId) : null);
                  setReviewSearchQuery(item?.tmdbId ? '' : item?.originalTitle || item?.title || '');
                  setIsFormOpen(true);
                }}
                onEditCatalogMovie={(item) => {
                  const found =
                    allMovies.find((m) => Number(m.movie_id) === Number(item?.movieId)) ||
                    item?.catalogMovieRaw ||
                    null;
                  if (!found) return;
                  setEditingMovie(found);
                  setReviewSearchQuery('');
                  setIsFormOpen(true);
                }}
                walkOfFameRefreshKey={walkOfFameRefreshKey}
                walkOfFameScope={walkOfFameScope}
                onWalkOfFameScopeChange={setWalkOfFameScope}
                onWalkOfFamePacksChanged={handleWalkOfFamePacksChanged}
                walkOfFamePackCount={walkOfFamePacks.length}
                guildReadyCount={secretReadyCount + chimeraReadyCount + bingoReadyCount + observatoryReadyCount}
                futureCapsuleReadyCount={futureCapsuleReadyCount}
                futureCapsuleAlertCount={futureCapsuleAlertCount}
                physicalShelfPendingCount={physicalShelfPendingCount}
                onOpenAddMovieForCountry={(_countryName, wishTitle) => {
                  setEditingMovie(null);
                  setInitialReleaseYear('');
                  setInitialTmdbId(null);
                  setReviewSearchQuery(wishTitle || '');
                  setIsFormOpen(true);
                }}
                onOpenAddMovieForStar={(title, year) => {
                  setEditingMovie(null);
                  setInitialReleaseYear(year ? String(year) : '');
                  setInitialTmdbId(null);
                  setReviewSearchQuery(title || '');
                  setIsFormOpen(true);
                }}
              />
            ) : activeTab === 'analytics' ? (
              <AnalyticsDashboard
                movies={allMovies}
                xpStatus={xpStatus}
                onNavigateTab={handleNavigateTab}
              />
            ) : activeTab === 'retrospective' ? (
              <RetrospectivePage
                movies={allMovies}
                initialSubTab={retroSubTab}
                onSubTabChange={setRetroSubTab}
                futureCapsuleReadyCount={futureCapsuleReadyCount}
                onFutureCapsuleReadyCountChange={setFutureCapsuleReadyCount}
                futureCapsuleAlertCount={futureCapsuleAlertCount}
                onFutureCapsuleAlertCountChange={setFutureCapsuleAlertCount}
                navbarSearchQuery={searchQuery}
                onOpenAddMovieForYear={(yearNumber, wishTitle) => {
                  setEditingMovie(null);
                  setInitialReleaseYear(yearNumber ? String(yearNumber) : '');
                  setInitialTmdbId(null);
                  setReviewSearchQuery(wishTitle || '');
                  setIsFormOpen(true);
                }}
                onOpenAddMovieFromCapsule={(capsule) => {
                  setEditingMovie(null);
                  setInitialReleaseYear(capsule?.releaseYear ? String(capsule.releaseYear) : '');
                  setInitialTmdbId(capsule?.tmdbId ? Number(capsule.tmdbId) : null);
                  setReviewSearchQuery(capsule?.tmdbId ? '' : capsule?.title || '');
                  setIsFormOpen(true);
                }}
              />
            ) : (
              <GuildaDestinoPage
                movies={allMovies}
                xpStatus={xpStatus}
                initialSubTab={guildaSubTab}
                onSubTabChange={setGuildaSubTab}
                secretDrawRefreshKey={secretDrawRefreshKey}
                secretReadyCount={secretReadyCount}
                onSecretReadyCountChange={setSecretReadyCount}
                chimeraReadyCount={chimeraReadyCount}
                onChimeraReadyCountChange={setChimeraReadyCount}
                bingoReadyCount={bingoReadyCount}
                onBingoReadyCountChange={setBingoReadyCount}
                observatoryReadyCount={observatoryReadyCount}
                onObservatoryReadyCountChange={setObservatoryReadyCount}
                onRefreshGuildCounts={fetchGuildReadyCounts}
                onXpStatusChange={(nextXp) => {
                  if (nextXp) applyXpStatus(nextXp);
                }}
                onOpenAddMovieForSecretCard={(card) => {
                  setEditingMovie(null);
                  setActiveSecretDrawCard(card || null);
                  const relY = card?.resolved?.releaseYear || card?.planilha?.parsedYear;
                  setInitialReleaseYear(relY ? String(relY) : '');
                  setInitialTmdbId(card?.resolved?.tmdbId || null);
                  setReviewSearchQuery(card?.resolved?.title || card?.planilha?.cleanedTitle || '');
                  setIsFormOpen(true);
                }}
                onOpenAddMovieForChimera={(sug) => {
                  setEditingMovie(null);
                  setActiveSecretDrawCard(null);
                  const relY = sug?.releaseYear;
                  setInitialReleaseYear(relY ? String(relY) : '');
                  setInitialTmdbId(sug?.tmdbId || null);
                  setReviewSearchQuery(sug?.title || sug?.originalTitle || '');
                  setIsFormOpen(true);
                }}
                onOpenAddMovieForObservatory={(star) => {
                  setEditingMovie(null);
                  setActiveSecretDrawCard(null);
                  const relY = star?.year;
                  setInitialReleaseYear(relY ? String(relY) : '');
                  setInitialTmdbId(null);
                  setReviewSearchQuery(star?.originalTitle || star?.title || '');
                  setIsFormOpen(true);
                }}
              />
            )}
          </Suspense>
        ) : (
          <div className="flex flex-col gap-5">
            {/* Alternador de Visão dentro de Catálogo: Filmes vs Códice dos Universos */}
            <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-white/10 bg-zinc-950/90 p-2 shadow-lg">
              <div className="flex items-center gap-1.5 flex-wrap">
                <button
                  type="button"
                  onClick={() => setCatalogSubTab('movies')}
                  className={`px-4 py-2 rounded-xl border text-xs font-black uppercase tracking-wider transition cursor-pointer inline-flex items-center gap-2 ${
                    catalogSubTab === 'movies'
                      ? 'border-amber-400/75 bg-amber-500 text-slate-950 shadow-md shadow-amber-500/20'
                      : 'border-zinc-800 bg-zinc-900/70 text-zinc-400 hover:text-zinc-200'
                  }`}
                >
                  <span>🎥 Filmes ({allMovies.length})</span>
                </button>
                <button
                  type="button"
                  onClick={() => setCatalogSubTab('universes')}
                  className={`px-4 py-2 rounded-xl border text-xs font-black uppercase tracking-wider transition cursor-pointer inline-flex items-center gap-2 ${
                    catalogSubTab === 'universes'
                      ? 'border-indigo-400/75 bg-indigo-400 text-slate-950 shadow-md shadow-indigo-400/25'
                      : 'border-zinc-800 bg-zinc-900/70 text-indigo-300/90 hover:text-indigo-200 hover:bg-indigo-500/10'
                  }`}
                >
                  <span>🌌 Códice dos Universos</span>
                </button>
              </div>
              <span className="text-[10.5px] font-mono text-zinc-500 px-2 hidden sm:inline">
                Catálogo • Filmes &amp; Sagas Conectadas
              </span>
            </div>

            {catalogSubTab === 'universes' ? (
              <Suspense
                fallback={
                  <div className="min-h-[50vh] flex flex-col items-center justify-center gap-3">
                    <RefreshCw className="w-7 h-7 text-indigo-400 animate-spin" />
                    <span className="text-zinc-500 text-xs font-black uppercase tracking-widest">
                      Carregando Códice dos Universos...
                    </span>
                  </div>
                }
              >
                <UniverseCodexPage
                  navbarSearchQuery={searchQuery}
                  onOpenAddMovieForUniverse={(movieTitle, releaseYear) => {
                    setEditingMovie(null);
                    setInitialReleaseYear(releaseYear ? String(releaseYear) : '');
                    setInitialTmdbId(null);
                    setReviewSearchQuery(movieTitle || '');
                    setIsFormOpen(true);
                  }}
                />
              </Suspense>
            ) : (
              /* Grelha Dinâmica Principal (Resultados de Busca / Todos os Filmes - 5 por linha no Desktop) */
              <div ref={catalogGridTopRef} className="flex flex-col gap-6 scroll-mt-24">
            <div className="flex flex-col xl:flex-row xl:items-center justify-between border-b border-zinc-800/80 pb-4 px-1 gap-3">
              <div className="flex flex-wrap items-center gap-2.5 shrink-0 min-w-0">
                <Film className="w-5 h-5 text-amber-400 shrink-0" />
                <h2 className="text-base sm:text-xl font-black uppercase tracking-widest text-zinc-100 whitespace-nowrap">
                  {hasActiveFilters ? 'Resultados do Filtro' : 'Seu Catálogo Completo'}
                </h2>
                <span className="text-[11px] font-bold text-zinc-400 uppercase tracking-wider whitespace-nowrap bg-zinc-900/90 border border-zinc-800 px-2 py-0.5 rounded-md">
                  {effectivePageLimit && totalFilteredCount > effectivePageLimit
                    ? `${pageRangeStart}–${pageRangeEnd} / ${totalFilteredCount}`
                    : `${totalFilteredCount} ${totalFilteredCount === 1 ? 'filme' : 'filmes'}`}
                </span>
              </div>

              <div className="flex flex-wrap items-center gap-2 xl:justify-end">
                {/* Botão Global de Atualização Segura da API (Todos os Filmes do Catálogo) */}
                {!usingMock && (
                  <button
                    type="button"
                    disabled={apiRefreshJob?.status === 'running'}
                    onClick={handleStartCatalogApiRefresh}
                    className="flex items-center gap-1.5 bg-cyan-500/12 hover:bg-cyan-500/22 border border-cyan-500/40 hover:border-cyan-400/70 text-cyan-300 hover:text-cyan-200 px-2.5 py-1.5 rounded-lg text-[11px] font-black uppercase tracking-wider transition-all cursor-pointer disabled:opacity-60 whitespace-nowrap shrink-0"
                    title="Atualiza em lote APENAS notas externas (IMDb, Metacritic, Rotten Tomatoes), votos e Oscars de todos os filmes do catálogo, preservando todos os seus dados pessoais."
                  >
                    <RefreshCw className={`w-3.5 h-3.5 ${apiRefreshJob?.status === 'running' ? 'animate-spin' : ''}`} />
                    <span>
                      {apiRefreshJob?.status === 'running'
                        ? `Atualizando API (${apiRefreshJob.processed}/${apiRefreshJob.total})...`
                        : 'Atualizar Dados da API'}
                    </span>
                  </button>
                )}

                {/* Seletor de Exibição em Grade (5 / 7 / 10 por linha) */}
                <div
                  className="flex items-center gap-1.5 bg-zinc-900 border border-zinc-800/80 rounded-lg px-2.5 py-1 text-xs font-semibold text-zinc-300 shrink-0"
                  title="Quantidade de cards por linha no catálogo"
                >
                  <span className="text-zinc-500 text-[11px]">Colunas:</span>
                  <div className="flex items-center gap-1">
                    {[5, 7, 10].map((cols) => (
                      <button
                        key={cols}
                        type="button"
                        onClick={() => handleSelectGridCols(cols)}
                        className={`px-2 py-0.5 rounded font-black text-[11px] transition-all cursor-pointer ${
                          gridCols === cols
                            ? 'bg-amber-500 text-slate-950 shadow-sm'
                            : 'bg-zinc-950/60 text-zinc-400 hover:text-zinc-100 hover:bg-zinc-800'
                        }`}
                      >
                        {cols}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Seletor de Quantidade por Página (Mobile inicia em 50, Desktop em Todos) */}
                <div
                  className="flex items-center gap-1.5 bg-zinc-900 border border-zinc-800/80 rounded-lg px-2.5 py-1 text-xs font-semibold text-zinc-300 shrink-0"
                  title="Quantidade de cards renderizados por página (no celular inicia em 50; no computador exibe Todos)"
                >
                  <span className="text-zinc-500 text-[11px]">Mostrar:</span>
                  <div className="flex items-center gap-1">
                    {[50, 100, 'all'].map((opt) => {
                      const isSelected = pageSize === opt;
                      return (
                        <button
                          key={String(opt)}
                          type="button"
                          onClick={() => handleSelectPageSize(opt)}
                          className={`px-2 py-0.5 rounded font-black text-[11px] transition-all cursor-pointer ${
                            isSelected
                              ? 'bg-amber-500 text-slate-950 shadow-sm'
                              : 'bg-zinc-950/60 text-zinc-400 hover:text-zinc-100 hover:bg-zinc-800'
                          }`}
                        >
                          {opt === 'all' ? 'Todos' : opt}
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Seletor de Ordenação */}
                <div className="flex items-center gap-1.5 bg-zinc-900 border border-zinc-800/80 rounded-lg px-2.5 py-1.5 text-[11px] font-semibold text-zinc-300 shrink-0">
                  <span className="text-zinc-500">Ordenar:</span>
                  <select
                    value={sortBy}
                    onChange={(e) => setSortBy(e.target.value)}
                    className="bg-transparent border-none text-zinc-200 focus:outline-none cursor-pointer font-bold pr-1"
                  >
                    <option value="seen_desc" className="bg-zinc-950">Vistos Recentemente (Ano/Mês)</option>
                    <option value="seen_asc" className="bg-zinc-950">Vistos há Mais Tempo (Ano/Mês)</option>
                    <option value="date" className="bg-zinc-950">Adicionados Recentemente (Cadastro)</option>
                    <option value="user_rating" className="bg-zinc-950">Minha Nota</option>
                    <option value="imdb_rating" className="bg-zinc-950">Nota IMDb</option>
                    <option value="metacritic" className="bg-zinc-950">Nota Metacritic</option>
                    <option value="vistos" className="bg-zinc-950">Mais Vistos / Populares</option>
                    <option value="title" className="bg-zinc-950">Ordem Alfabética (A-Z)</option>
                    <option value="runtime_desc" className="bg-zinc-950">Duração: Mais Longos</option>
                    <option value="runtime_asc" className="bg-zinc-950">Duração: Mais Curtos</option>
                    <option value="release_desc" className="bg-zinc-950">Lançamento: Mais Novos</option>
                    <option value="release_asc" className="bg-zinc-950">Lançamento: Clássicos</option>
                  </select>
                </div>
              </div>
            </div>

            {/* Banner de Progresso ao Vivo durante Atualização Global na API */}
            {apiRefreshJob?.status === 'running' && (
              <div className="bg-zinc-900/90 border border-cyan-500/35 rounded-2xl p-4 flex flex-col gap-2.5 shadow-xl">
                <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                  <div className="flex items-center gap-2 font-bold text-cyan-300">
                    <RefreshCw className="w-4 h-4 animate-spin shrink-0" />
                    <span>
                      Sincronizando notas externas, votos e Oscars do catálogo...{' '}
                      <span className="text-zinc-200 font-mono">
                        ({apiRefreshJob.processed}/{apiRefreshJob.total})
                      </span>
                    </span>
                  </div>
                  <div className="flex items-center gap-3">
                    {apiRefreshJob.updatedCount > 0 && (
                      <span className="text-[11px] font-bold text-emerald-400">
                        {apiRefreshJob.updatedCount} atualizado{apiRefreshJob.updatedCount === 1 ? '' : 's'}
                      </span>
                    )}
                    <button
                      type="button"
                      onClick={handleCancelCatalogApiRefresh}
                      className="text-[11px] font-bold uppercase tracking-wider text-rose-400 hover:text-rose-300 bg-rose-500/10 border border-rose-500/30 px-2.5 py-1 rounded-lg transition-colors cursor-pointer"
                    >
                      Cancelar
                    </button>
                  </div>
                </div>
                <div className="w-full h-2 bg-zinc-950 rounded-full overflow-hidden border border-zinc-800">
                  <div
                    className="h-full bg-gradient-to-r from-cyan-500 to-emerald-400 transition-all duration-300"
                    style={{
                      width: `${apiRefreshJob.total > 0 ? Math.min(100, Math.round((apiRefreshJob.processed / apiRefreshJob.total) * 100)) : 0}%`,
                    }}
                  />
                </div>
                {apiRefreshJob.currentTitle && (
                  <span className="text-[10px] font-mono text-zinc-400 truncate">
                    Verificando agora: {apiRefreshJob.currentTitle}
                  </span>
                )}
              </div>
            )}

            {filteredMovies.length === 0 ? (
              <div className="h-60 flex flex-col items-center justify-center border border-zinc-800/50 border-dashed rounded-2xl gap-3">
                <span className="text-zinc-600 text-sm font-bold uppercase tracking-wider">Nenhum filme corresponde aos filtros.</span>
                <button 
                  onClick={clearFilters}
                  className="text-xs font-bold bg-amber-500 hover:bg-amber-600 text-slate-950 px-4 py-2 rounded-lg transition-all duration-300 cursor-pointer"
                >
                  Resetar Filtros
                </button>
              </div>
            ) : (
              <>
                <div
                  className={
                    gridCols === 10
                      ? 'grid grid-cols-2 sm:grid-cols-4 md:grid-cols-6 lg:grid-cols-10 gap-2.5 xl:gap-3'
                      : gridCols === 7
                        ? 'grid grid-cols-2 sm:grid-cols-3 md:grid-cols-5 lg:grid-cols-7 gap-3 xl:gap-4'
                        : 'grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-3 sm:gap-5 xl:gap-7'
                  }
                >
                  {displayedMovies.map((movie) => (
                    <MovieCard 
                      key={movie.id} 
                      movie={movie}
                      gridCols={gridCols}
                      onEdit={(m) => {
                        setEditingMovie(m);
                        setReviewSearchQuery('');
                        setIsFormOpen(true);
                      }}
                      onDelete={handleDeleteMovie}
                    />
                  ))}
                </div>

                {effectivePageLimit && totalPages > 1 && (
                  <div className="flex flex-col sm:flex-row items-center justify-between gap-3 pt-4 border-t border-zinc-800/80">
                    <span className="text-xs font-bold text-zinc-400">
                      Página <strong className="text-amber-400">{safeCurrentPage}</strong> de{' '}
                      <strong className="text-zinc-200">{totalPages}</strong> • Mostrando{' '}
                      {pageRangeStart}–{pageRangeEnd} de {totalFilteredCount}
                    </span>

                    <div className="flex flex-wrap items-center justify-center gap-1.5">
                      <button
                        type="button"
                        disabled={safeCurrentPage <= 1}
                        onClick={() => handleGoToPage(safeCurrentPage - 1)}
                        className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-zinc-900 border border-zinc-800 text-xs font-bold text-zinc-200 hover:border-amber-500/50 hover:text-amber-300 disabled:opacity-40 disabled:cursor-not-allowed transition-colors cursor-pointer"
                      >
                        <ChevronLeft className="w-3.5 h-3.5" />
                        <span>Anterior</span>
                      </button>

                      {visiblePageNumbers.map((item) =>
                        typeof item === 'string' ? (
                          <span key={item} className="px-2 text-xs font-bold text-zinc-600 select-none">
                            …
                          </span>
                        ) : (
                          <button
                            key={item}
                            type="button"
                            onClick={() => handleGoToPage(item)}
                            className={`min-w-[32px] px-2.5 py-1.5 rounded-lg text-xs font-black transition-all cursor-pointer ${
                              item === safeCurrentPage
                                ? 'bg-amber-500 text-slate-950 shadow-md shadow-amber-500/20'
                                : 'bg-zinc-900 border border-zinc-800 text-zinc-300 hover:border-zinc-700 hover:text-white'
                            }`}
                          >
                            {item}
                          </button>
                        )
                      )}

                      <button
                        type="button"
                        disabled={safeCurrentPage >= totalPages}
                        onClick={() => handleGoToPage(safeCurrentPage + 1)}
                        className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-zinc-900 border border-zinc-800 text-xs font-bold text-zinc-200 hover:border-amber-500/50 hover:text-amber-300 disabled:opacity-40 disabled:cursor-not-allowed transition-colors cursor-pointer"
                      >
                        <span>Próxima</span>
                        <ChevronRight className="w-3.5 h-3.5" />
                      </button>
                    </div>

                    <button
                      type="button"
                      onClick={() => handleSelectPageSize('all')}
                      className="text-xs font-black uppercase tracking-wider px-3 py-1.5 rounded-lg bg-amber-500/10 hover:bg-amber-500/20 border border-amber-500/40 text-amber-300 transition-colors cursor-pointer"
                    >
                      Exibir Todos ({totalFilteredCount})
                    </button>
                  </div>
                )}
              </>
            )}
              </div>
            )}
          </div>
        )}
      </main>

      {/* Modal de Importação de Planilha (.csv / .xlsx) */}
      {isImportOpen && (
        <Suspense fallback={null}>
          <SpreadsheetImportModal
            isOpen={isImportOpen}
            onClose={() => setIsImportOpen(false)}
            onImportComplete={async () => {
              const prevXp = xpStatusRef.current;
              const loaded = await fetchData({ runTrophyScan: false });
              await fetchWalkOfFamePacks();
              const nextXp = await checkTrophyUnlocks(loaded, true, { shouldEvaluate: true });
              if (prevXp && nextXp) {
                const gain = computeXpGainEvent(prevXp, nextXp);
                if (gain) {
                  if (Array.isArray(gain.timeMachineUnlocks) && gain.timeMachineUnlocks.length > 0) {
                    triggerTimeMachineUnlock(gain.timeMachineUnlocks.slice(0, 4));
                  }
                  triggerXPGainToast(gain, nextXp);
                }
              }
            }}
            reviewedMovieIds={reviewedMovieIds}
            onReviewMovie={(movieToReview, rawTitle) => {
              setEditingMovie(movieToReview);
              setInitialReleaseYear('');
              setReviewSearchQuery(rawTitle || movieToReview?.title || '');
              setIsFormOpen(true);
            }}
          />
        </Suspense>
      )}

      {/* Modal Unificado de Cadastro e Edição */}
      <MovieFormModal
        isOpen={isFormOpen}
        onClose={() => {
          setIsFormOpen(false);
          setEditingMovie(null);
          setReviewSearchQuery('');
          setInitialReleaseYear('');
          setInitialTmdbId(null);
          setActiveSecretDrawCard(null);
        }}
        movie={editingMovie}
        initialSearchQuery={reviewSearchQuery}
        initialReleaseYear={initialReleaseYear}
        initialTmdbId={initialTmdbId}
        secretDrawCard={activeSecretDrawCard}
        allTags={allTags}
        tagTaxonomy={tagTaxonomy}
        allPlatforms={allPlatforms}
        existingMovies={allMovies}
        prevXpStatus={xpStatus}
        onApiRefreshed={handleApplyApiRefreshPayload}
        onSave={(_newlyUnlocked, savedMovie, updatedXpStatus) => {
          if (editingMovie?.movie_id) {
            setReviewedMovieIds((prev) =>
              prev.includes(editingMovie.movie_id) ? prev : [...prev, editingMovie.movie_id]
            );
          }
          if (updatedXpStatus) {
            applyXpStatus(updatedXpStatus);
          }
          // O MovieFormModal já disparou as notificações de troféus e XP diretamente.
          // Aqui apenas atualizamos a listagem de filmes sem re-disparar scans redundantes.
          fetchData({ runTrophyScan: !updatedXpStatus, silent: true });
          setSecretDrawRefreshKey((k) => k + 1);
          fetchGuildReadyCounts();
          fetchFutureCapsuleReadyCount();
          window.dispatchEvent(new CustomEvent('cine-bingo-sync'));
          window.dispatchEvent(new CustomEvent('cine-observatory-sync'));

          const savedMovieId = savedMovie?.movie_id || savedMovie?.id || null;
          const savedMovieTitle = savedMovie?.title || null;
          if (savedMovieId || savedMovieTitle) {
            checkMovieWalkOfFamePacks(savedMovieId, savedMovieTitle);
          }
        }}
      />

      {/* Notificação discreta de Pacotinho de Figurinha do Álbum da Fama */}
      <WalkOfFamePackToast
        packs={toastWalkOfFamePacks}
        onDismiss={handleDismissWalkPackToast}
      />

      {/* Toast Comparativo de Atualização Seletiva de Métricas da API */}
      <ApiRefreshToastContainer />

      {/* 1º Estágio: Notificações de Troféus Estilo PlayStation 5 com Empilhamento Vertical */}
      <PS5TrophyToastContainer />

      {/* 2º Estágio: Portal da Máquina do Tempo (Dispara após os troféus sumirem!) */}
      <TimeMachineToastContainer />

      {/* 3º Estágio: Conquistas Territoriais & Duelos do Desafio 195 */}
      <WorldChallengeToastContainer />

      {/* 4º Estágio (ATO 2): Pop-up / HUD Animado de Ganho de XP, Checkpoints e Level Up */}
      <XPGainToastContainer />

      {/* 5º Estágio (ATO 3): Letreiro Panorâmico de Vitória 100% do Códice dos Universos */}
      <UniverseVictoryBanner />
      <UniverseMusicPlayer />
      <HarlequinGlobalCompanion />
      <FutureCapsuleMatchedToast />
      <PhysicalShelfMatchedToast
        onOpenShelfCase={() => {
          setHomeSubTab('physical_shelf');
          setActiveTab('home');
        }}
      />
    </div>
  );
}
