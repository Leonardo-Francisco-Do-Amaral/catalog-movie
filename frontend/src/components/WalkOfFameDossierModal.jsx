import React, { useState, useEffect, useRef, useCallback, useMemo } from 'react';
import axios from 'axios';
import { API_BASE_URL } from '../utils/apiConfig';
import {
  X,
  Sparkles,
  Calendar,
  MapPin,
  Film,
  Plus,
  Quote,
  Award,
  CheckCircle2,
  Lock,
  Users,
  HeartHandshake,
  Palette,
  Upload,
  Link2,
  Clock,
  BarChart3,
  Eye,
  EyeOff,
  RefreshCw,
  Mic,
  Play,
  Square,
  Volume2,
  Tv,
  Orbit,
  Pin,
  ZoomIn,
  Maximize2,
} from 'lucide-react';
import {
  getCurrentFloatingTrack,
  playUniverseMusicTrack,
  stopUniverseMusicPlayer,
  UNIVERSE_MUSIC_STATE_EVENT,
} from '../utils/universeAudio';
import {
  GREYS_MULTIVERSE_STAR_ID,
  GREYS_MULTIVERSE_VERSIONS,
  mapOriginalActorNamesToTerra365X,
} from '../data/greysMultiverse365';
import {
  buildCrispImagePreviewUrl,
  computeCoupleChemistry,
  ENABLE_SPOTIFY_EMBED_PLAYER,
  extractMemberPrincipalFilm,
  getCollectiveThemePreset,
  getCoupleRomanceData,
  getUnlockRoadmapForStar,
  isCollectiveUnitShowcaseStar,
  isCoupleStar,
  isSpecialCoupleStar,
  isDirectorStar,
  isDubladorStar,
  isComposerStar,
  isSameOriginCanvasReadableUrl,
  IMMORTAL_AURA_LIST,
  resolveCollectiveMemberPhotoUrl,
  resolveCollectiveMvpMember,
  resolveEffectiveImmortalAura,
  resolveFullResWalkMediaUrl,
  resolveUnlocksForPct,
  resolveWalkAutographName,
  resolveWalkMediaUrl,
  resolveWalkRpgRank,
  RISING_STAR_RANK_X_TOOLTIP,
  sortCollectiveMembersForRanking,
  sortCollectiveMembersOldestFirst,
  WALK_RANK_DISPLAY_META,
} from '../utils/walkOfFameStickers';

function CoupleLoveMilestoneBlock({ star }) {
  const romance = getCoupleRomanceData(star);
  const rawMilestones = Array.isArray(romance?.milestones) ? romance.milestones : [];
  const milestones = rawMilestones.slice(0, 8);
  if (!romance || milestones.length === 0) return null;
  const hasChildrenMilestones = milestones.some((m) => m.icon === '👶' || m.icon === '🏡');
  const gridColsClass =
    milestones.length >= 7 || milestones.length <= 4
      ? 'grid-cols-1 sm:grid-cols-2 lg:grid-cols-4'
      : 'grid-cols-1 sm:grid-cols-2 lg:grid-cols-3';

  return (
    <li className="rounded-2xl bg-gradient-to-br from-[#2a0e1b]/95 via-[#170b12]/95 to-[#240d19]/95 border border-rose-400/40 p-4 flex flex-col gap-3 shadow-lg">
      <div className="flex items-center justify-between gap-2 flex-wrap">
        <span className="text-[11px] font-black uppercase tracking-wider text-rose-200 flex items-center gap-1.5">
          <span>
            {hasChildrenMilestones
              ? '💑 Linha do Amor • União, Filhos & Adoção'
              : '💑 Linha do Amor • Do Início até Aqui'}
          </span>
        </span>
        <span className="text-[10px] font-mono font-bold px-2.5 py-0.5 rounded-full bg-rose-500/20 border border-rose-400/45 text-rose-100">
          {romance.statusBadge}
        </span>
      </div>

      <div className={`grid ${gridColsClass} gap-2.5`}>
        {milestones.map((m, idx) => {
          const isLast = idx === milestones.length - 1;
          const isFamilyEvent = m.icon === '👶' || m.icon === '🏡';
          const badgeIcon = m.icon || (isLast ? '💍' : '❤️');
          return (
            <div
              key={`${m.year}_${idx}`}
              className={`rounded-xl p-3 flex flex-col gap-1 border transition-colors ${
                isLast
                  ? 'bg-gradient-to-b from-rose-900/50 via-[#220c18] to-[#140910] border-amber-300/60 shadow-[0_0_20px_rgba(251,191,36,0.14)]'
                  : isFamilyEvent
                  ? 'bg-gradient-to-b from-pink-950/55 via-[#190a13] to-[#12080e] border-pink-400/35'
                  : 'bg-[#12080e]/90 border-rose-400/25'
              }`}
            >
              <div className="flex items-center justify-between gap-1">
                <span className="text-[10px] font-mono font-black px-2 py-0.5 rounded-full bg-rose-500/15 border border-rose-400/35 text-rose-200">
                  0{idx + 1} · {m.year}
                </span>
                <span className="text-xs">{badgeIcon}</span>
              </div>
              <p className="text-xs font-black text-white mt-1">{m.label}</p>
              <p className="text-[11px] text-rose-100/80 leading-snug">{m.detail}</p>
            </div>
          );
        })}
      </div>
    </li>
  );
}

function DossierLockBanner({ requiredPct, tierTitle, rewardLabel }) {
  return (
    <div className="rounded-xl bg-zinc-950/75 border border-dashed border-zinc-700/80 p-3 flex items-center justify-between gap-3">
      <div className="flex items-center gap-2.5 min-w-0">
        <span className="w-7 h-7 rounded-lg bg-zinc-900 border border-zinc-700 flex items-center justify-center shrink-0 text-zinc-400">
          <Lock className="w-3.5 h-3.5" />
        </span>
        <div className="min-w-0">
          <p className="text-xs font-black text-zinc-300 truncate">{rewardLabel} bloqueado</p>
          <p className="text-[11px] text-zinc-500">
            Alcance <strong className="text-amber-400">{requiredPct}%</strong> ({tierTitle}) para liberar
          </p>
        </div>
      </div>
      <span className="px-2 py-1 rounded-lg bg-zinc-900 border border-zinc-800 font-mono text-[10px] font-black text-zinc-400 shrink-0">
        🔒 {requiredPct}%
      </span>
    </div>
  );
}

function DossierFilmCardMeta({
  film,
  yearFallback,
  defaultCharacterClass,
  showMembers,
  memberIcon,
  mapMembers,
}) {
  const rawMembers = showMembers && Array.isArray(film.memberNames) ? film.memberNames : [];
  const members = mapMembers ? mapMembers(rawMembers) : rawMembers;
  const countriesList = Array.isArray(film.countries) ? film.countries.filter(Boolean) : [];
  const isShort = Boolean(film.isShort || (film.runtime != null && film.runtime > 0 && film.runtime <= 40));
  return (
    <div className="p-2 flex-1 flex flex-col justify-start gap-1">
      <p className="text-[11.5px] font-bold text-zinc-100 leading-tight break-words">
        {film.title}
      </p>
      <div className="flex flex-col gap-0.5 text-[10px] text-zinc-500">
        <span className="font-mono text-[9.5px] text-zinc-400 shrink-0">
          {film.releaseYear || yearFallback}
          {film.runtime ? ` • ${film.runtime} min` : ''}
          {isShort ? ' • 🎞️ Curta' : ''}
        </span>
        {countriesList.length > 0 && (
          <span className="text-[10px] font-semibold text-emerald-300/90 leading-snug break-words">
            🌍 {countriesList.slice(0, 2).join(', ')}
          </span>
        )}
        {film.character && (
          <span
            className={`text-[10.5px] font-medium leading-snug break-words ${
              film.roleType === 'both'
                ? 'text-amber-300 font-bold'
                : film.roleType === 'writer'
                ? 'text-purple-300 font-bold'
                : film.roleType === 'director'
                ? 'text-sky-300 font-bold'
                : defaultCharacterClass
            }`}
          >
            {film.character}
          </span>
        )}
        {members.length > 0 && (
          <span
            className="inline-flex items-center gap-1 self-start mt-0.5 px-1.5 py-0.5 rounded bg-purple-500/15 border border-purple-400/35 text-[9.5px] font-bold text-purple-200 leading-tight break-words max-w-full"
            title={`Intérprete(s): ${members.join(' • ')}`}
          >
            <span className="shrink-0">{memberIcon}</span>
            <span>{members.join(' • ')}</span>
          </span>
        )}
      </div>
    </div>
  );
}

export default function WalkOfFameDossierModal({
  star,
  onClose,
  onStick,
  onUnstick,
  onAddMovie,
  onUpdatePreferences,
  onUploadCustomSkin,
  onOpenTimeline,
  onOpenDirectorVerdict,
}) {
  const [filmTab, setFilmTab] = useState('watched');
  const [coupleFilmFilter, setCoupleFilmFilter] = useState('all');
  const [collectiveFilmFilter, setCollectiveFilmFilter] = useState('all');
  const [showCustomSkinBox, setShowCustomSkinBox] = useState(false);
  const [customUrlInput, setCustomUrlInput] = useState('');
  const [customLabelInput, setCustomLabelInput] = useState('');
  const [uploadingSkin, setUploadingSkin] = useState(false);
  const [isBioOpen, setIsBioOpen] = useState(false);
  const [selectedMemberName, setSelectedMemberName] = useState(null);
  const [multiverseIndex, setMultiverseIndex] = useState(0);
  const [playingClipId, setPlayingClipId] = useState(null);
  const [selectedSpotifyKey, setSelectedSpotifyKey] = useState('track:0');
  const [floatingTrackSnapshot, setFloatingTrackSnapshot] = useState(() => getCurrentFloatingTrack());
  const [audioError, setAudioError] = useState(null);
  const [dossierMetaByTmdbId, setDossierMetaByTmdbId] = useState({});
  const [skinUploadError, setSkinUploadError] = useState(null);
  const [isPortraitLightboxOpen, setIsPortraitLightboxOpen] = useState(false);
  const [lightboxActualSize, setLightboxActualSize] = useState(false);
  const [crispPortrait, setCrispPortrait] = useState({ url: null, width: null, height: null });
  const audioRef = useRef(null);
  const collectiveFileInputRef = useRef(null);

  useEffect(() => {
    if (!star?.id) return undefined;
    const rawPending = Array.isArray(star.pendingFilms) ? star.pendingFilms : [];
    const rawWatched = Array.isArray(star.watchedFilms) ? star.watchedFilms : [];
    const needIds = Array.from(
      new Set(
        [...rawPending, ...rawWatched]
          .filter((f) => f?.tmdbId && (!Array.isArray(f.countries) || f.countries.length === 0))
          .map((f) => Number(f.tmdbId))
          .filter((id) => Number.isFinite(id) && id > 0 && !dossierMetaByTmdbId[id])
      )
    ).slice(0, 30);
    if (needIds.length === 0) return undefined;
    let cancelled = false;
    axios
      .get(`${API_BASE_URL}/walk-of-fame/dossier-meta`, {
        params: { ids: needIds.join(',') },
      })
      .then((res) => {
        if (cancelled) return;
        const mapData = res?.data?.data;
        if (mapData && typeof mapData === 'object') {
          setDossierMetaByTmdbId((prev) => ({ ...prev, ...mapData }));
        }
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, [star?.id, star?.pendingFilms, star?.watchedFilms]);

  const enrichAlbumFilm = useCallback(
    (f) => {
      const m = f?.tmdbId ? dossierMetaByTmdbId[Number(f.tmdbId)] : null;
      const runtime = f?.runtime ?? m?.runtime ?? null;
      const countries =
        Array.isArray(f?.countries) && f.countries.length > 0
          ? f.countries
          : Array.isArray(m?.countries)
            ? m.countries
            : [];
      const isShort = Boolean(f?.isShort || m?.isShort || (runtime != null && runtime > 0 && runtime <= 40));
      const isSpecialOrVideo = Boolean(f?.source === 'tmdb_credit' && m?.isSpecialOrVideo);
      return { ...f, runtime, countries, isShort, isSpecialOrVideo };
    },
    [dossierMetaByTmdbId]
  );

  const enrichedWatchedFilms = useMemo(
    () => (Array.isArray(star?.watchedFilms) ? star.watchedFilms.map(enrichAlbumFilm) : []),
    [star?.watchedFilms, enrichAlbumFilm]
  );

  const enrichedPendingFilms = useMemo(
    () =>
      (Array.isArray(star?.pendingFilms) ? star.pendingFilms.map(enrichAlbumFilm) : []).filter(
        (f) => !f.isSpecialOrVideo
      ),
    [star?.pendingFilms, enrichAlbumFilm]
  );

  const stopVoiceClip = useCallback(() => {
    if (audioRef.current) {
      audioRef.current.pause();
      audioRef.current.currentTime = 0;
      audioRef.current = null;
    }
    setPlayingClipId(null);
  }, []);

  const isVoicePanelUnlocked = Boolean(
    star?.unlocks?.voiceClipsUnlocked ?? Number(star?.percentage || 0) >= 60
  );

  const handleToggleVoiceClip = useCallback(
    (clip) => {
      if (!clip?.audioUrl || !isVoicePanelUnlocked) return;
      if (playingClipId === clip.id) {
        stopVoiceClip();
        return;
      }
      stopVoiceClip();
      setAudioError(null);
      const audio = new Audio(clip.audioUrl);
      audioRef.current = audio;
      setPlayingClipId(clip.id);
      audio.onended = () => {
        if (audioRef.current === audio) {
          audioRef.current = null;
          setPlayingClipId(null);
        }
      };
      audio.onerror = () => {
        if (audioRef.current === audio) {
          audioRef.current = null;
          setPlayingClipId(null);
          setAudioError('Não foi possível reproduzir este arquivo de áudio.');
        }
      };
      audio.play().catch(() => {
        if (audioRef.current === audio) {
          audioRef.current = null;
          setPlayingClipId(null);
          setAudioError('Falha ao iniciar a reprodução do áudio no navegador.');
        }
      });
    },
    [isVoicePanelUnlocked, playingClipId, stopVoiceClip]
  );

  const watchedCount = star?.watchedFilms?.length || 0;
  const isDubladorEarly = Boolean(star && !isDirectorStar(star) && isDubladorStar(star));
  useEffect(() => {
    setFilmTab(isDubladorEarly || watchedCount > 0 ? 'watched' : 'pending');
    setShowCustomSkinBox(false);
    setCustomUrlInput('');
    setCustomLabelInput('');
  }, [star?.id, watchedCount, isDubladorEarly]);

  useEffect(() => {
    setSelectedMemberName(null);
    setCoupleFilmFilter('all');
    setCollectiveFilmFilter('all');
    setMultiverseIndex(0);
    setIsBioOpen(false);
    setSelectedSpotifyKey('track:0');
    setAudioError(null);
    setSkinUploadError(null);
    stopVoiceClip();
    return () => {
      stopVoiceClip();
    };
  }, [star?.id, stopVoiceClip]);

  useEffect(() => {
    const syncFloatingState = (e) => {
      setFloatingTrackSnapshot(e?.detail?.track ?? getCurrentFloatingTrack());
    };
    window.addEventListener(UNIVERSE_MUSIC_STATE_EVENT, syncFloatingState);
    return () => window.removeEventListener(UNIVERSE_MUSIC_STATE_EVENT, syncFloatingState);
  }, []);

  useEffect(() => {
    setIsPortraitLightboxOpen(false);
    setLightboxActualSize(false);
  }, [star?.id]);

  const hookPortraitUrl = useMemo(() => {
    if (!star) return null;
    const isMultiverseEarly = star.id === GREYS_MULTIVERSE_STAR_ID;
    const activeVerseEarly = isMultiverseEarly
      ? GREYS_MULTIVERSE_VERSIONS[multiverseIndex] || GREYS_MULTIVERSE_VERSIONS[0]
      : GREYS_MULTIVERSE_VERSIONS[0];
    const verseOverrideEarly =
      isMultiverseEarly && activeVerseEarly.id !== 'original' ? activeVerseEarly.overrideStar : null;
    const isDirEarly = isDirectorStar(star);
    const isDubEarly = !isDirEarly && isDubladorStar(star);
    const isCompEarly = !isDirEarly && !isDubEarly && isComposerStar(star);
    const isRisingEarly = isDirEarly && Boolean(star.isNewEraVisionary);
    const pctEarly = Number(star.percentage || 0);
    const unlocksEarly = isCollectiveUnitShowcaseStar(star)
      ? resolveUnlocksForPct(pctEarly, isDirEarly, isRisingEarly, isDubEarly, true)
      : star.unlocks || resolveUnlocksForPct(pctEarly, isDirEarly, isRisingEarly, isDubEarly, false);
    const activePortraitEarly = resolveWalkMediaUrl(
      unlocksEarly.skinsUnlocked && star.activePhotoUrl ? star.activePhotoUrl : star.photoUrl
    );
    const isCoupleEarly = !isDirEarly && !isDubEarly && !isCompEarly && isCoupleStar(star);
    const membersEarly = verseOverrideEarly
      ? Array.isArray(verseOverrideEarly.members)
        ? verseOverrideEarly.members
        : []
      : Array.isArray(star.groupMembers)
      ? star.groupMembers
      : [];
    const isCollectiveEarly =
      !verseOverrideEarly &&
      !isDirEarly &&
      !isDubEarly &&
      !isCompEarly &&
      !isCoupleEarly &&
      isCollectiveUnitShowcaseStar(star) &&
      Array.isArray(star.groupMembers) &&
      star.groupMembers.length >= 2;
    const activeMemberEarly =
      (membersEarly.length > 0 || Boolean(verseOverrideEarly)) && selectedMemberName
        ? membersEarly.find((m) => m.name === selectedMemberName) || null
        : null;
    const uploadedColEarly =
      isCollectiveEarly && unlocksEarly.skinsUnlocked
        ? resolveWalkMediaUrl(star.customSkinUrl || star.selectedSkinUrl || null)
        : null;
    const colMvpEarly = isCollectiveEarly ? resolveCollectiveMvpMember(membersEarly) : null;
    const colLeadEarly =
      isCollectiveEarly && !activeMemberEarly
        ? uploadedColEarly || resolveCollectiveMemberPhotoUrl(colMvpEarly) || activePortraitEarly
        : null;
    return activeMemberEarly
      ? resolveCollectiveMemberPhotoUrl(activeMemberEarly) ||
          (activeMemberEarly.emojiAvatar ? null : activePortraitEarly)
      : colLeadEarly || verseOverrideEarly?.portraitUrl || activePortraitEarly;
  }, [star, multiverseIndex, selectedMemberName]);

  const fullResLightboxUrl = useMemo(
    () => resolveFullResWalkMediaUrl(hookPortraitUrl),
    [hookPortraitUrl]
  );

  useEffect(() => {
    if (!hookPortraitUrl) {
      setCrispPortrait({ url: null, width: null, height: null });
      return undefined;
    }
    if (!isSameOriginCanvasReadableUrl(hookPortraitUrl)) {
      setCrispPortrait({ url: hookPortraitUrl, width: null, height: null });
      return undefined;
    }
    let cancelled = false;
    setCrispPortrait((prev) => ({ ...prev, url: hookPortraitUrl }));
    buildCrispImagePreviewUrl(hookPortraitUrl, 840).then((res) => {
      if (!cancelled) {
        setCrispPortrait({
          url: res?.previewUrl || hookPortraitUrl,
          width: res?.naturalWidth || null,
          height: res?.naturalHeight || null,
        });
      }
    });
    return () => {
      cancelled = true;
    };
  }, [hookPortraitUrl]);

  useEffect(() => {
    if (!isPortraitLightboxOpen) return undefined;
    const onKeyDown = (e) => {
      if (e.key === 'Escape') {
        e.stopPropagation();
        setIsPortraitLightboxOpen(false);
      }
    };
    window.addEventListener('keydown', onKeyDown, true);
    return () => window.removeEventListener('keydown', onKeyDown, true);
  }, [isPortraitLightboxOpen]);

  useEffect(() => {
    if (!star) return;
    const onKeyDown = (e) => {
      if (e.key === 'Escape' && !isPortraitLightboxOpen) onClose?.();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [star, onClose, isPortraitLightboxOpen]);

  if (!star) return null;

  const isMultiverseCard = star.id === GREYS_MULTIVERSE_STAR_ID;
  const activeVerse = isMultiverseCard
    ? GREYS_MULTIVERSE_VERSIONS[multiverseIndex] || GREYS_MULTIVERSE_VERSIONS[0]
    : GREYS_MULTIVERSE_VERSIONS[0];
  const verseOverride =
    isMultiverseCard && activeVerse.id !== 'original' ? activeVerse.overrideStar : null;

  const isDirector = isDirectorStar(star);
  const isDublador = !isDirector && isDubladorStar(star);
  const isComposer = !isDirector && !isDublador && isComposerStar(star);
  const isRisingStar = isDirector && Boolean(star.isNewEraVisionary);
  const unlockFloor = isDirector ? (isRisingStar ? 40 : 20) : 15;
  const roadmapForStar = getUnlockRoadmapForStar(star);
  const rewardHintByPct = Object.fromEntries(roadmapForStar.map((r) => [r.pct, r.short]));
  const roadmapByPct = Object.fromEntries(roadmapForStar.map((r) => [r.pct, r]));
  const isDiamond = star.isDiamond && !verseOverride;
  const accentHex = isMultiverseCard ? activeVerse.accentHex || star.accentHex || '#38bdf8' : star.accentHex || '#f59e0b';
  const isCollectiveShowcaseId = isCollectiveUnitShowcaseStar(star);
  const pct = Number(star.percentage || 0);
  const unlocks = isCollectiveShowcaseId
    ? resolveUnlocksForPct(pct, isDirector, isRisingStar, isDublador, true)
    : star.unlocks || resolveUnlocksForPct(pct, isDirector, isRisingStar, isDublador, false);
  const rawSkinOptions = Array.isArray(star.skinOptions) ? star.skinOptions : [];
  const skinOptions = isDirector
    ? rawSkinOptions.filter((sk) => sk.id === 'default_portrait' || sk.kind === 'custom')
    : rawSkinOptions;
  const isCouplePrototype = !isDirector && !isDublador && !isComposer && isCoupleStar(star);
  const isSpecialCouple = isSpecialCoupleStar(star);
  const isCollectiveUnitPrototype =
    !verseOverride &&
    !isDirector &&
    !isDublador &&
    !isComposer &&
    !isCouplePrototype &&
    isCollectiveUnitShowcaseStar(star) &&
    Array.isArray(star.groupMembers) &&
    star.groupMembers.length >= 2;
  const collectiveTheme = isCollectiveUnitPrototype ? getCollectiveThemePreset(star) : null;
  const collectiveMembersList = isCollectiveUnitPrototype
    ? sortCollectiveMembersOldestFirst(star.groupMembers)
    : [];
  const collectiveMembersRanked = isCollectiveUnitPrototype
    ? sortCollectiveMembersForRanking(collectiveMembersList)
    : [];
  const collectiveMvpMember = isCollectiveUnitPrototype
    ? resolveCollectiveMvpMember(collectiveMembersList)
    : null;
  const collectiveNextMilestone = isCollectiveUnitPrototype ? star.nextMilestone || null : null;
  const collectiveNextRankCode = collectiveNextMilestone
    ? resolveWalkRpgRank(collectiveNextMilestone.thresholdPct, 0, false, false)
    : null;
  const extraStars = Number(star.extraStars || 0);
  const currentAura = resolveEffectiveImmortalAura(star.immortalAura || 'prism', extraStars).id;
  const rpgRank = star.rpgRank || resolveWalkRpgRank(pct, extraStars, isDirector, isRisingStar);
  const collectiveRankMeta =
    WALK_RANK_DISPLAY_META[rpgRank] || WALK_RANK_DISPLAY_META.E || WALK_RANK_DISPLAY_META.D;
  const coupleRomance = isCouplePrototype ? getCoupleRomanceData(star) : null;
  const coupleChemistry = isCouplePrototype ? computeCoupleChemistry(star) : null;
  const coupleThemeSignature = isCouplePrototype ? resolveWalkAutographName(star) : '';
  const couplePanelClass =
    'bg-gradient-to-br from-[#230c17]/90 via-[#150a11]/95 to-[#1d0b14]/90 border-rose-400/30 shadow-[0_8px_28px_rgba(244,63,94,0.08)]';
  const collectivePanelClass =
    'bg-gradient-to-br from-[#0a2117]/90 via-[#0d141c]/95 to-[#1a1306]/90 border-emerald-400/30 shadow-[0_8px_28px_rgba(16,185,129,0.09)]';
  const themedSectionPanel = (fallbackClass) =>
    isCouplePrototype
      ? couplePanelClass
      : isCollectiveUnitPrototype
      ? collectivePanelClass
      : fallbackClass;

  const groupMembers = verseOverride
    ? Array.isArray(verseOverride.members)
      ? verseOverride.members
      : []
    : Array.isArray(star.groupMembers)
    ? star.groupMembers
    : [];
  const activeMember =
    (groupMembers.length > 0 || Boolean(verseOverride)) && selectedMemberName
      ? groupMembers.find((m) => m.name === selectedMemberName) || null
      : null;

  const uploadedCollectivePhotoUrl =
    isCollectiveUnitPrototype && unlocks.skinsUnlocked
      ? resolveWalkMediaUrl(star.customSkinUrl || star.selectedSkinUrl || null)
      : null;

  const displayPortrait = hookPortraitUrl;
  const isCollectiveCustomCoverView = Boolean(
    isCollectiveUnitPrototype && uploadedCollectivePhotoUrl && !activeMember
  );
  const isLandscapePortrait = Boolean(
    crispPortrait.width && crispPortrait.height && crispPortrait.width > crispPortrait.height * 1.05
  );
  const useContainPortraitFrame = isCollectiveCustomCoverView || isLandscapePortrait;
  const renderedPortraitUrl = crispPortrait.url || displayPortrait;
  const displayEmojiAvatar = activeMember?.emojiAvatar || null;
  const displayName = activeMember ? activeMember.name : verseOverride?.name || star.name;
  const displayKnownFor = verseOverride?.knownFor ?? star.knownFor;
  const displayQuote = verseOverride?.quote ?? star.quote;
  const displayCuriosities = verseOverride?.curiosities ?? star.curiosities;
  const displayClassLabel =
    activeMember?.rpgClassLabel ||
    verseOverride?.rpgClassLabel ||
    star.rpgClassLabel ||
    star.rpgTitle ||
    star.tagline;
  const displayBioSource = activeMember
    ? activeMember.bioSource || verseOverride?.bioSource || star.bioSource
    : verseOverride?.bioSource || star.bioSource;
  const displayBiography = activeMember
    ? activeMember.biography || verseOverride?.biography || star.biography
    : verseOverride?.biography || star.biography;
  const displayLifespan = activeMember
    ? activeMember.lifespanLabel
    : verseOverride?.lifespanLabel || star.lifespanLabel;
  const displayBirthdayBr = activeMember ? activeMember.birthdayBr : verseOverride ? null : star.birthdayBr;
  const displayDeathdayBr = activeMember ? activeMember.deathdayBr : verseOverride ? null : star.deathdayBr;
  const displayIsDeceased = activeMember
    ? Boolean(activeMember.isDeceased)
    : verseOverride
    ? false
    : Boolean(star.isDeceased);
  const displayPlaceOfBirth = activeMember
    ? activeMember.placeOfBirth
    : verseOverride?.placeOfBirth || star.placeOfBirth;
  const displayWatchedCount = activeMember
    ? Number(activeMember.watchedCount ?? (verseOverride ? 8 : 0))
    : Number(star.watchedCount || 0);
  const displayAvgRating =
    activeMember !== null ? activeMember.avgUserRating : verseOverride ? null : star.avgUserRating;
  const displayTopFilm =
    activeMember !== null
      ? activeMember.topUserFilm
      : verseOverride?.topFilmTitle
      ? { title: verseOverride.topFilmTitle }
      : star.topUserFilm || (star.topUserFilmTitle ? { title: star.topUserFilmTitle } : null);
  const displayWorstFilm =
    activeMember !== null
      ? activeMember.worstUserFilm
      : verseOverride?.worstFilmTitle
      ? { title: verseOverride.worstFilmTitle }
      : star.worstUserFilm;
  const displayOscarWins = activeMember
    ? Number(activeMember.oscarWins || 0)
    : verseOverride
    ? 0
    : Number(star.oscarWins || 0);
  const displayOscarNominations = activeMember
    ? Number(activeMember.oscarNominations || 0)
    : verseOverride
    ? 0
    : Number(star.oscarNominations || 0);
  const displayNatCodes = (
    activeMember && Array.isArray(activeMember.nationalityCodes) && activeMember.nationalityCodes.length > 0
      ? activeMember.nationalityCodes
      : activeMember?.nationalityCode
      ? [activeMember.nationalityCode]
      : verseOverride && Array.isArray(verseOverride.nationalityCodes)
      ? verseOverride.nationalityCodes
      : Array.isArray(star.nationalityCodes) && star.nationalityCodes.length > 0
      ? star.nationalityCodes
      : star.nationalityCode
      ? [star.nationalityCode]
      : []
  )
    .filter(Boolean)
    .slice(0, 3);
  const displayNatLabel =
    (activeMember && activeMember.nationalityLabel) ||
    verseOverride?.nationalityLabel ||
    star.nationalityLabel ||
    '';

  const handleSaveUrlSkin = async (e) => {
    e.preventDefault();
    if (!customUrlInput.trim() || !onUploadCustomSkin) return;
    setUploadingSkin(true);
    try {
      await onUploadCustomSkin(
        star.id,
        {
          url: customUrlInput.trim(),
          label: customLabelInput.trim() || 'Foto via Link',
        },
        Boolean(star.isSimulated)
      );
      setCustomUrlInput('');
      setCustomLabelInput('');
      setShowCustomSkinBox(false);
    } finally {
      setUploadingSkin(false);
    }
  };

  const handleFileSkinChange = async (e) => {
    const file = e.target.files?.[0];
    if (!file || !onUploadCustomSkin) return;
    setSkinUploadError(null);
    setUploadingSkin(true);
    try {
      const result = await onUploadCustomSkin(
        star.id,
        {
          file,
          label: customLabelInput.trim() || file.name.replace(/\.[^.]+$/, '') || 'Minha Foto',
        },
        Boolean(star.isSimulated)
      );
      if (result && result.ok === false && result.error) {
        setSkinUploadError(result.error);
      } else {
        setShowCustomSkinBox(false);
      }
    } catch (err) {
      setSkinUploadError(err?.message || 'Erro ao carregar imagem.');
    } finally {
      setUploadingSkin(false);
      if (e.target) e.target.value = '';
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-6 bg-black/85 backdrop-blur-md animate-fadeIn"
      onClick={onClose}
    >
      <div
        className={`relative w-full max-w-6xl max-h-[92vh] overflow-y-auto rounded-3xl border shadow-2xl text-zinc-100 ${
          isCouplePrototype
            ? 'bg-gradient-to-b from-[#2b0b1a] via-[#13080e] to-[#0b060a]'
            : isCollectiveUnitPrototype
            ? 'bg-gradient-to-b from-[#072017] via-[#0b1318] to-[#120d06]'
            : 'bg-zinc-950'
        }`}
        style={{
          borderColor: isCouplePrototype
            ? 'rgba(251, 113, 133, 0.5)'
            : isCollectiveUnitPrototype
            ? 'rgba(52, 211, 153, 0.5)'
            : isDiamond
            ? 'rgba(56, 189, 248, 0.55)'
            : `${accentHex}55`,
          boxShadow: isCouplePrototype
            ? '0 0 65px rgba(244, 63, 94, 0.24), 0 25px 60px rgba(0,0,0,0.9)'
            : isCollectiveUnitPrototype
            ? '0 0 65px rgba(16, 185, 129, 0.24), 0 25px 60px rgba(0,0,0,0.9)'
            : isDiamond
            ? '0 0 60px rgba(56, 189, 248, 0.2), 0 25px 60px rgba(0,0,0,0.85)'
            : `0 0 50px ${accentHex}22, 0 25px 60px rgba(0,0,0,0.85)`,
        }}
        onClick={(e) => e.stopPropagation()}
      >
        {/* Spotlight de topo */}
        <div
          className="h-1.5 w-full sticky top-0 z-20"
          style={{
            background: isCouplePrototype
              ? 'linear-gradient(90deg, #fb7185, #f472b6, #fde68a, #f472b6, #fb7185)'
              : isCollectiveUnitPrototype
              ? 'linear-gradient(90deg, #10b981, #38bdf8, #fde047, #f59e0b, #10b981)'
              : isDiamond
              ? 'linear-gradient(90deg, #38bdf8, #a855f7, #f59e0b, #38bdf8)'
              : `linear-gradient(90deg, transparent, ${accentHex}, transparent)`,
          }}
        />

        {/* Botão Fechar */}
        <button
          type="button"
          onClick={onClose}
          className="sticky top-4 float-right mr-4 mt-4 z-30 p-2 rounded-full bg-zinc-900/90 border border-zinc-700/80 text-zinc-300 hover:text-white hover:bg-zinc-800 transition-colors cursor-pointer"
          title="Fechar Dossiê"
        >
          <X className="w-5 h-5" />
        </button>

        {isMultiverseCard && (
          <div className="px-5 sm:px-8 pt-5 sm:pt-6 pb-0">
            <div
              className={`rounded-2xl bg-gradient-to-r ${activeVerse.customThemeClass} border p-3.5 sm:p-4 flex flex-col md:flex-row md:items-center justify-between gap-3 shadow-xl`}
            >
              <div className="flex flex-col gap-1 min-w-0">
                <div className="flex items-center gap-2 flex-wrap">
                  <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-lg bg-black/55 border border-white/20 text-[10px] font-mono font-black uppercase tracking-wider text-white">
                    <Orbit className="w-3.5 h-3.5 text-amber-300 animate-spin" style={{ animationDuration: '9s' }} />
                    <span>{activeVerse.bannerBadge}</span>
                  </span>
                  <span className="px-2 py-0.5 rounded-md bg-amber-400/20 border border-amber-300/45 text-[10px] font-black text-amber-200">
                    3 em 1 • {multiverseIndex + 1}/3
                  </span>
                </div>
                <p className="text-xs text-zinc-200/90 leading-snug">
                  Carta Multiversal Especial: alterne entre a série original, a trajetória de{' '}
                  <strong className="text-white">Leon &amp; Nilce</strong> e a versão{' '}
                  <strong className="text-white">Terra 365-X</strong> (desbloqueios acompanham a carta principal).
                </p>
              </div>

              <div className="flex flex-col sm:flex-row sm:items-center gap-2 shrink-0">
                {pct < unlockFloor ? (
                  <span className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-black/55 border border-zinc-700/80 text-xs font-bold text-zinc-400">
                    <Lock className="w-3.5 h-3.5 text-amber-400" />
                    <span>Multiverso bloqueado (alcance {unlockFloor}%)</span>
                  </span>
                ) : (
                  <>
                    <div className="flex items-center gap-1 flex-wrap">
                      {GREYS_MULTIVERSE_VERSIONS.map((v, idx) => (
                        <button
                          key={v.id}
                          type="button"
                          onClick={() => {
                            setMultiverseIndex(idx);
                            setSelectedMemberName(null);
                          }}
                          className={`px-2.5 py-1.5 rounded-xl text-[11px] font-bold border transition-all cursor-pointer ${
                            multiverseIndex === idx
                              ? 'bg-white text-zinc-950 border-white shadow font-black'
                              : 'bg-black/45 text-zinc-200 border-white/15 hover:bg-black/70'
                          }`}
                        >
                          {v.pillLabel}
                        </button>
                      ))}
                    </div>

                    <button
                      type="button"
                      onClick={() => {
                        setMultiverseIndex((prev) => (prev + 1) % GREYS_MULTIVERSE_VERSIONS.length);
                        setSelectedMemberName(null);
                      }}
                      title={activeVerse.nextHint}
                      className="px-3.5 py-2 rounded-xl bg-gradient-to-r from-amber-400 via-yellow-300 to-cyan-300 hover:brightness-110 text-zinc-950 font-black text-xs shadow-lg flex items-center justify-center gap-1.5 transition-transform active:scale-95 cursor-pointer"
                    >
                      <Orbit className="w-4 h-4 shrink-0" />
                      <span>{activeVerse.buttonText}</span>
                    </button>
                  </>
                )}
              </div>
            </div>
          </div>
        )}

        {isCollectiveUnitPrototype && (
          <div className="px-5 sm:px-8 pt-5 sm:pt-6 pb-0">
            <div
              className={`rounded-2xl ${collectiveTheme?.panelBgClass || 'bg-zinc-900'} border border-amber-400/40 p-4 flex flex-col gap-3.5 shadow-xl`}
            >
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div className="flex flex-col gap-1 min-w-0">
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full border text-[10px] font-mono font-black ${collectiveTheme?.badgeBgClass}`}>
                      <span>{collectiveTheme?.headerBadge}</span>
                    </span>
                    <span className={`px-2 py-0.5 rounded-md border text-[10px] font-black ${collectiveRankMeta.badgeClass}`}>
                      RANK ORIGINAL: {rpgRank}
                    </span>
                    <span className="px-2 py-0.5 rounded-md bg-black/55 border border-white/15 font-mono text-[10px] font-black text-amber-200">
                      {star.watchedCount}/{star.ceiling} ({pct}%)
                      {collectiveNextMilestone
                        ? ` • ${
                            collectiveNextMilestone.remainingFilms === 1
                              ? 'Falta 1 filme'
                              : `Faltam ${collectiveNextMilestone.remainingFilms} filmes`
                          } p/ Rank ${collectiveNextRankCode} (${collectiveNextMilestone.thresholdPct}%)`
                        : ''}
                    </span>
                  </div>
                  <p className="text-xs text-zinc-300 leading-snug">
                    Dossiê ({collectiveMembersList.length} figurinhas no elenco). Clique em um integrante para inspecionar sua ficha ou mantenha na <strong>Visão Geral</strong>.
                  </p>
                </div>

                <button
                  type="button"
                  onClick={() => setSelectedMemberName(null)}
                  className={`px-3 py-1.5 rounded-xl text-xs font-black border shrink-0 transition-all cursor-pointer ${
                    !activeMember
                      ? 'bg-amber-400 text-zinc-950 border-amber-200 shadow'
                      : 'bg-zinc-900/90 text-amber-200 border-amber-400/45 hover:bg-zinc-800'
                  }`}
                >
                  👥 Visão Geral do Elenco
                </button>
              </div>

              <div
                className={`grid gap-2.5 ${
                  collectiveMembersList.length === 2
                    ? 'grid-cols-1 sm:grid-cols-2'
                    : collectiveMembersList.length === 3
                    ? 'grid-cols-1 sm:grid-cols-3'
                    : collectiveMembersList.length === 4
                    ? 'grid-cols-2 lg:grid-cols-4'
                    : collectiveMembersList.length === 5
                    ? 'grid-cols-2 sm:grid-cols-3 lg:grid-cols-5'
                    : collectiveMembersList.length >= 7
                    ? 'grid-cols-2 sm:grid-cols-4'
                    : 'grid-cols-2 sm:grid-cols-3 lg:grid-cols-6'
                }`}
              >
                {collectiveMembersList.map((gm, idx) => {
                  const isViewing = activeMember?.name === gm.name;
                  const topFilm = gm?.topUserFilm || null;
                  const fallbackFilm = extractMemberPrincipalFilm(gm);
                  const gmWatched = Number(gm?.watchedCount || 0);
                  const gmWins = Number(gm?.oscarWins || 0);
                  const gmNoms = Number(gm?.oscarNominations || 0);
                  const isMvp = Boolean(collectiveMvpMember && collectiveMvpMember.name === gm.name);
                  return (
                    <button
                      key={gm.name}
                      type="button"
                      onClick={() => setSelectedMemberName(isViewing ? null : gm.name)}
                      className={`group rounded-xl p-2 border text-left transition-all cursor-pointer flex flex-col gap-1.5 ${
                        isViewing
                          ? 'bg-amber-500/20 border-amber-300 shadow-[0_0_16px_rgba(251,191,36,0.3)]'
                          : isMvp
                          ? 'bg-amber-950/35 border-amber-400/60 hover:border-amber-300'
                          : 'bg-black/50 border-zinc-800/90 hover:border-amber-400/55 hover:bg-zinc-900/80'
                      }`}
                    >
                      <div className="flex items-center gap-2 min-w-0">
                        {resolveCollectiveMemberPhotoUrl(gm) ? (
                          <img
                            src={resolveCollectiveMemberPhotoUrl(gm)}
                            alt={gm.name}
                            className={`w-10 h-10 rounded-lg object-cover object-top border shrink-0 transition-all ${
                              gmWatched > 0
                                ? 'border-emerald-400/60'
                                : 'border-zinc-700 grayscale contrast-115 opacity-75'
                            }`}
                          />
                        ) : (
                          <div className="w-10 h-10 rounded-lg bg-zinc-800 border border-amber-400/35 flex items-center justify-center text-base shrink-0">
                            {star.icon}
                          </div>
                        )}
                        <div className="min-w-0 flex-1">
                          <div className="flex items-center justify-between gap-1">
                            <span className="text-[9px] font-mono font-black text-amber-300">
                              #{idx + 1}/{collectiveMembersList.length}
                            </span>
                            <div className="flex items-center gap-1 shrink-0">
                              {gmWins > 0 ? (
                                <span
                                  title={`Oscar: ${gmWins} ${gmWins === 1 ? 'vitória' : 'vitórias'} / ${gmNoms} ${gmNoms === 1 ? 'indicação' : 'indicações'}`}
                                  className="px-1 py-[1px] rounded bg-amber-500/20 border border-amber-400/55 text-amber-200 text-[8px] font-black"
                                >
                                  🏆{gmWins}
                                </span>
                              ) : gmNoms > 0 ? (
                                <span
                                  title={`Oscar: ${gmNoms} ${gmNoms === 1 ? 'indicação' : 'indicações'}`}
                                  className="px-1 py-[1px] rounded bg-sky-500/20 border border-sky-400/50 text-sky-200 text-[8px] font-black"
                                >
                                  🎬{gmNoms}
                                </span>
                              ) : null}
                              {isMvp && (
                                <span className="px-1 py-[1px] rounded bg-amber-400 text-zinc-950 text-[8px] font-black">
                                  👑 MVP
                                </span>
                              )}
                            </div>
                          </div>
                          <p className="text-[11px] font-black text-white leading-tight truncate">
                            {gm.name}
                          </p>
                          <p className="text-[9.5px] font-mono text-zinc-400 truncate">
                            {gm.lifespanLabel || '—'}
                          </p>
                        </div>
                      </div>

                      {topFilm?.title ? (
                        <div className="flex items-center justify-between gap-1 text-[9.5px] font-semibold text-amber-200/95 min-w-0">
                          <span className="truncate">🏆 {topFilm.title}</span>
                          {typeof topFilm.userRating === 'number' && (
                            <span className="font-mono font-black text-amber-300 shrink-0">
                              ★{topFilm.userRating.toFixed(1)}
                            </span>
                          )}
                        </div>
                      ) : fallbackFilm ? (
                        <p className="text-[9.5px] font-semibold text-zinc-400 truncate">
                          🎬 {fallbackFilm}
                        </p>
                      ) : null}

                      <div className="flex items-center justify-between gap-1 text-[9px] font-mono pt-1 border-t border-white/10">
                        <span className={gmWatched > 0 ? 'text-emerald-300 font-black' : 'text-zinc-500'}>
                          {gmWatched} {gmWatched === 1 ? 'visto' : 'vistos'}
                        </span>
                        <span className="text-zinc-500">
                          {gmWatched > 0 ? 'Maior nota' : 'Não visto'}
                        </span>
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
        )}

        <div className="p-5 sm:p-8 grid grid-cols-1 lg:grid-cols-12 gap-6 sm:gap-8">
          {/* ===============================================================
              COLUNA ESQUERDA: Retrato VIP + Dados Biográficos + Stats Pessoais
             =============================================================== */}
          <div className="lg:col-span-4 flex flex-col gap-4">
            {/* Moldura do Retrato */}
            <div
              className="relative aspect-[3/4] rounded-2xl overflow-hidden bg-zinc-900 border-2 shadow-xl"
              style={{
                borderColor: isCouplePrototype
                  ? 'rgba(244, 63, 94, 0.75)'
                  : isCollectiveUnitPrototype
                  ? 'rgba(52, 211, 153, 0.78)'
                  : isDiamond
                  ? '#38bdf8'
                  : accentHex,
              }}
            >
              {isCouplePrototype && !activeMember && !star.selectedSkinUrl && groupMembers.length >= 2 ? (
                <div
                  className={`relative w-full h-full grid grid-cols-2 bg-zinc-900 ${
                    pct < unlockFloor ? 'grayscale contrast-110 brightness-60' : ''
                  }`}
                >
                  <img
                    src={resolveWalkMediaUrl(groupMembers[0]?.photoUrl)}
                    alt={groupMembers[0]?.name}
                    className="w-full h-full object-cover object-top"
                  />
                  <img
                    src={resolveWalkMediaUrl(groupMembers[1]?.photoUrl)}
                    alt={groupMembers[1]?.name}
                    className="w-full h-full object-cover object-top"
                  />
                  {coupleRomance?.leftTag && (
                    <span className="absolute top-12 left-2.5 z-10 px-2 py-0.5 rounded-full bg-rose-950/85 border border-rose-400/55 text-[10px] font-black text-rose-100 shadow">
                      {coupleRomance.leftTag}
                    </span>
                  )}
                  {coupleRomance?.rightTag && (
                    <span className="absolute top-12 right-2.5 z-10 px-2 py-0.5 rounded-full bg-rose-950/85 border border-rose-400/55 text-[10px] font-black text-rose-100 shadow">
                      {coupleRomance.rightTag}
                    </span>
                  )}
                  <div
                    aria-hidden="true"
                    className="pointer-events-none absolute inset-y-0 left-1/2 -translate-x-1/2 w-7 bg-gradient-to-r from-transparent via-black/45 to-transparent"
                  />
                </div>
              ) : displayPortrait ? (
                <div
                  role="button"
                  tabIndex={0}
                  onClick={() => setIsPortraitLightboxOpen(true)}
                  onKeyDown={(e) => e.key === 'Enter' && setIsPortraitLightboxOpen(true)}
                  title="Clique para ver a imagem ampliada em resolução máxima"
                  className="group relative w-full h-full cursor-zoom-in"
                >
                  {useContainPortraitFrame && (
                    <img
                      src={renderedPortraitUrl}
                      alt=""
                      aria-hidden="true"
                      className="absolute inset-0 w-full h-full object-cover blur-xl opacity-30 scale-110 pointer-events-none"
                    />
                  )}
                  <img
                    src={renderedPortraitUrl}
                    alt={displayName}
                    className={`relative w-full h-full ${
                      useContainPortraitFrame ? 'object-contain' : 'object-cover object-top'
                    } ${pct < unlockFloor ? 'grayscale contrast-110 brightness-60' : ''}`}
                  />
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      setIsPortraitLightboxOpen(true);
                    }}
                    title="Abrir imagem ampliada"
                    className="absolute top-12 right-3 z-20 inline-flex items-center gap-1 px-2 py-1 rounded-lg bg-black/75 hover:bg-amber-400 text-zinc-100 hover:text-zinc-950 border border-white/25 text-[10px] font-black shadow-lg backdrop-blur-sm opacity-90 group-hover:opacity-100 transition-all cursor-pointer"
                  >
                    <ZoomIn className="w-3 h-3" />
                    <span>Ampliar</span>
                  </button>
                </div>
              ) : (
                <div
                  className={`w-full h-full flex flex-col items-center justify-center gap-3 p-6 text-center bg-gradient-to-br from-fuchsia-950/80 via-zinc-900 to-cyan-950/80 ${
                    pct < unlockFloor ? 'grayscale contrast-110 brightness-60' : ''
                  }`}
                >
                  <span className="text-7xl drop-shadow-lg">{displayEmojiAvatar || verseOverride?.icon || star.icon}</span>
                  <span className="text-sm font-black text-white">{displayName}</span>
                  {activeMember?.roleLabel && (
                    <span className="text-[11px] font-semibold text-fuchsia-200/90 leading-snug">
                      {activeMember.roleLabel}
                    </span>
                  )}
                </div>
              )}

              <div className="absolute inset-0 bg-gradient-to-t from-black/90 via-black/15 to-transparent" />

              {/* Selo do Álbum e Homenagem */}
              <div className="absolute top-3 left-3 right-3 flex items-center justify-between gap-1.5">
                <div className="flex items-center gap-1.5 flex-wrap">
                  <span className="px-2.5 py-1 rounded-lg bg-black/75 border border-white/15 font-mono text-xs font-black text-amber-300">
                    #{String(star.albumNumber).padStart(3, '0')}
                  </span>
                  {isRisingStar ? (
                    <span
                      tabIndex={0}
                      className="group/portraitRank relative inline-flex items-center gap-1 px-2 py-1 rounded-lg bg-black/85 border border-cyan-300/60 font-mono text-[11px] font-black text-cyan-100 cursor-help focus:outline-none"
                    >
                      <span>RANK {rpgRank}</span>
                      <span className="text-[9px] text-cyan-300">ⓘ</span>
                      <span
                        role="tooltip"
                        className="pointer-events-none opacity-0 translate-y-1 group-hover/portraitRank:opacity-100 group-hover/portraitRank:translate-y-0 group-focus-within/portraitRank:opacity-100 group-focus-within/portraitRank:translate-y-0 transition-all duration-150 absolute left-0 top-full mt-1.5 w-60 z-40 rounded-xl bg-zinc-950/95 border border-cyan-400/55 px-2.5 py-2 text-left font-sans text-[11px] font-medium leading-relaxed text-zinc-100 shadow-2xl whitespace-normal"
                      >
                        <span className="block text-[10px] font-mono font-black uppercase tracking-wider text-cyan-300 mb-0.5">
                          🌟 Estrela em Ascensão ({rpgRank === 'E' ? 'Rank X → X++' : `Rank ${rpgRank}`})
                        </span>
                        {RISING_STAR_RANK_X_TOOLTIP}
                      </span>
                    </span>
                  ) : (
                    <span className="px-2 py-1 rounded-lg bg-black/80 border border-amber-400/50 font-mono text-[11px] font-black text-amber-200">
                      RANK {rpgRank}
                    </span>
                  )}
                  {star.isSimulated && (
                    <span className="px-2 py-1 rounded-lg bg-purple-500/85 border border-purple-300/60 text-[10px] font-black text-white">
                      🧪 PRÉVIA
                    </span>
                  )}
                  {displayIsDeceased && (
                    <span className="px-2 py-1 rounded-lg bg-zinc-900/90 border border-zinc-600/60 text-[10px] font-bold text-zinc-200 flex items-center gap-1">
                      <HeartHandshake className="w-3 h-3 text-amber-300" /> In Memoriam
                    </span>
                  )}
                </div>
                {isCollectiveUnitPrototype && !activeMember && (
                  <span className="px-2 py-1 rounded-lg bg-emerald-950/85 border border-emerald-400/50 text-[10px] font-black text-emerald-100 shrink-0">
                    {uploadedCollectivePhotoUrl
                      ? '📸 Capa do Elenco'
                      : collectiveMvpMember
                      ? `👑 MVP: ${collectiveMvpMember.name.split(' ')[0]}`
                      : '👥 Aliança'}
                  </span>
                )}
              </div>

              <div className="absolute bottom-3 left-3 right-3">
                {((isCouplePrototype && coupleThemeSignature) || isCollectiveUnitPrototype) &&
                  unlocks.immortalUnlocked && (
                  <div className="pointer-events-none text-center mb-1.5 select-none">
                    <span
                      className="text-xl italic font-semibold tracking-wide block leading-none"
                      style={{
                        fontFamily: "'Brush Script MT', 'Segoe Script', 'Snell Roundhand', Georgia, serif",
                        color: isCouplePrototype ? '#fecdd3' : '#fef08a',
                        textShadow: isCouplePrototype
                          ? '0 0 14px #fb7185, 0 2px 6px rgba(0,0,0,0.98)'
                          : '0 0 14px #10b981, 0 2px 6px rgba(0,0,0,0.98)',
                      }}
                    >
                      {isCouplePrototype
                        ? coupleThemeSignature
                        : activeMember?.name || collectiveTheme?.shortLabel || star.name}
                    </span>
                  </div>
                )}
                <div className="flex items-center justify-between gap-2 mb-1.5">
                  <span
                    className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-xs font-black uppercase tracking-wide border"
                    style={{
                      backgroundColor: `${accentHex}26`,
                      borderColor: `${accentHex}66`,
                      color: isDiamond ? '#bae6fd' : '#fef3c7',
                    }}
                  >
                    <span>{star.statusIcon}</span>
                    <span>{star.statusLabel}</span>
                  </span>
                  <span className="font-mono text-xl font-black text-white drop-shadow">
                    {star.percentage}%
                  </span>
                </div>
                <div className="h-2 w-full rounded-full bg-zinc-800/90 overflow-hidden">
                  <div
                    className="h-full rounded-full transition-all duration-700"
                    style={{
                      width: `${Math.max(star.percentage, star.watchedCount > 0 ? 4 : 0)}%`,
                      background: isDiamond
                        ? 'linear-gradient(90deg, #38bdf8, #a855f7, #f59e0b)'
                        : accentHex,
                    }}
                  />
                </div>
              </div>
            </div>

            {!star.isSimulated && star.isStickerUnlocked && (onStick || onUnstick) && (
              <div className="flex flex-wrap items-center gap-2">
                {!star.isStuck && !star.pendingPackId && onStick && (
                  <button
                    type="button"
                    onClick={() => onStick(star.id)}
                    className="flex-1 py-2 px-3 rounded-xl bg-gradient-to-r from-amber-500 to-yellow-400 hover:brightness-110 text-zinc-950 font-black text-xs shadow flex items-center justify-center gap-1.5 cursor-pointer transition-all"
                  >
                    <Sparkles className="w-3.5 h-3.5" />
                    <span>Colar figurinha no álbum</span>
                  </button>
                )}
                {star.isStuck && !star.pendingPackId && star.hasRarityUpgradeToStick && onStick && (
                  <button
                    type="button"
                    onClick={() => onStick(star.id)}
                    className="flex-1 py-2 px-3 rounded-xl bg-gradient-to-r from-amber-400 via-yellow-300 to-amber-400 hover:brightness-110 text-zinc-950 font-black text-xs shadow flex items-center justify-center gap-1.5 cursor-pointer transition-all"
                  >
                    <Sparkles className="w-3.5 h-3.5" />
                    <span>Colar nova edição por cima!</span>
                  </button>
                )}
                {star.isStuck && onUnstick && (
                  <button
                    type="button"
                    onClick={() => onUnstick(star.id)}
                    title="Retirar figurinha colada do álbum"
                    className="flex-1 py-2 px-3 rounded-xl bg-zinc-900/90 hover:bg-rose-950/60 border border-zinc-700/80 hover:border-rose-500/50 text-zinc-300 hover:text-rose-200 font-bold text-xs flex items-center justify-center gap-1.5 cursor-pointer transition-colors"
                  >
                    <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" />
                    <span>Descolar figurinha do álbum</span>
                  </button>
                )}
              </div>
            )}

            {/* ===============================================================
                45%+ : SELETOR DE SKINS (FOTOS REAIS + PC UPLOAD / LINK)
               =============================================================== */}
            <div
              className={`rounded-2xl border p-4 flex flex-col gap-2.5 ${themedSectionPanel(
                'bg-zinc-900/80 border-zinc-800'
              )}`}
            >
              <div className="flex items-center justify-between gap-2">
                <span
                  className={`text-xs font-black uppercase tracking-wider flex items-center gap-1.5 ${
                    isCouplePrototype
                      ? 'text-rose-200'
                      : isCollectiveUnitPrototype
                      ? 'text-emerald-200'
                      : 'text-purple-300'
                  }`}
                >
                  <Palette
                    className={`w-4 h-4 ${
                      isCouplePrototype
                        ? 'text-rose-400'
                        : isCollectiveUnitPrototype
                        ? 'text-emerald-400'
                        : 'text-purple-400'
                    }`}
                  />
                  <span>
                    {isCollectiveUnitPrototype
                      ? 'Capa Principal do Elenco (Computador)'
                      : isDirector
                      ? 'Foto da Figurinha'
                      : 'Skins da Figurinha'}
                  </span>
                </span>
                <span className="text-[10px] font-mono font-bold px-2 py-0.5 rounded bg-zinc-950 border border-zinc-700 text-zinc-300">
                  {unlocks.skinsUnlocked
                    ? isRisingStar
                      ? '✓ Liberado (Rank X • 40%+)'
                      : isCollectiveUnitPrototype
                      ? '✓ Liberado (Rank C • 30%+)'
                      : `✓ Liberado (${isDirector ? '40' : '45'}%+)`
                    : `🔒 ${isRisingStar ? '40' : isDirector ? '40' : isCollectiveUnitPrototype ? '30' : '45'}%`}
                </span>
              </div>

              {!isDirector && !isCollectiveUnitPrototype &&
                (skinOptions.length > 0 ? (
                  <div className="grid gap-1.5 grid-cols-3 sm:grid-cols-5">
                    {skinOptions.map((sk) => {
                      const isSelected =
                        (star.selectedSkinUrl && star.selectedSkinUrl === sk.imageUrl) ||
                        (!star.selectedSkinUrl && sk.id === 'default_portrait');
                      const imgSrc = resolveWalkMediaUrl(sk.imageUrl);
                      return (
                        <button
                          key={sk.id}
                          type="button"
                          disabled={!unlocks.skinsUnlocked}
                          onClick={() =>
                            onUpdatePreferences?.(
                              star.id,
                              sk.kind === 'member'
                                ? { featuredMemberName: sk.label }
                                : {
                                    selectedSkinUrl: sk.id === 'default_portrait' ? null : sk.imageUrl,
                                    selectedSkinLabel: sk.id === 'default_portrait' ? null : sk.label,
                                  },
                              Boolean(star.isSimulated)
                            )
                          }
                          title={`${sk.label} — ${sk.sublabel}`}
                          className={`group relative aspect-[3/4] rounded-lg overflow-hidden border-2 transition-all ${
                            !unlocks.skinsUnlocked
                              ? 'border-zinc-800 opacity-45 grayscale cursor-not-allowed'
                              : isSelected
                              ? 'border-purple-400 ring-2 ring-purple-400/50 scale-[1.04] cursor-pointer'
                              : 'border-zinc-700 hover:border-purple-300/70 cursor-pointer'
                          }`}
                        >
                          <img src={imgSrc} alt={sk.label} className="w-full h-full object-cover object-top" />
                          {sk.kind === 'custom' && (
                            <span className="absolute top-0.5 left-0.5 px-1 rounded bg-purple-600/90 text-[8px] font-black text-white">
                              SUA
                            </span>
                          )}
                          {isSelected && unlocks.skinsUnlocked && (
                            <span className="absolute bottom-0.5 right-0.5 w-3.5 h-3.5 rounded-full bg-purple-400 text-zinc-950 text-[9px] font-black flex items-center justify-center">
                              ✓
                            </span>
                          )}
                        </button>
                      );
                    })}
                  </div>
                ) : (
                  <p className="text-[11px] text-zinc-500">Carregando visuais dos filmes...</p>
                ))}

              {!unlocks.skinsUnlocked ? (
                <p className="text-[11px] text-zinc-400">
                  {isDirector ? (
                    <>
                      Alcance <strong className="text-purple-300">40%</strong> (Take 2: Corte do Diretor) para enviar uma foto do seu computador ou link!
                    </>
                  ) : isComposer ? (
                    <>
                      Alcance <strong className="text-purple-300">45%</strong> (Disco Prateado • Timbre) para escolher visuais ou subir foto do seu computador!
                    </>
                  ) : isCollectiveUnitPrototype ? (
                    <>
                      Alcance <strong className="text-purple-300">30%</strong> (Rank C • Rouba-Cena) para enviar uma foto do seu computador para a Capa Principal do Elenco!
                    </>
                  ) : (
                    <>
                      Alcance <strong className="text-purple-300">45%</strong> (Queridinho dos Holofotes) para escolher visuais ou subir foto do seu computador!
                    </>
                  )}
                </p>
              ) : isCollectiveUnitPrototype ? (
                <div className="flex flex-col gap-2">
                  <div className="flex items-center justify-between gap-2">
                    <p className="text-[11px] text-zinc-400 truncate">
                      Ativa:{' '}
                      <strong className="text-purple-200">
                        {uploadedCollectivePhotoUrl
                          ? star.customSkinLabel || star.selectedSkinLabel || 'Foto do Computador'
                          : collectiveMvpMember
                          ? `MVP • ${collectiveMvpMember.name}`
                          : 'Foto do MVP'}
                      </strong>
                    </p>
                    {uploadedCollectivePhotoUrl && (
                      <button
                        type="button"
                        onClick={() =>
                          onUpdatePreferences?.(
                            star.id,
                            {
                              customSkinUrl: null,
                              customSkinLabel: null,
                              selectedSkinUrl: null,
                              selectedSkinLabel: null,
                            },
                            Boolean(star.isSimulated)
                          )
                        }
                        className="px-2 py-1 rounded-lg bg-zinc-800 hover:bg-zinc-700 border border-zinc-700 text-[10px] font-bold text-zinc-200 cursor-pointer shrink-0"
                      >
                        ↺ Voltar para MVP Original
                      </button>
                    )}
                  </div>

                  <input
                    ref={collectiveFileInputRef}
                    type="file"
                    accept="image/*"
                    disabled={uploadingSkin}
                    onChange={handleFileSkinChange}
                    className="sr-only"
                  />
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      disabled={uploadingSkin}
                      onClick={() => collectiveFileInputRef.current?.click()}
                      className="flex-1 px-3 py-2 rounded-xl bg-zinc-950/90 hover:bg-zinc-900 border border-dashed border-purple-400/55 text-[11.5px] font-bold text-purple-200 flex items-center justify-center gap-2 cursor-pointer transition-colors disabled:opacity-50"
                    >
                      <Upload className="w-4 h-4 text-purple-300" />
                      <span>
                        {uploadingSkin
                          ? 'Enviando imagem...'
                          : uploadedCollectivePhotoUrl
                          ? 'Trocar Capa do Dossiê'
                          : 'Escolher Capa do Dossiê'}
                      </span>
                    </button>
                    {displayPortrait && (
                      <button
                        type="button"
                        onClick={() => setIsPortraitLightboxOpen(true)}
                        title="Ver Capa do Dossiê ampliada em alta definição"
                        className="px-2.5 py-2 rounded-xl bg-emerald-950/85 hover:bg-emerald-900 border border-emerald-400/50 text-[11px] font-bold text-emerald-100 flex items-center gap-1 cursor-pointer shrink-0 transition-colors"
                      >
                        <ZoomIn className="w-3.5 h-3.5 text-emerald-300" />
                        <span>Ampliar</span>
                      </button>
                    )}
                  </div>
                  {crispPortrait.width && crispPortrait.height && (
                    <p className="text-[10px] font-mono text-zinc-400">
                      Resolução original: {crispPortrait.width} × {crispPortrait.height} px
                      {crispPortrait.width >= 800
                        ? ' • ✨ Alta definição'
                        : ' • ⚠️ Resolução baixa (envie uma imagem maior para melhor nitidez)'}
                    </p>
                  )}
                  {skinUploadError && (
                    <p className="text-[11px] font-bold text-rose-300">
                      ⚠️ {skinUploadError}
                    </p>
                  )}
                </div>
              ) : (
                <div className="flex flex-col gap-2">
                  <div className="flex items-center justify-between gap-2">
                    <p className="text-[11px] text-zinc-400 truncate">
                      Ativa:{' '}
                      <strong className="text-purple-200">
                        {skinOptions.find((s) => s.imageUrl === (star.selectedSkinUrl || star.photoUrl))?.label ||
                          star.selectedSkinLabel ||
                          'Retrato Oficial'}
                      </strong>
                    </p>
                    {isDirector ? (
                      star.selectedSkinUrl ? (
                        <button
                          type="button"
                          onClick={() =>
                            onUpdatePreferences?.(
                              star.id,
                              { selectedSkinUrl: null, selectedSkinLabel: null },
                              Boolean(star.isSimulated)
                            )
                          }
                          className="px-2 py-1 rounded-lg bg-zinc-800 hover:bg-zinc-700 border border-zinc-700 text-[10px] font-bold text-zinc-200 cursor-pointer shrink-0"
                        >
                          ↺ Retrato Oficial
                        </button>
                      ) : null
                    ) : (
                      <button
                        type="button"
                        onClick={() => setShowCustomSkinBox((v) => !v)}
                        className="px-2 py-1 rounded-lg bg-purple-500/20 hover:bg-purple-500/30 border border-purple-400/45 text-[10px] font-black text-purple-200 cursor-pointer shrink-0"
                      >
                        {showCustomSkinBox ? 'Fechar' : '+ Foto PC / Link'}
                      </button>
                    )}
                  </div>

                  {(isDirector || showCustomSkinBox) && (
                    <form
                      onSubmit={handleSaveUrlSkin}
                      className="rounded-xl bg-zinc-950/90 border border-purple-500/35 p-2.5 flex flex-col gap-2"
                    >
                      <input
                        type="text"
                        value={customLabelInput}
                        onChange={(e) => setCustomLabelInput(e.target.value)}
                        placeholder="Nome opcional (ex: Bastidores 1994)"
                        className="w-full px-2.5 py-1.5 rounded-lg bg-zinc-900 border border-zinc-800 text-[11px] text-white placeholder-zinc-500 focus:outline-none focus:border-purple-400"
                      />
                      <div className="flex items-center gap-1.5">
                        <div className="relative flex-1">
                          <Link2 className="w-3.5 h-3.5 text-zinc-500 absolute left-2 top-1/2 -translate-y-1/2" />
                          <input
                            type="url"
                            value={customUrlInput}
                            onChange={(e) => setCustomUrlInput(e.target.value)}
                            placeholder="Cole o link da imagem (https://...)"
                            className="w-full pl-7 pr-2 py-1.5 rounded-lg bg-zinc-900 border border-zinc-800 text-[11px] text-white placeholder-zinc-500 focus:outline-none focus:border-purple-400"
                          />
                        </div>
                        <button
                          type="submit"
                          disabled={uploadingSkin || !customUrlInput.trim()}
                          className="px-2.5 py-1.5 rounded-lg bg-purple-500 hover:bg-purple-400 disabled:opacity-50 text-zinc-950 font-black text-[10px] cursor-pointer shrink-0"
                        >
                          Usar Link
                        </button>
                      </div>

                      <label className="w-full px-2.5 py-1.5 rounded-lg bg-zinc-900 hover:bg-zinc-800 border border-dashed border-purple-400/50 text-[11px] font-bold text-purple-200 flex items-center justify-center gap-1.5 cursor-pointer">
                        <Upload className="w-3.5 h-3.5" />
                        <span>{uploadingSkin ? 'Enviando...' : 'Ou escolher imagem do computador'}</span>
                        <input
                          type="file"
                          accept="image/*"
                          disabled={uploadingSkin}
                          onChange={handleFileSkinChange}
                          className="hidden"
                        />
                      </label>
                    </form>
                  )}
                </div>
              )}
            </div>

            {/* ===============================================================
                90%+ : PERSONALIZAÇÃO DA CARTA (AURA + OBRA-PRIMA FAVORITA)
               =============================================================== */}
            <div
              className={`rounded-2xl border p-4 flex flex-col gap-3 ${themedSectionPanel(
                'bg-gradient-to-br from-sky-500/10 via-zinc-900/85 to-zinc-950 border-sky-500/30'
              )}`}
            >
              <div className="flex items-center justify-between gap-2">
                <span
                  className={`text-xs font-black uppercase tracking-wider ${
                    isCouplePrototype
                      ? 'text-amber-200'
                      : isCollectiveUnitPrototype
                      ? 'text-emerald-200'
                      : 'text-sky-300'
                  }`}
                >
                  {isRisingStar
                    ? '🌟 Rank X+ (80%) & Rank X++ (100%)'
                    : isDirector
                    ? '🌟 Take 4 & Take 5 — Gala & Cânone'
                    : isComposer
                    ? '💎 Maestro Imortal • Edição da Orquestra'
                    : isCouplePrototype
                    ? '💎 Edição Assinada do Casal'
                    : isCollectiveUnitPrototype
                    ? '💎 Edição Assinada da Aliança'
                    : '💎 Edição Assinada da Carta'}
                </span>
                <span className="text-[10px] font-mono font-bold px-2 py-0.5 rounded bg-zinc-950 border border-sky-500/35 text-sky-200">
                  {unlocks.immortalUnlocked
                    ? isRisingStar
                      ? '✓ Liberado (Rank X++ • 100%)'
                      : '✓ Ativa'
                    : isRisingStar && unlocks.galaUnlocked
                    ? '⚡ Rank X+ Ativo (Auras em 100%)'
                    : isDirector && unlocks.galaUnlocked
                    ? '🎞️ Gala 80% Ativa (Auras 90%)'
                    : isComposer && unlocks.timelineUnlocked
                    ? '💿 Vinil 75% Ativo (Auras 90%)'
                    : `🔒 ${isRisingStar ? '100' : '90'}%`}
                </span>
              </div>

              {/* Aura da borda — 10 cores (Prisma em 90% + 1 nova cor por ★ extra) */}
              <div>
                <div className="flex items-center justify-between gap-2 mb-1.5">
                  <span className="text-[10px] font-bold uppercase tracking-wider text-zinc-400">
                    Aura Holográfica da Borda (10 Cores)
                  </span>
                  <span className="text-[10px] font-mono text-sky-300 font-bold">
                    {extraStars}★ disponível
                  </span>
                </div>
                <div className="grid grid-cols-2 sm:grid-cols-5 gap-1.5">
                  {IMMORTAL_AURA_LIST.map((aura) => {
                    const selected = currentAura === aura.id;
                    const auraUnlocked = unlocks.immortalUnlocked && extraStars >= aura.requiredStars;
                    return (
                      <button
                        key={aura.id}
                        type="button"
                        disabled={!auraUnlocked}
                        onClick={() =>
                          onUpdatePreferences?.(
                            star.id,
                            { immortalAura: aura.id },
                            Boolean(star.isSimulated)
                          )
                        }
                        title={
                          auraUnlocked
                            ? `${aura.label} (${aura.requiredStars === 0 ? (isRisingStar ? '100%' : '90%') : `${aura.requiredStars}★`})`
                            : `${aura.label} — requer ${
                                !unlocks.immortalUnlocked ? (isRisingStar ? '100%' : '90%') : `${aura.requiredStars}★`
                              }`
                        }
                        className={`p-1.5 rounded-xl border text-[10px] font-bold flex flex-col items-center gap-0.5 transition-all ${
                          !auraUnlocked
                            ? 'border-zinc-800 opacity-45 cursor-not-allowed bg-zinc-950 text-zinc-500'
                            : selected
                            ? 'border-white bg-zinc-800/90 text-white shadow cursor-pointer'
                            : 'border-zinc-700/80 bg-zinc-900/80 text-zinc-300 hover:border-zinc-500 cursor-pointer'
                        }`}
                      >
                        <span
                          className="w-5 h-5 rounded-full border border-white/40"
                          style={{ background: aura.swatch }}
                        />
                        <span className="truncate max-w-full text-[9px]">{aura.shortLabel}</span>
                        <span className="font-mono text-[8px] opacity-80">
                          {auraUnlocked
                            ? aura.requiredStars === 0
                              ? isRisingStar
                                ? '100%'
                                : '90%'
                              : `${aura.requiredStars}★`
                            : `🔒${aura.requiredStars}★`}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Selo Obra-Prima Favorita / Disco de Ouro na Carta */}
              <div>
                <span className="text-[10px] font-bold uppercase tracking-wider text-zinc-400 block mb-1">
                  {isComposer
                    ? '💿 Capa do Vinil LP na Figurinha (75%+)'
                    : `🏆 Obra-Prima Fixada na Figurinha ${
                        isRisingStar ? '(Rank X+ • 80%+)' : isDirector ? '(Take 4 • 80%+)' : ''
                      }`}
                </span>
                <select
                  disabled={
                    !(isDirector
                      ? unlocks.galaUnlocked || unlocks.immortalUnlocked
                      : isComposer
                      ? unlocks.timelineUnlocked || unlocks.immortalUnlocked
                      : unlocks.immortalUnlocked) || star.watchedFilms.length === 0
                  }
                  value={star.signatureMovieId || ''}
                  onChange={(e) =>
                    onUpdatePreferences?.(
                      star.id,
                      { signatureMovieId: Number(e.target.value) },
                      Boolean(star.isSimulated)
                    )
                  }
                  className="w-full px-2.5 py-2 rounded-xl bg-zinc-950 border border-zinc-700 text-xs font-semibold text-zinc-100 disabled:opacity-50 focus:outline-none focus:border-amber-400 cursor-pointer"
                >
                  {star.watchedFilms.length === 0 ? (
                    <option value="">Nenhum filme assistido ainda</option>
                  ) : (
                    star.watchedFilms.map((f) => (
                      <option key={f.movieId} value={f.movieId}>
                        {f.title} {typeof f.userRating === 'number' ? `(★ ${f.userRating.toFixed(1)})` : ''}
                      </option>
                    ))
                  )}
                </select>
              </div>
            </div>

            {/* Identidade Biográfica */}
            <div
              className={`rounded-2xl border p-4 flex flex-col gap-2.5 text-xs ${themedSectionPanel(
                'bg-zinc-900/75 border-zinc-800'
              )}`}
            >
              <div className="flex items-center gap-2 text-zinc-300">
                <Calendar className="w-4 h-4 text-amber-400 shrink-0" />
                <div>
                  <span className="text-zinc-500 block text-[10px] uppercase font-bold tracking-wider">
                    {displayIsDeceased ? 'Legado & Vida' : 'Idade & Nascimento'}
                  </span>
                  <span className="font-semibold text-zinc-100">
                    {displayLifespan || 'Data não informada'}
                    {displayBirthdayBr
                      ? ` • ${displayBirthdayBr}`
                      : activeMember?.age != null && !displayIsDeceased
                      ? ' • Data de nascimento não divulgada'
                      : ''}
                    {displayDeathdayBr ? ` → ✝ ${displayDeathdayBr}` : ''}
                  </span>
                </div>
              </div>

              {(displayPlaceOfBirth || displayNatCodes.length > 0) && (
                <div className="flex items-center gap-2 text-zinc-300">
                  <MapPin className="w-4 h-4 text-emerald-400 shrink-0" />
                  <div>
                    <span className="text-zinc-500 block text-[10px] uppercase font-bold tracking-wider">
                      Origem & Nacionalidade
                    </span>
                    <span className="font-semibold text-zinc-100 inline-flex items-center gap-1.5 flex-wrap">
                      {displayNatCodes.length > 0 && (
                        <span className="inline-flex items-center gap-1">
                          {displayNatCodes.map((code) => (
                            <img
                              key={code}
                              src={`https://flagcdn.com/w40/${String(code).toLowerCase()}.png`}
                              alt={code}
                              className="w-4 h-3 object-cover rounded-[2px] border border-white/20"
                            />
                          ))}
                        </span>
                      )}
                      <span>
                        {displayPlaceOfBirth || displayNatLabel || 'Internacional'}
                      </span>
                    </span>
                  </div>
                </div>
              )}

              <div className="flex items-center gap-2 text-zinc-300">
                <Film className="w-4 h-4 text-sky-400 shrink-0" />
                <div>
                  <span className="text-zinc-500 block text-[10px] uppercase font-bold tracking-wider">
                    Filmes & Estrelas Bônus
                  </span>
                  <span className="font-semibold text-zinc-100">
                    {displayWatchedCount} {displayWatchedCount === 1 ? 'filme catalogado' : 'filmes catalogados'}
                    {star.extraStars > 0 && (
                      <span className="ml-1.5 inline-flex items-center px-1.5 py-0.5 rounded-md bg-amber-500/20 border border-amber-400/40 text-amber-300 text-[10px] font-black">
                        +{star.extraStars} ★ bônus
                      </span>
                    )}
                    {!activeMember && star.watchedCount >= star.ceiling && (
                      <span className="text-amber-300/80 font-normal block text-[11px]">
                        Faltam {star.filmsToNextExtraStar} filme(s) além do teto para +1 ★ (+60 XP)
                      </span>
                    )}
                    {!star.isStickerUnlocked && (
                      <span className="text-zinc-400 font-normal block text-[11px]">
                        Slot bloqueado (0%–{isRisingStar ? '39' : isDirector ? '19' : '14'}%): atinja{' '}
                        {unlockFloor}% para liberar a figurinha
                      </span>
                    )}
                  </span>
                </div>
              </div>

              <div className="flex items-center gap-2 text-zinc-300">
                <Award className="w-4 h-4 text-amber-400 shrink-0" />
                <div>
                  <span className="text-zinc-500 block text-[10px] uppercase font-bold tracking-wider">
                    Oscar & Academia
                  </span>
                  {displayOscarWins > 0 ? (
                    <span className="font-semibold text-amber-300">
                      🏆 {displayOscarWins} {displayOscarWins === 1 ? 'vitória' : 'vitórias'} / {displayOscarNominations}{' '}
                      {displayOscarNominations === 1 ? 'indicação' : 'indicações'}
                    </span>
                  ) : displayOscarNominations > 0 ? (
                    <span className="font-semibold text-blue-300">
                      🎬 {displayOscarNominations}{' '}
                      {displayOscarNominations === 1 ? 'indicação ao Oscar' : 'indicações ao Oscar'}
                    </span>
                  ) : (
                    <span className="font-normal text-zinc-400">
                      Sem indicações registradas na Academia
                    </span>
                  )}
                </div>
              </div>
            </div>

            {/* Membros do Grupo/Dupla OU Placar de Participação do Elenco (Protótipo Unificado) */}
            {isCollectiveUnitPrototype ? (
              <div className={`rounded-2xl border p-4 flex flex-col gap-3 ${collectivePanelClass}`}>
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-amber-300">
                    <Users className="w-4 h-4 text-emerald-400" />
                    <span>Placar do Elenco (Contribuição)</span>
                  </div>
                  <span className="text-[10px] font-mono text-zinc-400">
                    {star.watchedCount} total unif.
                  </span>
                </div>

                <div className="flex flex-col gap-2">
                  {collectiveMembersRanked.map((gm) => {
                    const gmWatched = Number(gm.watchedCount || 0);
                    const gmWins = Number(gm.oscarWins || 0);
                    const gmNoms = Number(gm.oscarNominations || 0);
                    const topRating =
                      typeof gm.topUserFilm?.userRating === 'number'
                        ? gm.topUserFilm.userRating
                        : gm.avgUserRating;
                    const sharePct =
                      star.watchedCount > 0
                        ? Math.min(100, Math.round((gmWatched / star.watchedCount) * 100))
                        : 0;
                    const isMvp = collectiveMvpMember?.name === gm.name;
                    const isViewing = activeMember?.name === gm.name;
                    return (
                      <button
                        key={gm.name}
                        type="button"
                        onClick={() => setSelectedMemberName(isViewing ? null : gm.name)}
                        className={`rounded-xl p-2 border text-left transition-all cursor-pointer flex flex-col gap-1 ${
                          isViewing
                            ? 'bg-amber-500/20 border-amber-300'
                            : 'bg-black/45 border-zinc-800/80 hover:border-amber-400/45'
                        }`}
                      >
                        <div className="flex items-center justify-between gap-1.5 text-[11px]">
                          <span className="font-bold text-zinc-100 truncate flex items-center gap-1">
                            {isMvp && <span title="MVP atual (mais vistos • desempate no mais jovem)">👑</span>}
                            <span className="truncate">{gm.name}</span>
                            {gmWins > 0 ? (
                              <span
                                title={`Oscar: ${gmWins} ${gmWins === 1 ? 'vitória' : 'vitórias'} / ${gmNoms} ${gmNoms === 1 ? 'indicação' : 'indicações'}`}
                                className="text-[9.5px] font-black text-amber-300 shrink-0"
                              >
                                🏆{gmWins}
                              </span>
                            ) : gmNoms > 0 ? (
                              <span
                                title={`Oscar: ${gmNoms} ${gmNoms === 1 ? 'indicação' : 'indicações'}`}
                                className="text-[9.5px] font-black text-sky-300 shrink-0"
                              >
                                🎬{gmNoms}
                              </span>
                            ) : null}
                            {gm.lifespanLabel && (
                              <span className="text-[9.5px] font-mono text-zinc-400 shrink-0">
                                ({gm.lifespanLabel.replace(' anos', 'a')})
                              </span>
                            )}
                          </span>
                          <span className="font-mono text-[10px] shrink-0 text-amber-300 font-black">
                            {gmWatched} {gmWatched === 1 ? 'visto' : 'vistos'}
                            {typeof topRating === 'number' ? ` • ★${topRating.toFixed(1)}` : ''}
                          </span>
                        </div>
                        <div className="h-1.5 w-full rounded-full bg-zinc-900 overflow-hidden">
                          <div
                            className={`h-full rounded-full transition-all ${
                              gmWatched > 0
                                ? 'bg-gradient-to-r from-emerald-400 to-amber-400'
                                : 'bg-zinc-800'
                            }`}
                            style={{ width: `${gmWatched > 0 ? Math.max(10, sharePct) : 0}%` }}
                          />
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>
            ) : groupMembers.length > 0 && (
              <div
                className={`rounded-2xl border p-4 ${
                  isCouplePrototype ? couplePanelClass : 'bg-zinc-900/75 border-zinc-800'
                }`}
              >
                <div className="flex items-center justify-between gap-2 mb-3">
                  <div
                    className={`flex items-center gap-2 text-xs font-bold uppercase tracking-wider ${
                      isCouplePrototype ? 'text-rose-200' : 'text-zinc-300'
                    }`}
                  >
                    {star.alameda === 'casais' ? (
                      <HeartHandshake className="w-4 h-4 text-rose-400" />
                    ) : (
                      <Users className="w-4 h-4 text-purple-400" />
                    )}
                    <span>
                      {isSpecialCouple
                        ? `Integrantes da Família (${groupMembers.length})`
                        : star.alameda === 'casais'
                        ? 'Integrantes do Casal'
                        : 'Integrantes desta Estrela'}
                    </span>
                  </div>
                  {activeMember && (
                    <button
                      type="button"
                      onClick={() => setSelectedMemberName(null)}
                      className="text-[10px] font-bold text-amber-300 hover:text-amber-200 underline cursor-pointer"
                    >
                      Ver conjunto
                    </button>
                  )}
                </div>
                <div className="grid grid-cols-1 gap-2">
                  {groupMembers.map((gm) => {
                    const isViewing = activeMember?.name === gm.name;
                    const isCardProtagonist =
                      star.featuredMemberName === gm.name ||
                      (!star.featuredMemberName && groupMembers[0]?.name === gm.name);
                    return (
                      <div
                        key={gm.name}
                        className={`rounded-xl border transition-all ${
                          isViewing
                            ? 'bg-purple-500/15 border-purple-400/70 shadow'
                            : 'bg-zinc-950/70 border-zinc-800/80 hover:border-zinc-700'
                        }`}
                      >
                        <button
                          type="button"
                          onClick={() => setSelectedMemberName(isViewing ? null : gm.name)}
                          className="w-full flex items-center gap-3 p-2 text-left cursor-pointer"
                          title="Clique para ver biografia e estatísticas deste integrante"
                        >
                          {gm.photoUrl ? (
                            <img
                              src={resolveWalkMediaUrl(gm.photoUrl)}
                              alt={gm.name}
                              className="w-10 h-10 rounded-full object-cover object-top border border-amber-500/40 shrink-0"
                            />
                          ) : (
                            <div className="w-10 h-10 rounded-full bg-zinc-800 border border-fuchsia-400/35 flex items-center justify-center text-base shrink-0">
                              {gm.emojiAvatar || '🎬'}
                            </div>
                          )}
                          <div className="min-w-0 flex-1">
                            <div className="flex items-center gap-1.5">
                              {gm.nationalityCode && (
                                <img
                                  src={`https://flagcdn.com/w40/${String(gm.nationalityCode).toLowerCase()}.png`}
                                  alt={gm.nationalityLabel || gm.nationalityCode}
                                  title={gm.nationalityLabel || ''}
                                  className="w-3.5 h-2.5 object-cover rounded-[2px] border border-white/20 shrink-0"
                                />
                              )}
                              <p className="text-xs font-bold text-zinc-100 truncate">{gm.name}</p>
                              {isCardProtagonist && !verseOverride && !isCouplePrototype && (
                                <span className="px-1.5 py-0.2 rounded bg-amber-500/20 border border-amber-400/45 text-[9px] font-black text-amber-200 shrink-0">
                                  Carta
                                </span>
                              )}
                              {gm.isDeceased && (
                                <span
                                  className="px-1.5 py-0.2 rounded bg-zinc-800 border border-amber-400/40 text-[9px] font-bold text-amber-200 shrink-0"
                                  title="Em Memória"
                                >
                                  🕊️ In Memoriam
                                </span>
                              )}
                            </div>
                            <p className="text-[11px] text-zinc-400 truncate">
                              {verseOverride ? (
                                gm.roleLabel
                              ) : (
                                <>
                                  {gm.watchedCount ?? 0} {(gm.watchedCount ?? 0) === 1 ? 'filme' : 'filmes'}
                                  {typeof gm.avgUserRating === 'number' ? ` • ★ ${gm.avgUserRating.toFixed(1)}` : ''}
                                  {gm.age ? ` • ${gm.age} anos` : ''}
                                  {Number(gm.oscarWins || 0) > 0
                                    ? ` • 🏆 ${gm.oscarWins}W/${gm.oscarNominations || 0}N`
                                    : Number(gm.oscarNominations || 0) > 0
                                      ? ` • 🎬 ${gm.oscarNominations} ind.`
                                      : ''}
                                </>
                              )}
                            </p>
                          </div>
                          <span className="text-[10px] font-bold text-purple-300 shrink-0">
                            {isViewing ? 'Ativo' : 'Ver →'}
                          </span>
                        </button>

                        {!verseOverride && !isCouplePrototype && star.isStickerUnlocked && !isCardProtagonist && onUpdatePreferences && (
                          <div className="px-2 pb-2 pt-0.5 flex justify-end">
                            <button
                              type="button"
                              onClick={() =>
                                onUpdatePreferences(
                                  star.id,
                                  { featuredMemberName: gm.name },
                                  Boolean(star.isSimulated)
                                )
                              }
                              className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-amber-500/15 hover:bg-amber-500/25 border border-amber-400/40 text-[10px] font-bold text-amber-200 cursor-pointer transition-colors"
                            >
                              <RefreshCw className="w-2.5 h-2.5" />
                              <span>Definir foto na carta</span>
                            </button>
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>
            )}
          </div>

          {/* ===============================================================
              COLUNA DIREITA: Bio, Escada 15%-90%, Curiosidades & Posters
             =============================================================== */}
          <div className="lg:col-span-8 flex flex-col gap-5">
            {/* Cabeçalho */}
            <div>
              <div className="flex items-center gap-2 flex-wrap mb-1.5">
                <span
                  className={`text-[11px] font-bold uppercase tracking-wider px-2.5 py-0.5 rounded-md border ${
                    isCouplePrototype
                      ? 'bg-rose-500/20 border-rose-400/45 text-rose-100'
                      : isCollectiveUnitPrototype
                      ? 'bg-gradient-to-r from-emerald-500/20 to-amber-500/15 border-emerald-400/45 text-emerald-100'
                      : 'bg-zinc-900 border-zinc-800 text-amber-400'
                  }`}
                >
                  {verseOverride?.kindLabel
                    ? verseOverride.kindLabel
                    : star.kind === 'director' && star.isNewEraVisionary
                    ? '🌟 Visionário da Nova Era (Diretor & Roteirista)'
                    : star.kind === 'director'
                    ? '🎬✍️ Diretor & Roteirista'
                    : star.kind === 'dublador'
                    ? '🎙️ Lenda da Dublagem'
                    : isComposer
                    ? '🎼 Maestro & Trilhas Sonoras'
                    : isCouplePrototype
                    ? '💑 Edição de Casal'
                    : isCollectiveUnitPrototype
                    ? '🤝 Edição de Elenco Unido'
                    : star.alameda === 'casais'
                    ? '💑 Casal Icônico'
                    : star.kind === 'group'
                    ? '👥 Estrela Coletiva'
                    : '⭐ Estrela Individual'}
                </span>
                {isCollectiveUnitPrototype && (
                  <span className="text-[11px] font-bold px-2.5 py-0.5 rounded-md bg-amber-500/15 border border-amber-400/45 text-amber-200">
                    👥 {collectiveMembersList.filter((m) => Number(m.watchedCount || 0) > 0).length}/
                    {collectiveMembersList.length} em cores
                  </span>
                )}
                {isCouplePrototype && coupleRomance?.statusBadge && (
                  <span className="text-[11px] font-bold px-2.5 py-0.5 rounded-md bg-gradient-to-r from-rose-500/20 to-amber-500/15 border border-rose-400/45 text-rose-100">
                    {coupleRomance.statusBadge}
                  </span>
                )}
                {star.kind === 'director' && star.directorStats?.ceilingTierLabel && (
                  <span className="text-[10px] font-mono font-bold px-2.5 py-0.5 rounded-md bg-cyan-950/60 border border-cyan-400/50 text-cyan-200">
                    🎯 {star.directorStats.ceilingTierLabel}
                  </span>
                )}
                {isRisingStar ? (
                  <span
                    tabIndex={0}
                    className="group/headerRank relative inline-flex items-center gap-1 text-[11px] font-mono font-black px-2.5 py-0.5 rounded-md bg-gradient-to-r from-cyan-500/20 via-amber-500/20 to-rose-500/20 border border-cyan-300/60 text-cyan-100 cursor-help shadow-[0_0_12px_rgba(34,211,238,0.22)] focus:outline-none"
                  >
                    <span>RANK {rpgRank}</span>
                    <span className="text-[9px] text-cyan-200/90">ⓘ</span>
                    <span
                      role="tooltip"
                      className="pointer-events-none opacity-0 translate-y-1 group-hover/headerRank:opacity-100 group-hover/headerRank:translate-y-0 group-focus-within/headerRank:opacity-100 group-focus-within/headerRank:translate-y-0 transition-all duration-150 absolute left-0 top-full mt-2 w-72 z-50 rounded-xl bg-zinc-950/95 border border-cyan-400/55 px-3 py-2.5 text-left font-sans text-[11px] font-medium leading-relaxed text-zinc-100 shadow-2xl whitespace-normal"
                    >
                      <span className="block text-[10px] font-mono font-black uppercase tracking-wider text-cyan-300 mb-1">
                        🌟 Estrela em Ascensão (Rank X → X++)
                      </span>
                      {RISING_STAR_RANK_X_TOOLTIP}
                    </span>
                  </span>
                ) : (
                  <span className="text-[11px] font-mono font-black px-2.5 py-0.5 rounded-md bg-amber-500/15 border border-amber-400/45 text-amber-200">
                    RANK {rpgRank}
                  </span>
                )}
                {displayNatCodes.length > 0 && (
                  <span className="inline-flex items-center gap-1.5 text-[11px] font-bold px-2.5 py-0.5 rounded-md bg-zinc-900 border border-zinc-700/80 text-zinc-200">
                    <span className="inline-flex items-center gap-1">
                      {displayNatCodes.map((code) => (
                        <img
                          key={code}
                          src={`https://flagcdn.com/w40/${String(code).toLowerCase()}.png`}
                          alt={code}
                          className="w-4 h-3 object-cover rounded-[2px]"
                        />
                      ))}
                    </span>
                    {displayNatLabel && <span>{displayNatLabel}</span>}
                  </span>
                )}
                {displayClassLabel && (!isCouplePrototype || activeMember) && (
                  <span className="text-[11px] font-bold px-2.5 py-0.5 rounded-md bg-purple-500/15 border border-purple-400/40 text-purple-200">
                    🎭 {displayClassLabel}
                  </span>
                )}
                {displayOscarWins > 0 && (
                  <span className="text-[11px] font-mono font-bold px-2.5 py-0.5 rounded-md bg-amber-950/60 border border-amber-500/50 text-amber-300">
                    🏆 {displayOscarWins} {displayOscarWins === 1 ? 'VITÓRIA' : 'VITÓRIAS'} / {displayOscarNominations}{' '}
                    {displayOscarNominations === 1 ? 'INDICAÇÃO' : 'INDICAÇÕES'}
                  </span>
                )}
                {displayOscarWins === 0 && displayOscarNominations > 0 && (
                  <span className="text-[11px] font-mono font-bold px-2.5 py-0.5 rounded-md bg-blue-950/60 border border-blue-500/50 text-blue-300">
                    🎬 {displayOscarNominations}{' '}
                    {displayOscarNominations === 1 ? 'INDICAÇÃO AO OSCAR' : 'INDICAÇÕES AO OSCAR'}
                  </span>
                )}
                <span className="text-[11px] font-mono text-zinc-400 px-2 py-0.5 rounded-md bg-zinc-900/70 border border-zinc-800/70">
                  Fonte Bio: {displayBioSource}
                </span>
              </div>
              <div className="flex items-center justify-between gap-3 flex-wrap">
                <h2 className="text-2xl sm:text-3xl font-black text-white tracking-tight flex items-center gap-2.5">
                  <span>{displayEmojiAvatar || verseOverride?.icon || star.icon}</span>
                  <span>{displayName}</span>
                </h2>
                {activeMember && (
                  <button
                    type="button"
                    onClick={() => setSelectedMemberName(null)}
                    className="px-3 py-1 rounded-lg bg-zinc-900 hover:bg-zinc-800 border border-purple-400/45 text-xs font-bold text-purple-200 cursor-pointer"
                  >
                    ← Voltar para {verseOverride?.name || star.name}
                  </button>
                )}
              </div>
              {(activeMember || !isCouplePrototype || coupleRomance?.duration?.dossierLabel) && (
                <p
                  className={`text-sm font-semibold mt-0.5 ${
                    isCouplePrototype
                      ? 'text-rose-200/95'
                      : isCollectiveUnitPrototype
                      ? 'text-emerald-200/95'
                      : 'text-amber-300/90'
                  }`}
                >
                  {activeMember
                    ? activeMember.roleLabel
                    : isCouplePrototype
                    ? coupleRomance?.duration?.dossierLabel
                    : verseOverride?.tagline || star.tagline}
                </p>
              )}
              {!isDirector && displayKnownFor && (
                <p className="text-xs text-zinc-400 mt-1">{displayKnownFor}</p>
              )}
            </div>

            {/* Escada de Progressão */}
            <div
              className={`rounded-2xl border p-4 ${themedSectionPanel('bg-zinc-900/70 border-zinc-800')}`}
            >
              <div className="flex items-center justify-between gap-2 mb-3 flex-wrap">
                <span className="text-xs font-black uppercase tracking-wider text-zinc-200 flex items-center gap-1.5">
                  <Award
                    className={`w-4 h-4 ${
                      isCouplePrototype
                        ? 'text-rose-300'
                        : isCollectiveUnitPrototype
                        ? 'text-emerald-300'
                        : 'text-amber-400'
                    }`}
                  />
                  <span>
                    {isRisingStar
                      ? 'Estrela em Ascensão — 3 Degraus (40% Rank X → 80% Rank X+ → 100% Rank X++)'
                      : isDirector
                      ? 'As 5 Tomadas do Diretor (Take 1: 20% → Take 5: 90%/100%)'
                      : isComposer
                      ? 'Partitura do Maestro (15% → 90%)'
                      : isCouplePrototype
                      ? '💑 Jornada do Casal (15% → 90%)'
                      : isCollectiveUnitPrototype
                      ? '🤝 Jornada da Aliança (15% → 90%)'
                      : 'Jornada na Calçada da Fama (15% → 90%)'}
                  </span>
                </span>
                {star.nextMilestone ? (
                  <span className="text-xs font-semibold text-amber-300 bg-amber-500/10 border border-amber-500/30 px-2.5 py-1 rounded-lg">
                    Falta{star.nextMilestone.remainingFilms === 1 ? '' : 'm'}{' '}
                    <strong>{star.nextMilestone.remainingFilms}</strong> filme
                    {star.nextMilestone.remainingFilms === 1 ? '' : 's'} para{' '}
                    {star.nextMilestone.icon} {star.nextMilestone.label} ({star.nextMilestone.thresholdPct}%)
                  </span>
                ) : (
                  <span className="text-xs font-bold text-sky-300 bg-sky-500/15 border border-sky-400/40 px-2.5 py-1 rounded-lg">
                    💎{' '}
                    {isRisingStar
                      ? 'Rank X++: Platina Máxima Conquistada!'
                      : isDirector
                      ? 'Take 5: Cânone Absoluto Conquistado!'
                      : 'Nível Máximo Imortal Conquistado!'}
                  </span>
                )}
              </div>

              <div
                className={`grid grid-cols-2 sm:grid-cols-3 ${
                  isRisingStar ? 'md:grid-cols-3' : isDirector ? 'md:grid-cols-5' : 'md:grid-cols-6'
                } gap-2`}
              >
                {(star.milestones || []).map((m) => {
                  const customStep = roadmapByPct[m.thresholdPct];
                  return (
                    <div
                      key={m.id}
                      className={`rounded-xl p-2.5 border text-center transition-all ${
                        m.unlocked
                          ? 'bg-zinc-950/90 shadow-md'
                          : 'bg-zinc-950/40 border-zinc-800/70 opacity-60'
                      }`}
                      style={{
                        borderColor: m.unlocked ? `${m.accentHex}88` : undefined,
                        boxShadow: m.unlocked ? `0 0 18px ${m.accentHex}22` : undefined,
                      }}
                    >
                      <div className="text-lg">
                        {(isDirector || isDublador || isCollectiveUnitPrototype) && customStep?.icon ? customStep.icon : m.icon}
                      </div>
                      <div className="font-mono text-xs font-black text-white mt-0.5">
                        {m.thresholdPct}%
                      </div>
                      <div className="text-[10px] font-bold text-zinc-200 leading-tight mt-0.5">
                        {m.label}
                      </div>
                      <div className="text-[9px] text-amber-300/90 font-semibold leading-tight mt-1">
                        {rewardHintByPct[m.thresholdPct] || ''}
                      </div>
                      <div className="text-[10px] font-mono text-zinc-500 mt-1">
                        {m.unlocked ? '✓ Liberado' : `${m.targetCount} ${m.targetCount === 1 ? 'filme' : 'filmes'}`}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* ===============================================================
                BIOGRAFIA + MELHOR FILME / PIOR FILME / MÉDIA (COLAPSÁVEL)
               =============================================================== */}
            {(displayBiography || displayTopFilm || displayWorstFilm || typeof displayAvgRating === 'number') && (
              <div
                className={`rounded-2xl border p-4 sm:p-5 flex flex-col gap-3 ${themedSectionPanel(
                  'bg-zinc-900/60 border-zinc-800/90'
                )}`}
              >
                <div className="flex items-center justify-between gap-2 flex-wrap">
                  <h3 className="text-xs font-black uppercase tracking-wider text-zinc-200 flex items-center gap-1.5">
                    <span>
                      {isCouplePrototype
                        ? '📖 Biografia & Sintonia em Tela'
                        : isCollectiveUnitPrototype
                        ? activeMember
                          ? '📖 Biografia do Integrante'
                          : '📖 História & Desempenho do Elenco'
                        : '📖 Biografia'}
                    </span>
                    {displayBioSource && (
                      <span className="text-[10px] font-mono font-normal text-zinc-400">
                        ({displayBioSource})
                      </span>
                    )}
                  </h3>
                  <button
                    type="button"
                    onClick={() => setIsBioOpen((prev) => !prev)}
                    className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg border text-[11px] font-bold cursor-pointer transition-colors ${
                      isCouplePrototype
                        ? 'bg-rose-950/60 hover:bg-rose-900/70 border-rose-400/35 text-rose-100'
                        : 'bg-zinc-950/90 hover:bg-zinc-800 border-zinc-700/80 text-zinc-200'
                    }`}
                  >
                    {isBioOpen ? (
                      <>
                        <EyeOff className="w-3.5 h-3.5 text-zinc-400" />
                        <span>Ocultar Biografia</span>
                      </>
                    ) : (
                      <>
                        <Eye className="w-3.5 h-3.5 text-amber-300" />
                        <span>Ver Biografia</span>
                      </>
                    )}
                  </button>
                </div>

                {/* Resumo Crítico: Média Geral + Melhor Filme + Pior Filme */}
                <div className="grid grid-cols-1 sm:grid-cols-12 gap-2.5">
                  <div className="sm:col-span-2 rounded-xl bg-zinc-950/80 border border-amber-500/30 p-2.5 flex flex-col justify-between">
                    <span className="text-[10px] font-black uppercase tracking-wider text-amber-300/85">
                      Sua Média
                    </span>
                    <div className="flex flex-col gap-0.5 mt-1">
                      <span className="font-mono text-base font-black text-white">
                        {typeof displayAvgRating === 'number' ? `★ ${displayAvgRating.toFixed(1)}` : '—'}
                      </span>
                      <span className="text-[10px] font-mono text-zinc-400">
                        {displayWatchedCount} {displayWatchedCount === 1 ? 'filme' : 'filmes'}
                      </span>
                    </div>
                  </div>

                  <div className="sm:col-span-5 rounded-xl bg-zinc-950/80 border border-emerald-500/30 p-2.5 flex flex-col justify-between">
                    <span className="text-[10px] font-black uppercase tracking-wider text-emerald-300">
                      🏆 Melhor Filme
                    </span>
                    <div className="mt-1 flex flex-col gap-0.5">
                      <p className="text-xs font-bold text-zinc-100 leading-snug break-words">
                        {displayTopFilm?.title || 'Sem avaliação'}
                      </p>
                      {typeof displayTopFilm?.userRating === 'number' && (
                        <span className="text-[11px] font-mono font-black text-emerald-300">
                          ★ {displayTopFilm.userRating.toFixed(1)}
                        </span>
                      )}
                    </div>
                  </div>

                  <div className="sm:col-span-5 rounded-xl bg-zinc-950/80 border border-rose-500/30 p-2.5 flex flex-col justify-between">
                    <span className="text-[10px] font-black uppercase tracking-wider text-rose-300">
                      📉 Pior Filme
                    </span>
                    <div className="mt-1 flex flex-col gap-0.5">
                      <p className="text-xs font-bold text-zinc-100 leading-snug break-words">
                        {displayWorstFilm?.title || 'Sem avaliação'}
                      </p>
                      {typeof displayWorstFilm?.userRating === 'number' && (
                        <span className="text-[11px] font-mono font-black text-rose-300">
                          ★ {displayWorstFilm.userRating.toFixed(1)}
                        </span>
                      )}
                    </div>
                  </div>
                </div>

                {isBioOpen && displayBiography && (
                  <p className="text-sm text-zinc-200 leading-relaxed whitespace-pre-line animate-fadeIn">
                    {displayBiography}
                  </p>
                )}
              </div>
            )}

            {/* ===============================================================
                15%/20%+ FRASE MARCANTE
               =============================================================== */}
            <div
              className={`rounded-2xl border p-4 sm:p-5 flex flex-col gap-3 ${themedSectionPanel(
                'bg-zinc-900/55 border-zinc-800/90'
              )}`}
            >
              <div className="flex items-center justify-between gap-2">
                <h3
                  className={`text-xs font-black uppercase tracking-wider flex items-center gap-1.5 ${
                    isCouplePrototype
                      ? 'text-rose-200'
                      : isCollectiveUnitPrototype
                      ? 'text-emerald-200'
                      : 'text-amber-300'
                  }`}
                >
                  <Quote
                    className={`w-4 h-4 ${
                      isCouplePrototype
                        ? 'text-rose-400'
                        : isCollectiveUnitPrototype
                        ? 'text-emerald-400'
                        : 'text-amber-400'
                    }`}
                  />
                  <span>
                    {isDirector
                      ? 'Frase de Set'
                      : isCouplePrototype
                      ? 'Frase do Casal'
                      : isCollectiveUnitPrototype
                      ? 'Frase do Elenco'
                      : 'Frase Marcante'}
                  </span>
                </h3>
                <span className="text-[10px] font-mono font-bold text-zinc-400">
                  {unlocks.quoteUnlocked
                    ? isRisingStar
                      ? '🌟 Desbloqueada (Rank X • 40%+)'
                      : isDirector
                      ? '🎬 Desbloqueada (20%+)'
                      : isComposer
                      ? '🎼 Desbloqueada (15%+)'
                      : '🎟️ Desbloqueada (15%+)'
                    : isRisingStar
                    ? '🔒 40%'
                    : isDirector
                    ? '🔒 20%'
                    : '🔒 15%'}
                </span>
              </div>

              {unlocks.quoteUnlocked ? (
                <div
                  className={`flex items-start gap-2.5 text-sm italic border rounded-xl p-3.5 ${
                    isCouplePrototype
                      ? 'text-rose-100 bg-gradient-to-r from-rose-950/65 via-pink-950/40 to-amber-950/20 border-rose-400/35'
                      : isCollectiveUnitPrototype
                      ? 'text-emerald-50 bg-gradient-to-r from-emerald-950/70 via-teal-950/45 to-amber-950/25 border-emerald-400/35'
                      : 'text-amber-100 bg-amber-500/10 border-amber-500/25'
                  }`}
                >
                  <Quote
                    className={`w-4 h-4 shrink-0 mt-0.5 ${
                      isCouplePrototype
                        ? 'text-rose-400'
                        : isCollectiveUnitPrototype
                        ? 'text-emerald-400'
                        : 'text-amber-400'
                    }`}
                  />
                  <span>"{displayQuote}"</span>
                </div>
              ) : (
                <DossierLockBanner
                  requiredPct={isRisingStar ? 40 : isDirector ? 20 : 15}
                  tierTitle={
                    isRisingStar
                      ? 'Estágio 1: Rank X (40%)'
                      : isDirector
                      ? 'Take 1: Claquete Inicial'
                      : isComposer
                      ? '1º Compasso • Prelúdio'
                      : 'Teste de Elenco'
                  }
                  rewardLabel={isDirector ? 'Frase de Set' : 'Frase Marcante'}
                />
              )}
            </div>

            {/* ===============================================================
                CURIOSIDADES: DUBLADORES (30% ÚNICA) / CASAIS (30% + 60% ROMANCE) / ATORES (30% & 60%) / DIRETORES (40% & 80%)
               =============================================================== */}
            {((Array.isArray(displayCuriosities) && displayCuriosities.length > 0) ||
              isCouplePrototype) && (
              <div
                className={`rounded-2xl border p-4 flex flex-col gap-3 ${themedSectionPanel(
                  'bg-zinc-900/55 border-zinc-800/90'
                )}`}
              >
                <div className="flex items-center justify-between gap-2 flex-wrap">
                  <h3
                    className={`text-xs font-black uppercase tracking-wider flex items-center gap-1.5 ${
                      isCouplePrototype
                        ? 'text-rose-200'
                        : isCollectiveUnitPrototype
                        ? 'text-emerald-200'
                        : 'text-purple-300'
                    }`}
                  >
                    <Sparkles
                      className={`w-4 h-4 ${
                        isCouplePrototype
                          ? 'text-rose-400'
                          : isCollectiveUnitPrototype
                          ? 'text-emerald-400'
                          : 'text-purple-400'
                      }`}
                    />
                    <span>
                      {verseOverride
                        ? activeVerse.id === 'terra_365_casal'
                          ? 'História no YouTube & Homenagem (Terra 365)'
                          : 'Crônicas Terra 365-X'
                        : isDublador
                        ? 'Curiosidade de Dublagem'
                        : isCouplePrototype
                        ? 'Curiosidade & Linha do Amor'
                        : isCollectiveUnitPrototype
                        ? 'Curiosidade do Elenco'
                        : 'Curiosidades de Bastidores'}
                    </span>
                  </h3>
                  <span className="text-[10px] font-mono font-bold text-zinc-400">
                    {isComposer
                      ? unlocks.curiosity1Unlocked
                        ? displayCuriosities.length === 1
                          ? '🎼 Liberada (30%+)'
                          : `🎼 ${displayCuriosities.length} liberadas (30%+)`
                        : '🔒 Libera em 30%'
                      : isDublador
                      ? pct >= 30
                        ? '🔍 Liberada (30%+)'
                        : '🔒 Libera em 30%'
                      : isDirector
                      ? '🎬 40% (#1) • 80% (#2–#3)'
                      : isCouplePrototype
                      ? '💑 30% Curiosidade • 60% Linha do Tempo'
                      : isCollectiveUnitPrototype
                      ? unlocks.curiosity1Unlocked
                        ? '🔍 Liberada (45%+ • Rank B)'
                        : '🔒 Libera em 45% (Rank B)'
                      : '🎭 30% (#1) • 60% (#2–#3)'}
                  </span>
                </div>

                {isComposer ? (
                  unlocks.curiosity1Unlocked ? (
                    <ul className="space-y-2">
                      {displayCuriosities.slice(0, 3).map((fact, idx) => (
                        <li
                          key={idx}
                          className="flex items-start gap-2.5 text-xs sm:text-sm text-zinc-200 bg-zinc-950/60 border border-indigo-500/25 rounded-xl p-3"
                        >
                          <span className="text-amber-300 font-black mt-0.5 shrink-0">
                            {displayCuriosities.length === 1 ? '🎹' : `🎼 #${idx + 1}`}
                          </span>
                          <span>{fact}</span>
                        </li>
                      ))}
                    </ul>
                  ) : (
                    <DossierLockBanner
                      requiredPct={30}
                      tierTitle="Fita Demo (30%)"
                      rewardLabel={
                        displayCuriosities.length === 1
                          ? 'Curiosidade do Maestro'
                          : 'Curiosidades de Bastidores'
                      }
                    />
                  )
                ) : (
                <ul className="space-y-2">
                  {/* Curiosidade #1 (Dubladores 30%+ / Atores 30%+ / Diretores 40%+) */}
                  {displayCuriosities[0] && (
                    unlocks.curiosity1Unlocked ? (
                      <li
                        className={`flex items-start gap-2.5 text-xs sm:text-sm text-zinc-200 rounded-xl p-3 border ${
                          isCouplePrototype
                            ? 'bg-[#12080e]/85 border-rose-400/25'
                            : 'bg-zinc-950/60 border-zinc-800'
                        }`}
                      >
                        <span
                          className={`font-black mt-0.5 shrink-0 ${
                            isCouplePrototype
                              ? 'text-rose-300'
                              : isCollectiveUnitPrototype
                              ? 'text-emerald-300'
                              : 'text-sky-300'
                          }`}
                        >
                          {isDublador ? '🎙️' : isCouplePrototype ? '💑' : isCollectiveUnitPrototype ? '🤝' : '🎬 #1'}
                        </span>
                        <span>{displayCuriosities[0]}</span>
                      </li>
                    ) : (
                      <li>
                        <DossierLockBanner
                          requiredPct={isDirector ? 40 : isCollectiveUnitPrototype ? 45 : 30}
                          tierTitle={
                            isRisingStar
                              ? 'Estágio 1: Rank X (40%)'
                              : isDirector
                              ? 'Take 2: Corte do Diretor'
                              : isCollectiveUnitPrototype
                              ? 'Queridinho dos Holofotes (Rank B)'
                              : 'Rouba-Cena'
                          }
                          rewardLabel={
                            isDublador
                              ? 'Curiosidade de Dublagem'
                              : isCollectiveUnitPrototype
                              ? 'Curiosidade do Elenco'
                              : 'Curiosidade #1'
                          }
                        />
                      </li>
                    )
                  )}

                  {/* Curiosidades #2 e #3 (ou Bloco Especial do Casal em 60%+; dubladores usam apenas a 1ª) */}
                  {isCouplePrototype ? (
                    unlocks.curiosities23Unlocked ? (
                      <CoupleLoveMilestoneBlock star={star} />
                    ) : (
                      <li>
                        <DossierLockBanner
                          requiredPct={60}
                          tierTitle="Estrela na Calçada"
                          rewardLabel="História do Casal, Casamento & Química em Tela"
                        />
                      </li>
                    )
                  ) : (
                    !isDublador && !isCollectiveUnitPrototype && displayCuriosities.length > 1 && (
                    unlocks.curiosities23Unlocked ? (
                      displayCuriosities.slice(1).map((fact, idx) => (
                        <li
                          key={idx}
                          className={`flex items-start gap-2.5 text-xs sm:text-sm rounded-xl p-3 border ${
                            verseOverride && idx === displayCuriosities.slice(1).length - 1
                              ? 'bg-gradient-to-r from-emerald-950/70 via-zinc-950/80 to-amber-950/60 border-emerald-400/40 text-emerald-50'
                              : 'text-zinc-200 bg-zinc-950/60 border-amber-500/20'
                          }`}
                        >
                          <span className="text-amber-400 font-black mt-0.5 shrink-0">
                            🌟 #{idx + 2}
                          </span>
                          <span>{fact}</span>
                        </li>
                      ))
                    ) : (
                      <li>
                        <DossierLockBanner
                          requiredPct={isDirector ? 80 : 60}
                          tierTitle={
                            isRisingStar
                              ? 'Estágio 2: Rank X+ (80%)'
                              : isDirector
                              ? 'Take 4: Sessão de Gala 70mm'
                              : 'Estrela na Calçada'
                          }
                          rewardLabel="Curiosidades #2 e #3"
                        />
                      </li>
                    )
                  ))}
                </ul>
                )}
              </div>
            )}

            {/* ELENCO UNIFICADO (60%+ / RANK A): SÍNTESE DA ALIANÇA & RADAR DO ELENCO */}
            {isCollectiveUnitPrototype && (() => {
              const synthesisUnlocked = Boolean(unlocks.curiosities23Unlocked);
              const unseenMembers = collectiveMembersList.filter(
                (m) => Number(m.watchedCount || 0) === 0
              );
              const discoveredCount = Math.max(0, collectiveMembersList.length - unseenMembers.length);
              return (
              <div className="rounded-2xl bg-gradient-to-br from-[#0b1f16]/90 via-zinc-900/90 to-[#1b1407]/90 border border-amber-400/35 p-4 sm:p-5 flex flex-col gap-3">
                <div className="flex items-center justify-between gap-2 flex-wrap">
                  <h3 className="text-xs font-black uppercase tracking-wider text-amber-300 flex items-center gap-1.5">
                    <Sparkles className="w-4 h-4 text-emerald-400" />
                    <span>🌟 Síntese da Aliança &amp; Radar do Elenco</span>
                  </h3>
                  <span
                    className={`text-[10px] font-mono font-bold ${
                      synthesisUnlocked ? 'text-emerald-300' : 'text-zinc-400'
                    }`}
                  >
                    {synthesisUnlocked ? '✓ Liberado (60%+ • Rank A)' : '🔒 Libera em 60% (Rank A)'}
                  </span>
                </div>

                {!synthesisUnlocked ? (
                  <DossierLockBanner
                    requiredPct={60}
                    tierTitle="Estrela na Calçada (Rank A)"
                    rewardLabel="Síntese da Aliança, Radar do MVP & Termômetro do Elenco"
                  />
                ) : (
                <>
                  <div className="rounded-xl bg-black/40 border border-amber-400/20 px-3 py-2 flex items-center justify-between gap-3 flex-wrap text-[11px]">
                    <span className="font-bold text-zinc-200">
                      🎨 Termômetro do Elenco:{' '}
                      <strong className="text-emerald-300">
                        {discoveredCount}/{collectiveMembersList.length} em cores
                      </strong>
                      {unseenMembers.length > 0 && (
                        <span className="text-zinc-400 font-normal">
                          {' '}
                          • {unseenMembers.length} ainda P&amp;B
                        </span>
                      )}
                    </span>
                    <span className="font-mono font-bold text-amber-300">
                      {typeof star.avgUserRating === 'number'
                        ? `Média ★ ${star.avgUserRating.toFixed(1)}`
                        : 'Sem média ainda'}
                    </span>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                    <div className="rounded-xl bg-black/45 border border-amber-400/30 p-3 flex flex-col gap-0.5">
                      <span className="text-[10px] font-mono uppercase text-amber-300/90 font-bold">
                        👑 MVP do Elenco
                      </span>
                      <span className="text-sm font-black text-white truncate">
                        {collectiveMvpMember ? collectiveMvpMember.name : 'Sem filmes vistos'}
                      </span>
                      <span className="text-[11px] font-mono text-zinc-400">
                        {collectiveMvpMember
                          ? `${collectiveMvpMember.watchedCount} ${collectiveMvpMember.watchedCount === 1 ? 'visto' : 'vistos'}${collectiveMvpMember.lifespanLabel ? ` • ${collectiveMvpMember.lifespanLabel}` : ''}`
                          : 'Assista ao 1º filme do grupo'}
                      </span>
                    </div>

                    <div className="rounded-xl bg-black/45 border border-sky-400/30 p-3 flex flex-col gap-0.5">
                      <span className="text-[10px] font-mono uppercase text-sky-300/90 font-bold">
                        🎯 Próximo Rank
                      </span>
                      <span className="text-sm font-black text-white">
                        {collectiveNextMilestone
                          ? `Rank ${collectiveNextRankCode} (${collectiveNextMilestone.thresholdPct}%)`
                          : `Rank ${rpgRank} Máximo`}
                      </span>
                      <span className="text-[11px] font-mono text-zinc-400">
                        {collectiveNextMilestone
                          ? `${
                              collectiveNextMilestone.remainingFilms === 1
                                ? 'Falta 1 filme'
                                : `Faltam ${collectiveNextMilestone.remainingFilms} filmes`
                            } (${star.watchedCount}/${star.ceiling})`
                          : `${star.watchedCount}/${star.ceiling} assistidos (${pct}%)`}
                      </span>
                    </div>

                    <div className="rounded-xl bg-black/45 border border-emerald-400/30 p-3 flex flex-col gap-0.5">
                      <span className="text-[10px] font-mono uppercase text-emerald-300/90 font-bold">
                        🔍 Ainda Sem Filme Visto
                      </span>
                      <span className="text-sm font-black text-white truncate">
                        {unseenMembers.length === 0
                          ? 'Elenco 100% descoberto!'
                          : `${unseenMembers.length} integrante${unseenMembers.length === 1 ? '' : 's'}`}
                      </span>
                      <span className="text-[11px] font-mono text-zinc-400 truncate">
                        {unseenMembers.length === 0
                          ? 'Todos já têm nota no catálogo'
                          : unseenMembers.map((m) => m.name.split(' ')[0]).join(', ')}
                      </span>
                    </div>
                  </div>
                </>
                )}
              </div>
              );
            })()}

            {/* ===============================================================
                DUBLADORES (60%+): VOZES MARCANTES — MESA DE SOM & BORDÕES
               =============================================================== */}
            {isDublador && (() => {
              const voiceClips = Array.isArray(star.voiceClips) ? star.voiceClips : [];
              const voiceUnlocked = isVoicePanelUnlocked;
              const meta60Target = Math.max(1, Math.round(0.6 * Number(star.ceiling || 25)));

              return (
                <div className="rounded-2xl bg-gradient-to-br from-amber-500/12 via-zinc-900/90 to-rose-500/8 border border-amber-400/35 p-4 sm:p-5 flex flex-col gap-3">
                  <div className="flex items-center justify-between gap-2 flex-wrap">
                    <h3 className="text-xs font-black uppercase tracking-wider text-amber-300 flex items-center gap-1.5">
                      <Mic className="w-4 h-4 text-amber-400" />
                      <span>🎙️ Vozes Marcantes — Mesa de Som &amp; Bordões</span>
                    </h3>
                    {voiceUnlocked ? (
                      <span className="text-[10px] font-mono font-black px-2 py-0.5 rounded-lg bg-emerald-500/20 border border-emerald-400/45 text-emerald-300">
                        ✓ 60% LIBERADO
                      </span>
                    ) : (
                      <span className="text-[10px] font-mono font-bold px-2 py-0.5 rounded-lg bg-zinc-950/85 border border-amber-500/35 text-amber-200/90">
                        🔒 Meta oficial: 60% ({meta60Target} filmes)
                      </span>
                    )}
                  </div>

                  {!voiceUnlocked ? (
                    <DossierLockBanner
                      requiredPct={60}
                      tierTitle={`Estrela na Calçada • ${meta60Target} filmes`}
                      rewardLabel={
                        voiceClips.length > 0
                          ? `Mesa de Som (${voiceClips.length} ${voiceClips.length === 1 ? 'áudio' : 'áudios'})`
                          : 'Mesa de Som & Bordões'
                      }
                    />
                  ) : (
                    <>
                      {audioError && (
                        <div className="rounded-xl bg-rose-500/15 border border-rose-400/40 px-3 py-2 text-xs text-rose-200 font-semibold">
                          {audioError}
                        </div>
                      )}

                      {voiceClips.length > 0 ? (
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                          {voiceClips.map((clip) => {
                            const isPlaying = playingClipId === clip.id;
                            return (
                              <button
                                key={clip.id}
                                type="button"
                                onClick={() => handleToggleVoiceClip(clip)}
                                className={`text-left rounded-xl p-3 border transition-all cursor-pointer flex items-center justify-between gap-3 ${
                                  isPlaying
                                    ? 'bg-amber-500/20 border-amber-400 shadow-[0_0_20px_rgba(245,158,11,0.28)]'
                                    : 'bg-zinc-950/80 border-zinc-800 hover:border-amber-400/55 hover:bg-zinc-900/90'
                                }`}
                              >
                                <div className="flex items-center gap-2.5 min-w-0">
                                  <span
                                    className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 border ${
                                      isPlaying
                                        ? 'bg-amber-400 text-zinc-950 border-amber-200'
                                        : 'bg-amber-500/15 text-amber-300 border-amber-400/40'
                                    }`}
                                  >
                                    {isPlaying ? (
                                      <Square className="w-3.5 h-3.5 fill-current" />
                                    ) : (
                                      <Play className="w-4 h-4 fill-current ml-0.5" />
                                    )}
                                  </span>
                                  <div className="min-w-0">
                                    <p className="text-xs font-black text-white truncate">
                                      {clip.character ? `“${clip.title}”` : clip.title}
                                    </p>
                                    {(clip.character || clip.workTitle) && (
                                      <p className="text-[10px] font-mono text-zinc-400 truncate mt-0.5">
                                        {[clip.character, clip.workTitle].filter(Boolean).join(' • ')}
                                      </p>
                                    )}
                                  </div>
                                </div>

                                {isPlaying ? (
                                  <div className="flex items-end gap-0.5 h-5 shrink-0 pr-1" aria-hidden="true">
                                    <span className="w-1 bg-amber-300 rounded-full animate-pulse h-2.5" />
                                    <span className="w-1 bg-amber-400 rounded-full animate-bounce h-5" />
                                    <span className="w-1 bg-amber-300 rounded-full animate-pulse h-3.5" />
                                    <span className="w-1 bg-amber-400 rounded-full animate-bounce h-4" />
                                  </div>
                                ) : (
                                  <Volume2 className="w-4 h-4 text-zinc-500 shrink-0" />
                                )}
                              </button>
                            );
                          })}
                        </div>
                      ) : (
                        <div className="rounded-xl bg-zinc-950/60 border border-zinc-800/80 px-3.5 py-3 text-xs text-zinc-400 flex items-center gap-2">
                          <Volume2 className="w-4 h-4 text-zinc-500 shrink-0" />
                          <span>Nenhum áudio cadastrado no banco de vozes ainda para este dublador.</span>
                        </div>
                      )}
                    </>
                  )}
                </div>
              );
            })()}

            {/* ===============================================================
                COMPOSITORES: SPOTIFY EMBED + ASSINATURA SONORA + EQUALIZADOR
               =============================================================== */}
            {isComposer && (() => {
              const watchedList = Array.isArray(star.watchedFilms) ? star.watchedFilms : [];
              const chosenVinylFilm =
                (star.signatureFilm &&
                  watchedList.find((wf) => Number(wf.movieId) === Number(star.signatureFilm.movieId))) ||
                star.signatureFilm ||
                watchedList[0] ||
                null;
              const activeVinylTitle = chosenVinylFilm?.title || star.knownFor?.split('•')?.[0]?.trim() || star.name;
              const searchSoundtrackQuery = encodeURIComponent(`${star.name} ${activeVinylTitle} soundtrack`);
              const compStats = star.composerStats || null;
              const genreChannels = Array.isArray(compStats?.genreChannels) ? compStats.genreChannels : [];
              const signatures = Array.isArray(star.composerSignatures) ? star.composerSignatures.slice(0, 3) : [];
              const spotifyTracks = (Array.isArray(star.spotifyTracks) ? star.spotifyTracks : []).slice(0, 3);
              const spotifyArtistId = star.spotifyArtistId || null;
              const hasSpotifyEmbedData =
                ENABLE_SPOTIFY_EMBED_PLAYER && spotifyTracks.length > 0;

              const resolveSpotifyTrackPayload = (targetKey) => {
                const rawIdx = String(targetKey || '').startsWith('track:')
                  ? Number(String(targetKey).split(':')[1] || 0)
                  : 0;
                const tIdx =
                  Number.isFinite(rawIdx) && rawIdx >= 0 && rawIdx < spotifyTracks.length ? rawIdx : 0;
                const trObj = spotifyTracks[tIdx] || spotifyTracks[0] || null;
                const embedSrc = trObj?.id
                  ? `https://open.spotify.com/embed/track/${trObj.id}?utm_source=generator&theme=0`
                  : null;
                const extHref = trObj?.id
                  ? `https://open.spotify.com/track/${trObj.id}`
                  : spotifyArtistId
                  ? `https://open.spotify.com/artist/${spotifyArtistId}`
                  : `https://open.spotify.com/search/${searchSoundtrackQuery}`;
                return {
                  tIdx,
                  trObj,
                  embedSrc,
                  extHref,
                  payload: embedSrc
                    ? {
                        kind: 'spotify',
                        sourceStarId: star.id,
                        spotifyEmbedUrl: embedSrc,
                        externalUrl: extHref,
                        title: `${trObj?.title || star.name}${trObj?.movie ? ` (${trObj.movie})` : ''}`,
                        universeTitle: star.name,
                        universeIcon: '🎼',
                        tier: star.statusTierKey || 'gold',
                      }
                    : null,
                };
              };

              const activeSpotifyData = resolveSpotifyTrackPayload(selectedSpotifyKey);
              const selectedTrackIdx = activeSpotifyData.tIdx;
              const spotifyEmbedSrc = activeSpotifyData.embedSrc;
              const spotifyExternalHref = activeSpotifyData.extHref;
              const isPinnedInGlobalPlayer = Boolean(
                floatingTrackSnapshot?.kind === 'spotify' &&
                  floatingTrackSnapshot?.sourceStarId
              );

              const handleSelectComposerTrack = (nextKey) => {
                setSelectedSpotifyKey(nextKey);
                if (isPinnedInGlobalPlayer) {
                  const nextInfo = resolveSpotifyTrackPayload(nextKey);
                  if (nextInfo.payload) {
                    playUniverseMusicTrack(nextInfo.payload);
                  }
                }
              };

              const eqPalette = [
                { bar: '#34d399', text: 'text-emerald-300', border: 'border-emerald-400/35' },
                { bar: '#38bdf8', text: 'text-sky-300', border: 'border-sky-400/35' },
                { bar: '#fbbf24', text: 'text-amber-300', border: 'border-amber-400/35' },
                { bar: '#c084fc', text: 'text-purple-300', border: 'border-purple-400/35' },
                { bar: '#fb7185', text: 'text-rose-300', border: 'border-rose-400/35' },
                { bar: '#818cf8', text: 'text-indigo-300', border: 'border-indigo-400/35' },
              ];

              return (
                <div className="flex flex-col gap-4">
                  {/* 1. Estúdio do Maestro — Tocador Spotify + Links (30%+) */}
                  <div className="rounded-2xl bg-gradient-to-br from-emerald-500/10 via-zinc-900/90 to-indigo-500/15 border border-emerald-400/35 p-4 sm:p-5 flex flex-col gap-3">
                    <div className="flex items-center justify-between gap-2 flex-wrap">
                      <h3 className="text-xs font-black uppercase tracking-wider text-emerald-300 flex items-center gap-1.5">
                        <Volume2 className="w-4 h-4 text-emerald-300" />
                        <span>
                          {hasSpotifyEmbedData
                            ? '🎧 Estúdio do Maestro — Player Spotify & Links'
                            : '🎧 Estúdio do Maestro — Links Musicais'}
                        </span>
                      </h3>
                      <span className="text-[10px] font-mono font-bold text-zinc-400">
                        {unlocks.curiosity1Unlocked ? '🎼 Liberado (30%+)' : '🔒 Libera em 30%'}
                      </span>
                    </div>

                    {unlocks.curiosity1Unlocked ? (
                      <div className="flex flex-col gap-3">
                        {hasSpotifyEmbedData && spotifyEmbedSrc && (
                          <div className="rounded-2xl bg-zinc-950/90 border border-emerald-500/30 p-3 flex flex-col gap-2.5">
                            <div className="flex flex-wrap items-center gap-1.5">
                              {spotifyTracks.map((tr, idx) => {
                                const key = `track:${idx}`;
                                const isActive = selectedTrackIdx === idx;
                                return (
                                  <button
                                    key={tr.id}
                                    type="button"
                                    onClick={() => handleSelectComposerTrack(key)}
                                    className={`px-2.5 py-1 rounded-lg border text-[11px] font-bold transition-all cursor-pointer flex items-center gap-1.5 ${
                                      isActive
                                        ? 'bg-emerald-500/20 border-emerald-400 text-emerald-200 shadow'
                                        : 'bg-zinc-900/90 border-zinc-800 text-zinc-400 hover:text-zinc-200 hover:border-zinc-600'
                                    }`}
                                  >
                                    <span>🎵 {tr.title}</span>
                                    {tr.movie && (
                                      <span className="text-[10px] opacity-75 font-normal">
                                        ({tr.movie})
                                      </span>
                                    )}
                                  </button>
                                );
                              })}
                            </div>

                            <iframe
                              key={spotifyEmbedSrc}
                              title={`Spotify Player - ${star.name}`}
                              src={spotifyEmbedSrc}
                              width="100%"
                              height={152}
                              frameBorder="0"
                              allowFullScreen
                              allow="autoplay; clipboard-write; encrypted-media; fullscreen; picture-in-picture"
                              loading="lazy"
                              className="w-full rounded-xl bg-black"
                            />
                          </div>
                        )}

                        <div className="flex flex-wrap items-center justify-between gap-2.5 px-1">
                          <span className="text-[11px] text-zinc-400">
                            Se aparecer <strong className="text-zinc-200">Prévia</strong>, o player depende da sessão logada no Spotify sem bloqueio de cookies de terceiros.
                          </span>
                          <div className="flex flex-wrap items-center gap-2 shrink-0 ml-auto">
                            {hasSpotifyEmbedData && spotifyEmbedSrc && (
                              <button
                                type="button"
                                onClick={() => {
                                  if (isPinnedInGlobalPlayer && floatingTrackSnapshot?.sourceStarId === star.id) {
                                    stopUniverseMusicPlayer();
                                  } else if (activeSpotifyData.payload) {
                                    playUniverseMusicTrack(activeSpotifyData.payload);
                                  }
                                }}
                                title={
                                  isPinnedInGlobalPlayer && floatingTrackSnapshot?.sourceStarId === star.id
                                    ? 'Fixado: ao trocar de trilha acima ela atualiza automaticamente no player flutuante. Clique para desafixar.'
                                    : 'Fixa esta trilha no player flutuante global (o mesmo usado nos Universos) para continuar visível pelo resto do app'
                                }
                                className={`px-3 py-1.5 rounded-xl border text-[11px] font-bold inline-flex items-center gap-1 transition-colors cursor-pointer ${
                                  isPinnedInGlobalPlayer && floatingTrackSnapshot?.sourceStarId === star.id
                                    ? 'bg-amber-400 text-zinc-950 border-amber-300 shadow'
                                    : 'bg-amber-500/15 hover:bg-amber-500/25 border-amber-400/45 text-amber-200'
                                }`}
                              >
                                <Pin className="w-3 h-3 shrink-0" />
                                <span>
                                  {isPinnedInGlobalPlayer && floatingTrackSnapshot?.sourceStarId === star.id
                                    ? '✓ Fixado (Troca Auto)'
                                    : 'Fixar no Player do Site'}
                                </span>
                              </button>
                            )}
                            <a
                              href={spotifyExternalHref}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="px-3 py-1.5 rounded-xl bg-emerald-500/15 hover:bg-emerald-500/25 border border-emerald-400/45 text-emerald-200 text-[11px] font-bold inline-flex items-center gap-1 transition-colors"
                            >
                              <Link2 className="w-3 h-3 text-emerald-400" />
                              <span>Abrir no Spotify ↗</span>
                            </a>
                            <a
                              href={`https://music.youtube.com/search?q=${searchSoundtrackQuery}`}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="px-3 py-1.5 rounded-xl bg-zinc-900 hover:bg-zinc-800 border border-zinc-700 text-zinc-200 text-[11px] font-bold inline-flex items-center gap-1 transition-colors"
                            >
                              <Link2 className="w-3 h-3 text-rose-400" />
                              <span>YouTube Music ↗</span>
                            </a>
                          </div>
                        </div>
                      </div>
                    ) : (
                      <DossierLockBanner
                        requiredPct={30}
                        tierTitle="Fita Demo (30%)"
                        rewardLabel="Estúdio Spotify & Links Musicais"
                      />
                    )}
                  </div>

                  {/* 2. Imagem 1: Assinatura Sonora & Instrumentos (45%+, 1 a 3 cards adaptáveis) */}
                  {signatures.length > 0 && (
                    <div className="rounded-2xl bg-gradient-to-br from-purple-500/10 via-zinc-900/85 to-indigo-500/10 border border-purple-400/35 p-4 sm:p-5 flex flex-col gap-3">
                      <div className="flex items-center justify-between gap-2 flex-wrap">
                        <h3 className="text-xs font-black uppercase tracking-wider text-purple-300 flex items-center gap-1.5">
                          <span>🎹 Assinatura Sonora &amp; Instrumentos</span>
                        </h3>
                        <span className="text-[10px] font-mono font-bold text-zinc-400">
                          {unlocks.skinsUnlocked ? '🎹 Liberado (45%+)' : '🔒 Libera em 45%'}
                        </span>
                      </div>

                      {unlocks.skinsUnlocked ? (
                        signatures.length === 1 ? (
                          <div className="rounded-xl bg-zinc-950/85 border border-purple-500/30 p-3.5 flex flex-col sm:flex-row sm:items-center gap-3.5">
                            <span className="w-12 h-12 rounded-2xl bg-purple-500/15 border border-purple-400/40 flex items-center justify-center text-2xl shrink-0">
                              {signatures[0].icon || '🎹'}
                            </span>
                            <div className="min-w-0 flex-1 flex flex-col gap-1.5">
                              <span className="text-xs sm:text-sm font-black text-purple-200 leading-tight">
                                {signatures[0].title}
                              </span>
                              <p className="text-xs text-zinc-300 leading-relaxed">
                                {signatures[0].description}
                              </p>
                              {Array.isArray(signatures[0].tags) && signatures[0].tags.length > 0 && (
                                <div className="flex flex-wrap items-center gap-1.5 pt-1">
                                  {signatures[0].tags.map((tg) => (
                                    <span
                                      key={tg}
                                      className="px-2 py-0.5 rounded-md bg-zinc-900 border border-purple-400/30 text-[10px] font-bold text-purple-200"
                                    >
                                      {tg}
                                    </span>
                                  ))}
                                </div>
                              )}
                            </div>
                          </div>
                        ) : (
                          <div
                            className={`grid grid-cols-1 ${
                              signatures.length === 2 ? 'sm:grid-cols-2' : 'sm:grid-cols-3'
                            } gap-2.5`}
                          >
                            {signatures.map((sig, idx) => (
                              <div
                                key={idx}
                                className="rounded-xl bg-zinc-950/85 border border-purple-500/25 p-3 flex flex-col gap-1.5"
                              >
                                <div className="flex items-center gap-1.5">
                                  <span className="text-base">{sig.icon || '🎹'}</span>
                                  <span className="text-xs font-black text-purple-200 leading-tight">
                                    {sig.title}
                                  </span>
                                </div>
                                <p className="text-[11px] text-zinc-300 leading-relaxed">
                                  {sig.description}
                                </p>
                              </div>
                            ))}
                          </div>
                        )
                      ) : (
                        <DossierLockBanner
                          requiredPct={45}
                          tierTitle="Disco Prateado (45%)"
                          rewardLabel="Assinatura Sonora & Instrumentos"
                        />
                      )}
                    </div>
                  )}

                  {/* 3. Imagem 2 (NOVA • 60%+): Mesa Equalizadora — Climas Sonoros no Catálogo */}
                  <div className="rounded-2xl bg-gradient-to-br from-amber-500/10 via-zinc-900/90 to-cyan-500/10 border border-amber-400/35 p-4 sm:p-5 flex flex-col gap-3">
                    <div className="flex items-center justify-between gap-2 flex-wrap">
                      <h3 className="text-xs font-black uppercase tracking-wider text-amber-300 flex items-center gap-1.5">
                        <BarChart3 className="w-4 h-4 text-amber-400" />
                        <span>🎚️ Mesa Equalizadora — Climas Sonoros no Seu Catálogo</span>
                      </h3>
                      <span className="text-[10px] font-mono font-bold text-zinc-400">
                        {unlocks.curiosities23Unlocked ? '🎚️ Liberado (60%+)' : '🔒 Libera em 60%'}
                      </span>
                    </div>

                    {unlocks.curiosities23Unlocked ? (
                      <div className="flex flex-col gap-3">
                        <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                          <div className="rounded-xl bg-zinc-950/85 border border-zinc-800 p-2.5">
                            <span className="text-[10px] font-mono uppercase text-zinc-500 block">
                              Alcance da Carreira
                            </span>
                            <span className="text-xs sm:text-sm font-black text-cyan-200 font-mono">
                              {compStats?.careerStartYear && compStats?.careerEndYear
                                ? `${compStats.careerStartYear} → ${compStats.careerEndYear}`
                                : 'Carreira Ativa'}
                              {star.tmdbTotalFeatureCount
                                ? ` • ${star.tmdbTotalFeatureCount} trilhas`
                                : ''}
                            </span>
                          </div>
                          <div className="rounded-xl bg-zinc-950/85 border border-zinc-800 p-2.5">
                            <span className="text-[10px] font-mono uppercase text-zinc-500 block">
                              Clima Dominante
                            </span>
                            <span className="text-xs sm:text-sm font-black text-purple-200 truncate block">
                              {genreChannels[0]?.genre || star.dominantGenre || 'Trilha Épica'}
                              {genreChannels[0] ? ` (${genreChannels[0].watchedCount}x)` : ''}
                            </span>
                          </div>
                          <div className="rounded-xl bg-zinc-950/85 border border-zinc-800 p-2.5">
                            <span className="text-[10px] font-mono uppercase text-zinc-500 block">
                              Pico no Seu Catálogo
                            </span>
                            <span className="text-xs sm:text-sm font-black text-amber-300 truncate block">
                              {compStats?.topWatchedScore?.title
                                ? `${compStats.topWatchedScore.title}${
                                    typeof compStats.topWatchedScore.userRating === 'number'
                                      ? ` ★${compStats.topWatchedScore.userRating.toFixed(1)}`
                                      : ''
                                  }`
                                : '—'}
                            </span>
                          </div>
                        </div>

                        {genreChannels.length > 0 ? (
                          <div className="rounded-xl bg-zinc-950/90 border border-zinc-800/90 p-3">
                            <div
                              className="grid gap-2.5"
                              style={{
                                gridTemplateColumns: `repeat(${Math.min(6, genreChannels.length)}, minmax(0, 1fr))`,
                              }}
                            >
                              {genreChannels.map((ch, idx) => {
                                const pal = eqPalette[idx % eqPalette.length];
                                const activeLeds = Math.max(1, Math.min(8, Math.round((ch.sharePct / 100) * 8)));
                                return (
                                  <div
                                    key={ch.genre}
                                    className={`rounded-xl bg-zinc-900/80 border ${pal.border} p-2 flex flex-col items-center gap-1.5 text-center`}
                                    title={
                                      ch.topTitle
                                        ? `${ch.genre}: ${ch.watchedCount} no catálogo (${ch.careerCount} na carreira) • Destaque: ${ch.topTitle}`
                                        : ch.genre
                                    }
                                  >
                                    <span className={`font-mono text-[10px] font-black ${pal.text}`}>
                                      {ch.avgRating !== null ? `★${ch.avgRating.toFixed(1)}` : '—'}
                                    </span>

                                    {/* Coluna vertical de LEDs estilo mixer/equalizador */}
                                    <div className="w-5 h-20 rounded-md bg-zinc-950 border border-zinc-800 p-1 flex flex-col-reverse gap-[2px]">
                                      {Array.from({ length: 8 }).map((_, ledIdx) => {
                                        const isLit = ledIdx < activeLeds;
                                        return (
                                          <span
                                            key={ledIdx}
                                            className="w-full flex-1 rounded-[2px] transition-all"
                                            style={{
                                              backgroundColor: isLit ? pal.bar : 'rgba(63,63,70,0.35)',
                                              boxShadow: isLit ? `0 0 6px ${pal.bar}88` : undefined,
                                              opacity: isLit ? 0.95 : 0.4,
                                            }}
                                          />
                                        );
                                      })}
                                    </div>

                                    <span className="text-[10px] font-black text-white leading-tight line-clamp-1">
                                      {ch.genre}
                                    </span>
                                    <span className="text-[9px] font-mono text-zinc-400">
                                      {ch.watchedCount}x • {ch.careerCount} car.
                                    </span>
                                  </div>
                                );
                              })}
                            </div>
                          </div>
                        ) : (
                          <p className="text-xs text-zinc-400">
                            Assista filmes musicados por {star.name} para ativar os canais do equalizador de gêneros do catálogo.
                          </p>
                        )}
                      </div>
                    ) : (
                      <DossierLockBanner
                        requiredPct={60}
                        tierTitle="Ouro Sinfônico (60%)"
                        rewardLabel="Mesa Equalizadora — Climas Sonoros do Catálogo"
                      />
                    )}
                  </div>
                </div>
              );
            })()}

            {/* ===============================================================
                DIRETORES (TAKE 3 • 60%): MANIAS & MARCA REGISTRADA DE SET
               =============================================================== */}
            {isDirector && (
              <div className="rounded-2xl bg-gradient-to-br from-cyan-500/10 via-zinc-900/85 to-indigo-500/10 border border-cyan-400/35 p-4 sm:p-5 flex flex-col gap-3">
                <div className="flex items-center justify-between gap-2 flex-wrap">
                  <h3 className="text-xs font-black uppercase tracking-wider text-cyan-300 flex items-center gap-1.5">
                    <span>🎯 Manias &amp; Marca Registrada de Set</span>
                  </h3>
                  <span className="text-[10px] font-mono font-bold text-zinc-400">
                    {unlocks.timelineUnlocked
                      ? isRisingStar
                        ? '⚡ Liberado (Rank X+ • 80%+)'
                        : '🎯 Liberado (Take 3 • 60%+)'
                      : isRisingStar
                      ? '🔒 80% (Rank X+)'
                      : '🔒 60%'}
                  </span>
                </div>

                {unlocks.timelineUnlocked ? (
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                    {(Array.isArray(star.directorObsessions) && star.directorObsessions.length > 0
                      ? star.directorObsessions
                      : [
                          {
                            icon: '🎬',
                            title: 'Assinatura de Direção',
                            description: 'Estilo visual marcante e ritmo próprio atrás das câmeras.',
                          },
                          {
                            icon: '✍️',
                            title: 'Marcas no Roteiro',
                            description: 'Temas recorrentes e diálogos carregados de tensão.',
                          },
                          {
                            icon: '🔊',
                            title: 'Clima de Set',
                            description: 'Construção atmosférica singular em cada obra.',
                          },
                        ]
                    ).map((obs, idx) => (
                      <div
                        key={idx}
                        className="rounded-xl bg-zinc-950/85 border border-cyan-500/25 p-3 flex flex-col gap-1.5"
                      >
                        <div className="flex items-center gap-1.5">
                          <span className="text-base">{obs.icon || '🎯'}</span>
                          <span className="text-xs font-black text-cyan-200 leading-tight">
                            {obs.title}
                          </span>
                        </div>
                        <p className="text-[11px] text-zinc-300 leading-relaxed">
                          {obs.description}
                        </p>
                      </div>
                    ))}
                  </div>
                ) : (
                  <DossierLockBanner
                    requiredPct={isRisingStar ? 80 : 60}
                    tierTitle={
                      isRisingStar ? 'Estágio 2: Rank X+ (libera 60% & 80%)' : 'Take 3: DNA Autoral & Manias'
                    }
                    rewardLabel="Manias & Marca Registrada de Set (Bingo Autoral)"
                  />
                )}
              </div>
            )}

            {/* ===============================================================
                DIRETORES (TAKE 5 • 90%+ | ESTRELA EM ASCENSÃO • 80%+): SHOW DE CARTAZES
               =============================================================== */}
            {isDirector && (() => {
              const verdictOpen = Boolean(unlocks.verdictUnlocked ?? (!isRisingStar && unlocks.immortalUnlocked));
              return (
              <div className="rounded-2xl bg-gradient-to-br from-amber-500/10 via-zinc-900/85 to-rose-500/10 border border-amber-400/45 p-4 sm:p-5 flex flex-col gap-3">
                <div className="flex items-center justify-between gap-2 flex-wrap">
                  <h3 className="text-xs font-black uppercase tracking-wider text-amber-300 flex items-center gap-1.5">
                    <span>
                      {isRisingStar
                        ? '🃏 Show de Cartazes & Veredito (Rank X++ • 100%)'
                        : '🃏 Show de Cartazes & Veredito (Take 5 • 90% / 100%)'}
                    </span>
                  </h3>
                  <span className="text-[10px] font-mono font-bold text-zinc-400">
                    {verdictOpen
                      ? isRisingStar
                        ? '👑 Liberado (Rank X++ • 100%)'
                        : '🌟 Liberada (90%+)'
                      : isRisingStar
                      ? '🔒 100%'
                      : '🔒 90%'}
                  </span>
                </div>
                {verdictOpen ? (
                  <button
                    type="button"
                    onClick={() => onOpenDirectorVerdict?.(star)}
                    className="w-full py-3 px-4 rounded-2xl bg-gradient-to-r from-amber-400 via-yellow-300 to-rose-400 hover:brightness-110 text-zinc-950 font-black text-xs sm:text-sm shadow-xl flex items-center justify-center gap-2 transition-transform active:scale-[0.99] cursor-pointer"
                  >
                    <span>🃏 Abrir Show de Cartazes: Virar Cartas Misteriosas + Oscar &amp; Framboesa de Ouro!</span>
                  </button>
                ) : (
                  <DossierLockBanner
                    requiredPct={isRisingStar ? 100 : 90}
                    tierTitle={isRisingStar ? 'Estágio 3: Rank X++ (100%)' : 'Take 5: Cânone Absoluto'}
                    rewardLabel={
                      isRisingStar
                        ? 'Show de Cartazes Espalhados & Premiação (desbloqueia tudo no 100%)'
                        : 'Show de Cartazes Espalhados & Premiação Oscar / Framboesa'
                    }
                  />
                )}
              </div>
              );
            })()}

            {/* ===============================================================
                COMPOSITORS (75%+): PARTITURA DAS ERAS & MOVIMENTOS DA SINFONIA
               =============================================================== */}
            {isComposer && !activeVerse.hideTimeline && (() => {
              const romanNumerals = ['I', 'II', 'III', 'IV', 'V', 'VI'];
              const decadesList = Array.isArray(star.decadeBreakdown?.decades)
                ? star.decadeBreakdown.decades
                : [];
              const favDecade = star.decadeBreakdown?.favoriteDecade?.decade;
              return (
                <div className="rounded-2xl bg-gradient-to-br from-indigo-500/12 via-zinc-900/90 to-amber-500/10 border border-indigo-400/40 p-4 sm:p-5 flex flex-col gap-3.5">
                  <div className="flex items-center justify-between gap-2 flex-wrap">
                    <h3 className="text-xs font-black uppercase tracking-wider text-indigo-300 flex items-center gap-1.5">
                      <span>🎼 Partitura das Eras &amp; Movimentos da Carreira</span>
                    </h3>
                    <span className="text-[10px] font-mono font-bold text-zinc-400">
                      {unlocks.timelineUnlocked ? '🎼 Liberado (75%+)' : '🔒 75%'}
                    </span>
                  </div>

                  {unlocks.timelineUnlocked ? (
                    <div className="flex flex-col gap-3.5">
                      <button
                        type="button"
                        onClick={() => onOpenTimeline?.(star)}
                        className="w-full py-3 px-4 rounded-2xl bg-gradient-to-r from-indigo-500 via-purple-500 to-amber-400 hover:brightness-110 text-white font-black text-xs sm:text-sm shadow-xl flex items-center justify-center gap-2 transition-transform active:scale-[0.99] cursor-pointer border border-white/20"
                      >
                        <span>🎼 Abrir Partitura Cinemática (Modo Pauta Musical)</span>
                      </button>

                      {decadesList.length > 0 ? (
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                          {decadesList.map((dec, idx) => {
                            const roman = romanNumerals[idx] || String(idx + 1);
                            const isApogeu = dec.decade === favDecade;
                            const dynamicLabel = isApogeu
                              ? 'ff Apogeu'
                              : (dec.avgRating ?? 0) >= 8
                              ? 'f Fortíssimo'
                              : dec.count >= 3
                              ? 'mf Crescendo'
                              : 'p Prelúdio';
                            const thumbUrl = resolveWalkMediaUrl(dec.topPosterUrl || null);
                            return (
                              <div
                                key={dec.decade}
                                className={`rounded-xl p-2.5 border flex items-center gap-3 ${
                                  isApogeu
                                    ? 'bg-amber-500/10 border-amber-400/45 shadow'
                                    : 'bg-zinc-950/85 border-zinc-800'
                                }`}
                              >
                                {thumbUrl ? (
                                  <img
                                    src={thumbUrl}
                                    alt={dec.topTitle || dec.label}
                                    className="w-10 h-14 rounded-lg object-cover border border-white/15 shrink-0"
                                  />
                                ) : (
                                  <div className="w-10 h-14 rounded-lg bg-zinc-900 border border-zinc-800 flex items-center justify-center text-base shrink-0">
                                    🎼
                                  </div>
                                )}
                                <div className="min-w-0 flex-1 flex flex-col gap-1">
                                  <div className="flex items-center justify-between gap-1.5">
                                    <span className="text-[11px] font-black text-indigo-200 font-mono">
                                      Mov. {roman} • {dec.label}
                                    </span>
                                    <span
                                      className={`px-1.5 py-0.2 rounded text-[9px] font-mono font-bold border ${
                                        isApogeu
                                          ? 'bg-amber-500/20 border-amber-400/50 text-amber-200'
                                          : 'bg-zinc-900 border-zinc-700 text-zinc-400'
                                      }`}
                                    >
                                      {dynamicLabel}
                                    </span>
                                  </div>
                                  <p className="text-xs font-bold text-white truncate">
                                    {dec.topTitle || 'Obra catalogada'}
                                  </p>
                                  <div className="flex items-center gap-2 text-[10px] font-mono text-zinc-400">
                                    <span>
                                      {dec.count} {dec.count === 1 ? 'trilha' : 'trilhas'}
                                    </span>
                                    {dec.avgRating !== null && (
                                      <span className="text-amber-300 font-bold">
                                        ★ {dec.avgRating.toFixed(1)} média
                                      </span>
                                    )}
                                  </div>
                                </div>
                              </div>
                            );
                          })}
                        </div>
                      ) : (
                        <p className="text-[11px] text-zinc-400">
                          Assista e avalie trilhas deste compositor para montar os Movimentos da Sinfonia!
                        </p>
                      )}
                    </div>
                  ) : (
                    <DossierLockBanner
                      requiredPct={75}
                      tierTitle="Vinil de Platina (75%)"
                      rewardLabel="Partitura das Eras & Pauta Musical"
                    />
                  )}
                </div>
              );
            })()}

            {/* ===============================================================
                ATORES/VOZES/CASAIS (75%+): LINHA DO TEMPO CINEMÁTICA & RAIO-X DAS DÉCADAS
               =============================================================== */}
            {!isDirector && !isComposer && !activeVerse.hideTimeline && (
              <div
                className={`rounded-2xl border p-4 sm:p-5 flex flex-col gap-4 ${themedSectionPanel(
                  'bg-gradient-to-br from-sky-500/10 via-zinc-900/80 to-purple-500/10 border-sky-400/35'
                )}`}
              >
                <div className="flex items-center justify-between gap-2 flex-wrap">
                  <h3
                    className={`text-xs font-black uppercase tracking-wider flex items-center gap-1.5 ${
                      isCouplePrototype
                        ? 'text-rose-200'
                        : isCollectiveUnitPrototype
                        ? 'text-emerald-200'
                        : 'text-sky-300'
                    }`}
                  >
                    <Clock
                      className={`w-4 h-4 ${
                        isCouplePrototype
                          ? 'text-rose-400'
                          : isCollectiveUnitPrototype
                          ? 'text-emerald-400'
                          : 'text-sky-400'
                      }`}
                    />
                    <span>Linha do Tempo Cinemática &amp; Raio-X das Décadas</span>
                  </h3>
                  <span className="text-[10px] font-mono font-bold text-zinc-400">
                    {unlocks.timelineUnlocked ? '🎞️ Liberado (75%+)' : '🔒 75%'}
                  </span>
                </div>

                {unlocks.timelineUnlocked ? (
                  <div className="flex flex-col gap-4">
                    {/* Botão Tela Escura Linha do Tempo Cinemática */}
                    <button
                      type="button"
                      onClick={() => onOpenTimeline?.(star)}
                      className={`w-full py-3 px-4 rounded-2xl hover:brightness-110 text-zinc-950 font-black text-xs sm:text-sm shadow-xl flex items-center justify-center gap-2 transition-transform active:scale-[0.99] cursor-pointer ${
                        isCouplePrototype
                          ? 'bg-gradient-to-r from-rose-400 via-pink-300 to-amber-300'
                          : isCollectiveUnitPrototype
                          ? 'bg-gradient-to-r from-emerald-400 via-teal-300 to-amber-300'
                          : 'bg-gradient-to-r from-sky-500 via-cyan-400 to-amber-400'
                      }`}
                    >
                      <Clock className="w-4 h-4" />
                      <span>⏳ Ver Linha do Tempo Cinemática (Eixo Reto + Variação de Notas)</span>
                    </button>

                    {/* Raio-X das Décadas */}
                    <div
                      className={`rounded-xl border p-3.5 flex flex-col gap-2 ${
                        isCouplePrototype
                          ? 'bg-[#12080e]/90 border-rose-400/25'
                          : isCollectiveUnitPrototype
                          ? 'bg-[#081512]/90 border-emerald-400/25'
                          : 'bg-zinc-950/85 border-zinc-800'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-1">
                        <span
                          className={`text-[11px] font-black uppercase tracking-wider flex items-center gap-1.5 ${
                            isCouplePrototype
                              ? 'text-rose-200'
                              : isCollectiveUnitPrototype
                              ? 'text-emerald-200'
                              : 'text-purple-300'
                          }`}
                        >
                          <BarChart3
                            className={`w-3.5 h-3.5 ${
                              isCouplePrototype
                                ? 'text-rose-400'
                                : isCollectiveUnitPrototype
                                ? 'text-emerald-400'
                                : 'text-purple-400'
                            }`}
                          />
                          <span>Raio-X das Décadas</span>
                        </span>
                        {star.decadeBreakdown?.favoriteDecade && (
                          <span
                            className={`px-2 py-0.5 rounded border font-mono text-[9px] font-black ${
                              isCouplePrototype
                                ? 'bg-rose-500/20 border-rose-400/45 text-rose-100'
                                : isCollectiveUnitPrototype
                                ? 'bg-emerald-500/20 border-emerald-400/45 text-emerald-100'
                                : 'bg-purple-500/20 border-purple-400/40 text-purple-200'
                            }`}
                          >
                            Era: {star.decadeBreakdown.favoriteDecade.label}
                          </span>
                        )}
                      </div>

                      {star.decadeBreakdown?.decades?.length > 0 ? (
                        <div className="flex flex-col gap-1.5">
                          {star.decadeBreakdown.decades.map((dec) => {
                            const maxDecCount = Math.max(
                              1,
                              ...star.decadeBreakdown.decades.map((d) => d.count)
                            );
                            const widthPct = Math.round((dec.count / maxDecCount) * 100);
                            return (
                              <div key={dec.decade} className="flex items-center gap-2 text-[11px] font-mono">
                                <span className="w-16 text-zinc-300 font-bold shrink-0">{dec.label}</span>
                                <div className="flex-1 h-2 rounded-full bg-zinc-800 overflow-hidden">
                                  <div
                                    className={`h-full rounded-full bg-gradient-to-r ${
                                      isCouplePrototype
                                        ? 'from-rose-400 to-amber-300'
                                        : isCollectiveUnitPrototype
                                        ? 'from-emerald-400 to-amber-300'
                                        : 'from-purple-400 to-sky-400'
                                    }`}
                                    style={{ width: `${Math.max(10, widthPct)}%` }}
                                  />
                                </div>
                                <span className="w-20 text-right text-zinc-200 shrink-0">
                                  {dec.count}x{' '}
                                  <span className="text-amber-300">
                                    {dec.avgRating !== null ? `★${dec.avgRating.toFixed(1)}` : ''}
                                  </span>
                                </span>
                              </div>
                            );
                          })}
                        </div>
                      ) : (
                        <p className="text-[11px] text-zinc-500">
                          Assista e avalie filmes dessa estrela para gerar o gráfico das décadas!
                        </p>
                      )}
                    </div>
                  </div>
                ) : (
                  <DossierLockBanner
                    requiredPct={75}
                    tierTitle="Lenda Viva do Set"
                    rewardLabel="Linha do Tempo Cinemática & Raio-X das Décadas"
                  />
                )}
              </div>
            )}

            {/* Filmografia no Catálogo + Sugestões OU Canais do YouTube (Terra 365) */}
            {activeVerse.filmMode === 'youtube_channels' && verseOverride?.channels ? (
              <div className="rounded-2xl bg-gradient-to-br from-emerald-500/10 via-zinc-900/80 to-amber-500/10 border border-emerald-400/35 p-4 sm:p-5 flex flex-col gap-4">
                <div className="flex items-center justify-between gap-2 border-b border-zinc-800 pb-3 flex-wrap">
                  <h3 className="text-xs font-black uppercase tracking-wider text-emerald-300 flex items-center gap-1.5">
                    <Tv className="w-4 h-4 text-emerald-400" />
                    <span>📺 Canais, Quadros &amp; Participações (Leon &amp; Nilce)</span>
                  </h3>
                  <span className="text-[10px] font-mono font-bold px-2.5 py-0.5 rounded-lg bg-emerald-500/15 border border-emerald-400/35 text-emerald-200">
                    {verseOverride.channels.length} projetos na história da web
                  </span>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {verseOverride.channels.map((ch) => (
                    <div
                      key={ch.id}
                      className={`rounded-2xl bg-gradient-to-br ${ch.accent} border p-3.5 flex flex-col gap-2.5 shadow-md`}
                    >
                      <div className="flex items-start gap-2.5">
                        <span className="w-10 h-10 rounded-xl bg-black/45 border border-white/15 flex items-center justify-center text-xl shrink-0">
                          {ch.emoji}
                        </span>
                        <div className="min-w-0 flex-1">
                          <div className="flex items-center justify-between gap-2 flex-wrap">
                            <p className="text-sm font-black text-white leading-snug">
                              {ch.title}
                            </p>
                            <span className="px-2 py-0.5 rounded-md bg-black/50 border border-white/15 text-[9.5px] font-bold text-amber-200 shrink-0">
                              {ch.badge}
                            </span>
                          </div>
                          <p className="text-[10.5px] font-mono text-zinc-300 mt-0.5">
                            {ch.year}
                          </p>
                        </div>
                      </div>

                      <p className="text-xs text-zinc-100/90 leading-relaxed">{ch.role}</p>

                      {Array.isArray(ch.members) && ch.members.length > 0 && (
                        <div className="flex items-center gap-1 flex-wrap pt-0.5">
                          {ch.members.map((mName) => (
                            <span
                              key={mName}
                              className="px-1.5 py-0.5 rounded bg-black/40 border border-white/15 text-[10px] font-bold text-emerald-200"
                            >
                              🎬 {mName}
                            </span>
                          ))}
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              </div>
            ) : (
            <div
              className={`rounded-2xl border p-4 ${themedSectionPanel('bg-zinc-900/70 border-zinc-800')}`}
            >
              <div className="flex items-center justify-between gap-2 border-b border-zinc-800 pb-3 mb-4 flex-wrap">
                <div className="flex items-center gap-2 flex-wrap">
                  <button
                    type="button"
                    onClick={() => setFilmTab('watched')}
                    className={`flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold transition-all cursor-pointer ${
                      (isDublador ? 'watched' : filmTab) === 'watched'
                        ? isCouplePrototype
                          ? 'bg-rose-500/20 text-rose-200 border border-rose-400/50'
                          : 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/40'
                        : 'bg-zinc-950 text-zinc-400 border border-zinc-800 hover:text-zinc-200'
                    }`}
                  >
                    <CheckCircle2 className="w-3.5 h-3.5" />
                    <span>Assistidos no Catálogo ({enrichedWatchedFilms.length})</span>
                  </button>
                  {!isDublador && (
                    <button
                      type="button"
                      onClick={() => setFilmTab('pending')}
                      className={`flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold transition-all cursor-pointer ${
                        filmTab === 'pending'
                          ? 'bg-amber-500/20 text-amber-300 border border-amber-500/40'
                          : 'bg-zinc-950 text-zinc-400 border border-zinc-800 hover:text-zinc-200'
                      }`}
                    >
                      <Lock className="w-3.5 h-3.5" />
                      <span>Para Completar ({enrichedPendingFilms.length})</span>
                    </button>
                  )}
                </div>

                {((isCollectiveUnitPrototype || (!isDirector && !isDublador && !isComposer && !isCouplePrototype && groupMembers.length >= 2))) && (() => {
                  const activeList = (isDublador ? 'watched' : filmTab) === 'watched' ? enrichedWatchedFilms : enrichedPendingFilms;
                  const jointFilmsCount = activeList.filter(
                    (f) => Array.isArray(f.memberNames) && f.memberNames.length >= 2
                  ).length;
                  const showPerMemberPills = isCollectiveUnitPrototype;
                  if (!showPerMemberPills && jointFilmsCount === 0) return null;
                  return (
                    <div className="flex items-center gap-1.5 flex-wrap">
                      {[
                        {
                          id: 'all',
                          label: `Todos (${activeList.length})`,
                          kind: 'all',
                        },
                        {
                          id: 'joint',
                          label: `🤝 Juntos (${jointFilmsCount})`,
                          kind: 'joint',
                        },
                        ...(showPerMemberPills
                          ? collectiveMembersList.map((gm) => {
                              const cnt = activeList.filter(
                                (f) => Array.isArray(f.memberNames) && f.memberNames.includes(gm.name)
                              ).length;
                              return {
                                id: gm.name,
                                label: `${gm.name.split(' ')[0]} (${cnt})`,
                                kind: 'member',
                              };
                            })
                          : []),
                      ].map((pill) => (
                        <button
                          key={pill.id}
                          type="button"
                          onClick={() => setCollectiveFilmFilter(pill.id)}
                          className={`px-2.5 py-1 rounded-xl text-[11px] font-bold border cursor-pointer transition-colors ${
                            collectiveFilmFilter === pill.id
                              ? pill.kind === 'joint'
                                ? 'bg-emerald-500/25 border-emerald-400 text-emerald-100 shadow-[0_0_12px_rgba(16,185,129,0.2)]'
                                : 'bg-amber-400/25 border-amber-300 text-amber-100'
                              : pill.kind === 'joint' && jointFilmsCount > 0
                              ? 'bg-emerald-950/35 border-emerald-500/35 text-emerald-200/85 hover:border-emerald-400/70'
                              : 'bg-zinc-950 border-zinc-800 text-zinc-400 hover:text-zinc-200'
                          }`}
                        >
                          {pill.label}
                        </button>
                      ))}
                    </div>
                  );
                })()}

                {isCouplePrototype && (isDublador ? 'watched' : filmTab) === 'watched' && coupleChemistry && (
                  <div className="flex items-center gap-1.5 flex-wrap">
                    {[
                      { id: 'all', label: `Todos (${enrichedWatchedFilms.length})` },
                      {
                        id: 'joint',
                        label: `${isSpecialCouple ? '👨‍👩‍👧‍👦' : '💑'} Juntos (${coupleChemistry.jointWatched.length})`,
                      },
                      {
                        id: 'left',
                        label: `🎬 ${coupleChemistry.left?.name?.split(' ')[0]} (${coupleChemistry.leftSoloWatched.length})`,
                      },
                      {
                        id: 'right',
                        label: `🎬 ${coupleChemistry.right?.name?.split(' ')[0]} (${coupleChemistry.rightSoloWatched.length})`,
                      },
                      ...(isSpecialCouple
                        ? [
                            {
                              id: 'children',
                              label: `👶 Filhos (${coupleChemistry.childrenSoloWatched?.length || 0})`,
                            },
                          ]
                        : []),
                    ].map((pill) => (
                      <button
                        key={pill.id}
                        type="button"
                        onClick={() => setCoupleFilmFilter(pill.id)}
                        className={`px-2.5 py-1 rounded-xl text-[11px] font-bold border cursor-pointer transition-colors ${
                          coupleFilmFilter === pill.id
                            ? 'bg-rose-500/25 border-rose-400 text-rose-100'
                            : 'bg-zinc-950 border-zinc-800 text-zinc-400 hover:text-zinc-200'
                        }`}
                      >
                        {pill.label}
                      </button>
                    ))}
                  </div>
                )}
              </div>

              {(isDublador ? 'watched' : filmTab) === 'watched' ? (() => {
                const isGroupHighlightStar = Boolean(
                  !isDirector && !isDublador && !isComposer && !isCouplePrototype && groupMembers.length >= 2
                );
                const childMemberNames = new Set(groupMembers.slice(2).map((m) => m?.name).filter(Boolean));
                const visibleWatched = isGroupHighlightStar && collectiveFilmFilter !== 'all'
                  ? collectiveFilmFilter === 'joint'
                    ? enrichedWatchedFilms.filter(
                        (f) => Array.isArray(f.memberNames) && f.memberNames.length >= 2
                      )
                    : enrichedWatchedFilms.filter(
                        (f) => Array.isArray(f.memberNames) && f.memberNames.includes(collectiveFilmFilter)
                      )
                  : !isCouplePrototype || coupleFilmFilter === 'all'
                    ? enrichedWatchedFilms
                    : coupleFilmFilter === 'joint'
                    ? enrichedWatchedFilms.filter(
                        (f) => Array.isArray(f.memberNames) && f.memberNames.length >= 2
                      )
                    : coupleFilmFilter === 'left'
                    ? enrichedWatchedFilms.filter(
                        (f) =>
                          Array.isArray(f.memberNames) &&
                          f.memberNames.includes(coupleChemistry?.left?.name) &&
                          f.memberNames.length < 2
                      )
                    : coupleFilmFilter === 'children'
                    ? enrichedWatchedFilms.filter(
                        (f) =>
                          Array.isArray(f.memberNames) &&
                          f.memberNames.length < 2 &&
                          f.memberNames.some((n) => childMemberNames.has(n))
                      )
                    : enrichedWatchedFilms.filter(
                        (f) =>
                          Array.isArray(f.memberNames) &&
                          f.memberNames.includes(coupleChemistry?.right?.name) &&
                          f.memberNames.length < 2
                      );

                return visibleWatched.length === 0 ? (
                  <div className="text-center py-8 text-zinc-400 text-sm">
                    {isDublador ? (
                      'Nenhum filme deste dublador encontrado no seu catálogo ainda. Ao cadastrar novos filmes ou sincronizar a API do Fandom, eles aparecerão aqui.'
                    ) : (isCouplePrototype && coupleFilmFilter !== 'all') || (isGroupHighlightStar && collectiveFilmFilter !== 'all') ? (
                      collectiveFilmFilter === 'joint'
                        ? 'Nenhum filme assistido com 2 ou mais integrantes juntos ainda.'
                        : 'Nenhum filme assistido nessa filtragem ainda.'
                    ) : (
                      <>
                        Nenhum filme desta estrela encontrado no seu catálogo ainda. Veja a aba{' '}
                        <button
                          type="button"
                          onClick={() => setFilmTab('pending')}
                          className="text-amber-400 underline font-bold cursor-pointer"
                        >
                          Para Completar
                        </button>{' '}
                        para começar!
                      </>
                    )}
                  </div>
                ) : (
                  <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3">
                    {visibleWatched.map((film) => {
                      const jointMemberCount = Array.isArray(film.memberNames)
                        ? film.memberNames.length
                        : 0;
                      const isCoupleJoint = isCouplePrototype && jointMemberCount >= 2;
                      const isGroupJoint = isGroupHighlightStar && jointMemberCount >= 2;
                      return (
                      <div
                        key={film.movieId}
                        className={`rounded-xl overflow-hidden bg-zinc-950 border flex flex-col ${
                          isCoupleJoint
                            ? 'border-rose-400/65 shadow-[0_0_16px_rgba(244,63,94,0.18)]'
                            : isGroupJoint
                            ? 'border-emerald-400/75 shadow-[0_0_18px_rgba(16,185,129,0.22)]'
                            : 'border-zinc-800/90'
                        }`}
                      >
                        <div className="relative aspect-[2/3] bg-zinc-900">
                          {film.posterUrl ? (
                            <img
                              src={resolveWalkMediaUrl(film.posterUrl)}
                              alt={film.title}
                              className="w-full h-full object-cover"
                            />
                          ) : (
                            <div className="w-full h-full flex items-center justify-center text-2xl text-zinc-600">
                              🎬
                            </div>
                          )}
                          {film.isShort && (
                            <span className="absolute top-1.5 left-1.5 px-1.5 py-0.5 rounded bg-sky-950/90 border border-sky-400/55 text-sky-200 text-[9.5px] font-black shadow">
                              🎞️ Curta
                            </span>
                          )}
                          {isCoupleJoint && (
                            <span
                              className={`absolute ${
                                film.isShort ? 'bottom-1.5 left-1.5' : 'top-1.5 left-1.5'
                              } px-1.5 py-0.5 rounded bg-rose-600/95 border border-rose-300/60 text-white text-[9px] font-black shadow`}
                            >
                              💑 Juntos
                            </span>
                          )}
                          {isGroupJoint && (
                            <span
                              className={`absolute ${
                                film.isShort ? 'bottom-1.5 left-1.5' : 'top-1.5 left-1.5'
                              } px-1.5 py-0.5 rounded bg-emerald-600/95 border border-emerald-300/70 text-white text-[9px] font-black shadow`}
                            >
                              🤝 {jointMemberCount} Juntos
                            </span>
                          )}
                          {film.userRating !== null && (
                            <span className="absolute top-1.5 right-1.5 px-1.5 py-0.5 rounded bg-black/80 border border-amber-500/40 text-amber-300 font-mono text-[10px] font-black">
                              ★ {film.userRating.toFixed(1)}
                            </span>
                          )}
                        </div>
                        <DossierFilmCardMeta
                          film={film}
                          yearFallback="—"
                          defaultCharacterClass="text-amber-300/85"
                          showMembers={Boolean(film.memberNames?.length)}
                          memberIcon={isDublador ? '🎙️' : '🎭'}
                          mapMembers={
                            activeVerse.filmMode === 'original_parody'
                              ? mapOriginalActorNamesToTerra365X
                              : null
                          }
                        />
                      </div>
                      );
                    })}
                  </div>
                );
              })() : (() => {
                const isGroupHighlightStar = Boolean(
                  !isDirector && !isDublador && !isComposer && !isCouplePrototype && groupMembers.length >= 2
                );
                const visiblePending =
                  isGroupHighlightStar && collectiveFilmFilter !== 'all'
                    ? collectiveFilmFilter === 'joint'
                      ? enrichedPendingFilms.filter(
                          (f) => Array.isArray(f.memberNames) && f.memberNames.length >= 2
                        )
                      : enrichedPendingFilms.filter(
                          (f) =>
                            Array.isArray(f.memberNames) &&
                            f.memberNames.includes(collectiveFilmFilter)
                        )
                    : enrichedPendingFilms;
                return visiblePending.length === 0 ? (
                  <div className="text-center py-8 text-zinc-400 text-sm">
                    {collectiveFilmFilter === 'joint'
                      ? 'Nenhum filme pendente com 2 ou mais integrantes juntos.'
                      : 'Nenhum filme pendente nessa filtragem.'}
                  </div>
                ) : (
                <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3">
                  {visiblePending.map((film, idx) => {
                    const jointMemberCount = Array.isArray(film.memberNames)
                      ? film.memberNames.length
                      : 0;
                    const isGroupJoint = isGroupHighlightStar && jointMemberCount >= 2;
                    return (
                    <div
                      key={`${film.title}_${idx}`}
                      className={`rounded-xl overflow-hidden bg-zinc-950 border flex flex-col group ${
                        isGroupJoint
                          ? 'border-emerald-400/75 shadow-[0_0_18px_rgba(16,185,129,0.2)]'
                          : 'border-zinc-800/80'
                      }`}
                    >
                      <div className="relative aspect-[2/3] bg-zinc-900">
                        {film.posterUrl ? (
                          <img
                            src={resolveWalkMediaUrl(film.posterUrl)}
                            alt={film.title}
                            className="w-full h-full object-cover grayscale opacity-75 group-hover:grayscale-0 group-hover:opacity-100 transition-all"
                          />
                        ) : (
                          <div className="w-full h-full flex flex-col items-center justify-center gap-1 p-2 text-center bg-zinc-900/90">
                            <Film className="w-6 h-6 text-zinc-600" />
                            <span className="text-[10px] text-zinc-500 font-semibold line-clamp-2">
                              {film.title}
                            </span>
                          </div>
                        )}
                        {film.isShort && (
                          <span className="absolute top-1.5 left-1.5 px-1.5 py-0.5 rounded bg-sky-950/90 border border-sky-400/55 text-sky-200 text-[9.5px] font-black shadow">
                            🎞️ Curta
                          </span>
                        )}
                        {isGroupJoint && (
                          <span
                            className={`absolute ${
                              film.isShort ? 'top-7 left-1.5' : 'top-1.5 left-1.5'
                            } px-1.5 py-0.5 rounded bg-emerald-600/95 border border-emerald-300/70 text-white text-[9px] font-black shadow`}
                          >
                            🤝 {jointMemberCount} Juntos
                          </span>
                        )}
                        {onAddMovie && (
                          <button
                            type="button"
                            onClick={() => onAddMovie(film.title, film.releaseYear)}
                            className="absolute bottom-2 left-2 right-2 py-1.5 rounded-lg bg-amber-500 hover:bg-amber-400 text-zinc-950 font-black text-[11px] flex items-center justify-center gap-1 shadow-lg transition-transform active:scale-95 cursor-pointer"
                          >
                            <Plus className="w-3.5 h-3.5" />
                            <span>Cadastrar</span>
                          </button>
                        )}
                      </div>
                      <DossierFilmCardMeta
                        film={film}
                        yearFallback="Sugerido"
                        defaultCharacterClass="text-zinc-300/85"
                        showMembers={Boolean(film.memberNames?.length)}
                        memberIcon={isDublador ? '🎙️' : '🎭'}
                        mapMembers={
                          activeVerse.filmMode === 'original_parody'
                            ? mapOriginalActorNamesToTerra365X
                            : null
                        }
                      />
                    </div>
                    );
                  })}
                </div>
                );
              })()}
            </div>
            )}
          </div>
        </div>
      </div>
      {isPortraitLightboxOpen && fullResLightboxUrl && (
        <div
          className="fixed inset-0 z-[75] flex flex-col bg-black/95 backdrop-blur-md animate-fadeIn"
          onClick={(e) => {
            e.stopPropagation();
            setIsPortraitLightboxOpen(false);
          }}
        >
          <div
            className="flex items-center justify-between gap-3 px-4 sm:px-6 py-3 border-b border-white/10 bg-zinc-950/90 shrink-0"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center gap-2 min-w-0 flex-wrap">
              <span className="text-xs sm:text-sm font-black text-white truncate">
                {isCollectiveCustomCoverView
                  ? `Capa do Dossiê — ${displayName}`
                  : displayName}
              </span>
              {crispPortrait.width && crispPortrait.height && (
                <span className="px-2 py-0.5 rounded bg-white/10 border border-white/15 font-mono text-[10px] font-bold text-amber-200">
                  {crispPortrait.width} × {crispPortrait.height} px
                </span>
              )}
            </div>
            <div className="flex items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={() => setLightboxActualSize((prev) => !prev)}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border text-xs font-bold cursor-pointer transition-colors ${
                  lightboxActualSize
                    ? 'bg-amber-400 text-zinc-950 border-amber-200'
                    : 'bg-zinc-900 hover:bg-zinc-800 text-zinc-200 border-zinc-700'
                }`}
              >
                <Maximize2 className="w-3.5 h-3.5" />
                <span>{lightboxActualSize ? 'Ajustar na Tela' : 'Tamanho Real (100%)'}</span>
              </button>
              <button
                type="button"
                onClick={() => setIsPortraitLightboxOpen(false)}
                className="p-2 rounded-full bg-zinc-900 hover:bg-zinc-800 border border-zinc-700 text-zinc-200 hover:text-white cursor-pointer"
                title="Fechar visualização ampliada"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          </div>

          <div
            className={`flex-1 flex p-4 sm:p-6 ${
              lightboxActualSize
                ? 'overflow-auto items-start justify-center'
                : 'overflow-hidden items-center justify-center'
            }`}
            onClick={(e) => {
              e.stopPropagation();
              setIsPortraitLightboxOpen(false);
            }}
          >
            <img
              src={fullResLightboxUrl}
              alt={displayName}
              onClick={(e) => {
                e.stopPropagation();
                setLightboxActualSize((prev) => !prev);
              }}
              className={`rounded-2xl shadow-2xl border border-white/15 bg-zinc-950 ${
                lightboxActualSize
                  ? 'max-w-none w-auto h-auto cursor-zoom-out'
                  : 'max-w-[92vw] max-h-[82vh] w-auto h-auto object-contain cursor-zoom-in'
              }`}
            />
          </div>
        </div>
      )}
    </div>
  );
}
