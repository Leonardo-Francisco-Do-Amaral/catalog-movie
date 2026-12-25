import React, { useState, useEffect, useRef, useCallback } from 'react';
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
  ENABLE_SPOTIFY_EMBED_PLAYER,
  getUnlockRoadmapForStar,
  isDirectorStar,
  isDubladorStar,
  isComposerStar,
  IMMORTAL_AURA_LIST,
  resolveEffectiveImmortalAura,
  resolveUnlocksForPct,
  resolveWalkMediaUrl,
  resolveWalkRpgRank,
  RISING_STAR_RANK_X_TOOLTIP,
} from '../utils/walkOfFameStickers';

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
  return (
    <div className="p-2 flex-1 flex flex-col justify-start gap-1">
      <p className="text-[11.5px] font-bold text-zinc-100 leading-tight break-words">
        {film.title}
      </p>
      <div className="flex flex-col gap-0.5 text-[10px] text-zinc-500">
        <span className="font-mono text-[9.5px] text-zinc-400 shrink-0">
          {film.releaseYear || yearFallback}
        </span>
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
  const audioRef = useRef(null);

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
    setMultiverseIndex(0);
    setIsBioOpen(false);
    setSelectedSpotifyKey('track:0');
    setAudioError(null);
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
    if (!star) return;
    const onKeyDown = (e) => {
      if (e.key === 'Escape') onClose?.();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [star, onClose]);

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
  const pct = Number(star.percentage || 0);
  const unlocks = star.unlocks || resolveUnlocksForPct(pct, isDirector, isRisingStar, isDublador);
  const rawSkinOptions = Array.isArray(star.skinOptions) ? star.skinOptions : [];
  const skinOptions = isDirector
    ? rawSkinOptions.filter((sk) => sk.id === 'default_portrait' || sk.kind === 'custom')
    : rawSkinOptions;
  const activePortrait = resolveWalkMediaUrl(
    unlocks.skinsUnlocked && star.activePhotoUrl ? star.activePhotoUrl : star.photoUrl
  );
  const extraStars = Number(star.extraStars || 0);
  const currentAura = resolveEffectiveImmortalAura(star.immortalAura || 'prism', extraStars).id;
  const rpgRank = star.rpgRank || resolveWalkRpgRank(pct, extraStars, isDirector, isRisingStar);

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

  const displayPortrait = activeMember
    ? activeMember.photoUrl
      ? resolveWalkMediaUrl(activeMember.photoUrl)
      : activeMember.emojiAvatar
      ? null
      : activePortrait
    : verseOverride?.portraitUrl || activePortrait;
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
    setUploadingSkin(true);
    try {
      await onUploadCustomSkin(
        star.id,
        {
          file,
          label: customLabelInput.trim() || file.name.replace(/\.[^.]+$/, '') || 'Minha Foto',
        },
        Boolean(star.isSimulated)
      );
      setShowCustomSkinBox(false);
    } finally {
      setUploadingSkin(false);
      e.target.value = '';
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-6 bg-black/85 backdrop-blur-md animate-fadeIn"
      onClick={onClose}
    >
      <div
        className="relative w-full max-w-6xl max-h-[92vh] overflow-y-auto rounded-3xl bg-zinc-950 border shadow-2xl text-zinc-100"
        style={{
          borderColor: isDiamond ? 'rgba(56, 189, 248, 0.55)' : `${accentHex}55`,
          boxShadow: isDiamond
            ? '0 0 60px rgba(56, 189, 248, 0.2), 0 25px 60px rgba(0,0,0,0.85)'
            : `0 0 50px ${accentHex}22, 0 25px 60px rgba(0,0,0,0.85)`,
        }}
        onClick={(e) => e.stopPropagation()}
      >
        {/* Spotlight de topo */}
        <div
          className="h-1.5 w-full sticky top-0 z-20"
          style={{
            background: isDiamond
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

        <div className="p-5 sm:p-8 grid grid-cols-1 lg:grid-cols-12 gap-6 sm:gap-8">
          {/* ===============================================================
              COLUNA ESQUERDA: Retrato VIP + Dados Biográficos + Stats Pessoais
             =============================================================== */}
          <div className="lg:col-span-4 flex flex-col gap-4">
            {/* Moldura do Retrato */}
            <div
              className="relative aspect-[3/4] rounded-2xl overflow-hidden bg-zinc-900 border-2 shadow-xl"
              style={{
                borderColor: isDiamond ? '#38bdf8' : accentHex,
              }}
            >
              {displayPortrait ? (
                <img
                  src={displayPortrait}
                  alt={displayName}
                  className={`w-full h-full object-cover object-top transition-all duration-500 ${
                    pct < unlockFloor ? 'grayscale contrast-110 brightness-60' : ''
                  }`}
                />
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
              </div>

              <div className="absolute bottom-3 left-3 right-3">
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
            <div className="rounded-2xl bg-zinc-900/80 border border-zinc-800 p-4 flex flex-col gap-2.5">
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-black uppercase tracking-wider text-purple-300 flex items-center gap-1.5">
                  <Palette className="w-4 h-4 text-purple-400" />
                  <span>{isDirector ? 'Foto da Figurinha' : 'Skins da Figurinha'}</span>
                </span>
                <span className="text-[10px] font-mono font-bold px-2 py-0.5 rounded bg-zinc-950 border border-zinc-700 text-zinc-300">
                  {unlocks.skinsUnlocked
                    ? isRisingStar
                      ? '✓ Liberado (Rank X • 40%+)'
                      : `✓ Liberado (${isDirector ? '40' : '45'}%+)`
                    : `🔒 ${isRisingStar ? '40' : isDirector ? '40' : '45'}%`}
                </span>
              </div>

              {!isDirector &&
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
                  ) : (
                    <>
                      Alcance <strong className="text-purple-300">45%</strong> (Queridinho dos Holofotes) para escolher visuais ou subir foto do seu computador!
                    </>
                  )}
                </p>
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
            <div className="rounded-2xl bg-gradient-to-br from-sky-500/10 via-zinc-900/85 to-zinc-950 border border-sky-500/30 p-4 flex flex-col gap-3">
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-black uppercase tracking-wider text-sky-300">
                  {isRisingStar
                    ? '🌟 Rank X+ (80%) & Rank X++ (100%)'
                    : isDirector
                    ? '🌟 Take 4 & Take 5 — Gala & Cânone'
                    : isComposer
                    ? '💎 Maestro Imortal • Edição da Orquestra'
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
            <div className="rounded-2xl bg-zinc-900/75 border border-zinc-800 p-4 flex flex-col gap-2.5 text-xs">
              <div className="flex items-center gap-2 text-zinc-300">
                <Calendar className="w-4 h-4 text-amber-400 shrink-0" />
                <div>
                  <span className="text-zinc-500 block text-[10px] uppercase font-bold tracking-wider">
                    {displayIsDeceased ? 'Legado & Vida' : 'Idade & Nascimento'}
                  </span>
                  <span className="font-semibold text-zinc-100">
                    {displayLifespan || 'Data não informada'}
                    {displayBirthdayBr ? ` • ${displayBirthdayBr}` : ''}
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

            {/* Membros do Grupo/Dupla — Clicáveis para inspecionar individualmente */}
            {groupMembers.length > 0 && (
              <div className="rounded-2xl bg-zinc-900/75 border border-zinc-800 p-4">
                <div className="flex items-center justify-between gap-2 mb-3">
                  <div className="flex items-center gap-2 text-xs font-bold text-zinc-300 uppercase tracking-wider">
                    {star.alameda === 'casais' ? (
                      <HeartHandshake className="w-4 h-4 text-rose-400" />
                    ) : (
                      <Users className="w-4 h-4 text-purple-400" />
                    )}
                    <span>{star.alameda === 'casais' ? 'Integrantes do Casal' : 'Integrantes desta Estrela'}</span>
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
                              {isCardProtagonist && !verseOverride && (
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

                        {!verseOverride && star.isStickerUnlocked && !isCardProtagonist && onUpdatePreferences && (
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
                <span className="text-[11px] font-bold uppercase tracking-wider px-2.5 py-0.5 rounded-md bg-zinc-900 border border-zinc-800 text-amber-400">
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
                    : star.alameda === 'casais'
                    ? '💑 Casal Icônico'
                    : star.kind === 'group'
                    ? '👥 Estrela Coletiva'
                    : '⭐ Estrela Individual'}
                </span>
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
                {displayClassLabel && (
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
              <p className="text-sm text-amber-300/90 font-semibold mt-0.5">
                {activeMember ? activeMember.roleLabel : verseOverride?.tagline || star.tagline}
              </p>
              {!isDirector && displayKnownFor && (
                <p className="text-xs text-zinc-400 mt-1">{displayKnownFor}</p>
              )}
            </div>

            {/* Escada de Progressão */}
            <div className="rounded-2xl bg-zinc-900/70 border border-zinc-800 p-4">
              <div className="flex items-center justify-between gap-2 mb-3 flex-wrap">
                <span className="text-xs font-black uppercase tracking-wider text-zinc-200 flex items-center gap-1.5">
                  <Award className="w-4 h-4 text-amber-400" />
                  <span>
                    {isRisingStar
                      ? 'Estrela em Ascensão — 3 Degraus (40% Rank X → 80% Rank X+ → 100% Rank X++)'
                      : isDirector
                      ? 'As 5 Tomadas do Diretor (Take 1: 20% → Take 5: 90%/100%)'
                      : isComposer
                      ? 'Partitura do Maestro (15% → 90%)'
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
                        {(isDirector || isDublador) && customStep?.icon ? customStep.icon : m.icon}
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
              <div className="rounded-2xl bg-zinc-900/60 border border-zinc-800/90 p-4 sm:p-5 flex flex-col gap-3">
                <div className="flex items-center justify-between gap-2 flex-wrap">
                  <h3 className="text-xs font-black uppercase tracking-wider text-zinc-200 flex items-center gap-1.5">
                    <span>📖 Biografia</span>
                    {displayBioSource && (
                      <span className="text-[10px] font-mono font-normal text-zinc-400">
                        ({displayBioSource})
                      </span>
                    )}
                  </h3>
                  <button
                    type="button"
                    onClick={() => setIsBioOpen((prev) => !prev)}
                    className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-zinc-950/90 hover:bg-zinc-800 border border-zinc-700/80 text-[11px] font-bold text-zinc-200 cursor-pointer transition-colors"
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
            <div className="rounded-2xl bg-zinc-900/55 border border-zinc-800/90 p-4 sm:p-5 flex flex-col gap-3">
              <div className="flex items-center justify-between gap-2">
                <h3 className="text-xs font-black uppercase tracking-wider text-amber-300 flex items-center gap-1.5">
                  <Quote className="w-4 h-4 text-amber-400" />
                  <span>{isDirector ? 'Frase de Set' : 'Frase Marcante'}</span>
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
                <div className="flex items-start gap-2.5 text-sm italic text-amber-100 bg-amber-500/10 border border-amber-500/25 rounded-xl p-3.5">
                  <Quote className="w-4 h-4 text-amber-400 shrink-0 mt-0.5" />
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
                CURIOSIDADES: DUBLADORES (30% ÚNICA) / ATORES (30% & 60%) / DIRETORES (40% & 80%)
               =============================================================== */}
            {Array.isArray(displayCuriosities) && displayCuriosities.length > 0 && (
              <div className="rounded-2xl bg-zinc-900/55 border border-zinc-800/90 p-4 flex flex-col gap-3">
                <div className="flex items-center justify-between gap-2 flex-wrap">
                  <h3 className="text-xs font-black uppercase tracking-wider text-purple-300 flex items-center gap-1.5">
                    <Sparkles className="w-4 h-4 text-purple-400" />
                    <span>
                      {verseOverride
                        ? activeVerse.id === 'terra_365_casal'
                          ? 'História no YouTube & Homenagem (Terra 365)'
                          : 'Crônicas Terra 365-X'
                        : isDublador
                        ? 'Curiosidade de Dublagem'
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
                      <li className="flex items-start gap-2.5 text-xs sm:text-sm text-zinc-200 bg-zinc-950/60 border border-zinc-800 rounded-xl p-3">
                        <span className="text-sky-300 font-black mt-0.5 shrink-0">
                          {isDublador ? '🎙️' : '🎬 #1'}
                        </span>
                        <span>{displayCuriosities[0]}</span>
                      </li>
                    ) : (
                      <li>
                        <DossierLockBanner
                          requiredPct={isDirector ? 40 : 30}
                          tierTitle={
                            isRisingStar
                              ? 'Estágio 1: Rank X (40%)'
                              : isDirector
                              ? 'Take 2: Corte do Diretor'
                              : 'Rouba-Cena'
                          }
                          rewardLabel={isDublador ? 'Curiosidade de Dublagem' : 'Curiosidade #1'}
                        />
                      </li>
                    )
                  )}

                  {/* Curiosidades #2 e #3 (Atores 60%+ / Diretores 80%+; dubladores usam apenas a 1ª) */}
                  {!isDublador && displayCuriosities.length > 1 && (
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
                  )}
                </ul>
                )}
              </div>
            )}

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
              <div className="rounded-2xl bg-gradient-to-br from-sky-500/10 via-zinc-900/80 to-purple-500/10 border border-sky-400/35 p-4 sm:p-5 flex flex-col gap-4">
                <div className="flex items-center justify-between gap-2 flex-wrap">
                  <h3 className="text-xs font-black uppercase tracking-wider text-sky-300 flex items-center gap-1.5">
                    <Clock className="w-4 h-4 text-sky-400" />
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
                      className="w-full py-3 px-4 rounded-2xl bg-gradient-to-r from-sky-500 via-cyan-400 to-amber-400 hover:brightness-110 text-zinc-950 font-black text-xs sm:text-sm shadow-xl flex items-center justify-center gap-2 transition-transform active:scale-[0.99] cursor-pointer"
                    >
                      <Clock className="w-4 h-4" />
                      <span>⏳ Ver Linha do Tempo Cinemática (Eixo Reto + Variação de Notas)</span>
                    </button>

                    {/* Raio-X das Décadas */}
                    <div className="rounded-xl bg-zinc-950/85 border border-zinc-800 p-3.5 flex flex-col gap-2">
                      <div className="flex items-center justify-between gap-1">
                        <span className="text-[11px] font-black uppercase tracking-wider text-purple-300 flex items-center gap-1.5">
                          <BarChart3 className="w-3.5 h-3.5 text-purple-400" />
                          <span>Raio-X das Décadas</span>
                        </span>
                        {star.decadeBreakdown?.favoriteDecade && (
                          <span className="px-2 py-0.5 rounded bg-purple-500/20 border border-purple-400/40 font-mono text-[9px] font-black text-purple-200">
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
                                    className="h-full rounded-full bg-gradient-to-r from-purple-400 to-sky-400"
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
            <div className="rounded-2xl bg-zinc-900/70 border border-zinc-800 p-4">
              <div className="flex items-center justify-between gap-2 border-b border-zinc-800 pb-3 mb-4 flex-wrap">
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setFilmTab('watched')}
                    className={`flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold transition-all cursor-pointer ${
                      (isDublador ? 'watched' : filmTab) === 'watched'
                        ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/40'
                        : 'bg-zinc-950 text-zinc-400 border border-zinc-800 hover:text-zinc-200'
                    }`}
                  >
                    <CheckCircle2 className="w-3.5 h-3.5" />
                    <span>Assistidos no Catálogo ({star.watchedFilms.length})</span>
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
                      <span>Para Completar ({star.pendingFilms.length})</span>
                    </button>
                  )}
                </div>
              </div>

              {(isDublador ? 'watched' : filmTab) === 'watched' ? (
                star.watchedFilms.length === 0 ? (
                  <div className="text-center py-8 text-zinc-400 text-sm">
                    {isDublador ? (
                      'Nenhum filme deste dublador encontrado no seu catálogo ainda. Ao cadastrar novos filmes ou sincronizar a API do Fandom, eles aparecerão aqui.'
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
                    {star.watchedFilms.map((film) => (
                      <div
                        key={film.movieId}
                        className="rounded-xl overflow-hidden bg-zinc-950 border border-zinc-800/90 flex flex-col"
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
                    ))}
                  </div>
                )
              ) : (
                <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3">
                  {star.pendingFilms.map((film, idx) => (
                    <div
                      key={`${film.title}_${idx}`}
                      className="rounded-xl overflow-hidden bg-zinc-950 border border-zinc-800/80 flex flex-col group"
                    >
                      <div className="relative aspect-[2/3] bg-zinc-900">
                        {film.posterUrl ? (
                          <img
                            src={film.posterUrl}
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
                  ))}
                </div>
              )}
            </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
