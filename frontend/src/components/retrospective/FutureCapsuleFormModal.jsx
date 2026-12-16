import React, { useEffect, useMemo, useState } from 'react';
import axios from 'axios';
import {
  Film,
  Lock,
  Minus,
  Plus,
  Search,
  Sparkles,
  Tag,
  Ticket,
  Trophy,
  X,
} from 'lucide-react';
import { API_BASE_URL, resolveBackendAssetUrl } from '../../utils/apiConfig';
import {
  CRITIC_CONSENSUS_CATEGORIES,
  PERSONAL_CAPSULE_TAGS_META,
  resolveCriticCategoryClient,
} from '../../utils/retrospectiveHelpers';

function computeRadarPreview(userVal, criticAvg100) {
  const u = Number(String(userVal ?? '').replace(',', '.'));
  if (!Number.isFinite(u) || u <= 0) return null;
  const c = Number(criticAvg100);
  if (!Number.isFinite(c)) return null;

  const highUser = u >= 7.0;
  const highCritics = c >= 70;

  if (highUser && highCritics) {
    return {
      icon: '👑',
      label: 'Consenso de Ouro',
      cls: 'border-amber-400/45 bg-amber-500/12 text-amber-200',
    };
  }
  if (highUser && !highCritics) {
    return {
      icon: '💎',
      label: 'Seu Diamante Cult',
      cls: 'border-cyan-400/45 bg-cyan-500/12 text-cyan-200',
    };
  }
  if (!highUser && highCritics) {
    return {
      icon: '🗡️',
      label: 'Frio ao Hype',
      cls: 'border-rose-400/45 bg-rose-500/12 text-rose-200',
    };
  }
  return {
    icon: '💀',
    label: 'Abismo Compartilhado',
    cls: 'border-purple-400/45 bg-purple-500/12 text-purple-200',
  };
}

export default function FutureCapsuleFormModal({ isOpen, onClose, onSaved, allowLab = false }) {
  const [searchQuery, setSearchQuery] = useState('');
  const [searching, setSearching] = useState(false);
  const [searchResults, setSearchResults] = useState([]);

  const [selectedMovie, setSelectedMovie] = useState({
    tmdbId: null,
    title: '',
    originalTitle: '',
    releaseYear: '',
    releaseDate: '',
    posterUrl: '',
  });

  const [predictedUserRating, setPredictedUserRating] = useState('8.500');
  const [predictedCriticAvg, setPredictedCriticAvg] = useState(71);
  const [predictedCinema, setPredictedCinema] = useState(false);
  const [predictedTags, setPredictedTags] = useState([]);
  const [predictedTrophiesCount, setPredictedTrophiesCount] = useState(18);
  const [predictedAlbumCount, setPredictedAlbumCount] = useState(1);
  const [predictedTotalMilestones, setPredictedTotalMilestones] = useState(19);
  const [totalManualOverride, setTotalManualOverride] = useState(false);
  const [noteToFuture, setNoteToFuture] = useState('');
  const [isLabMode, setIsLabMode] = useState(false);
  const [saving, setSaving] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  useEffect(() => {
    if (!isOpen) return;
    setErrorMsg('');
    setSearchQuery('');
    setSearchResults([]);
    setSelectedMovie({
      tmdbId: null,
      title: '',
      originalTitle: '',
      releaseYear: '',
      releaseDate: '',
      posterUrl: '',
    });
    setPredictedUserRating('8.500');
    setPredictedCriticAvg(71);
    setPredictedCinema(false);
    setPredictedTags([]);
    setPredictedTrophiesCount(18);
    setPredictedAlbumCount(1);
    setPredictedTotalMilestones(19);
    setTotalManualOverride(false);
    setNoteToFuture('');
    setIsLabMode(false);
  }, [isOpen]);

  useEffect(() => {
    if (!totalManualOverride) {
      setPredictedTotalMilestones(
        Math.max(0, Number(predictedTrophiesCount || 0) + Number(predictedAlbumCount || 0))
      );
    }
  }, [predictedTrophiesCount, predictedAlbumCount, totalManualOverride]);

  useEffect(() => {
    if (!isOpen) return;
    if (searchQuery.trim().length < 2) {
      setSearchResults([]);
      return;
    }
    const tid = setTimeout(async () => {
      setSearching(true);
      try {
        const res = await axios.get(
          `${API_BASE_URL}/future-capsules/search-tmdb?query=${encodeURIComponent(searchQuery.trim())}`
        );
        if (res.data?.success) {
          setSearchResults(res.data.results || []);
        }
      } catch {
        // ignore transient search error
      } finally {
        setSearching(false);
      }
    }, 380);
    return () => clearTimeout(tid);
  }, [searchQuery, isOpen]);

  const activeCriticCat = useMemo(
    () => resolveCriticCategoryClient(predictedCriticAvg),
    [predictedCriticAvg]
  );

  const radarPreview = useMemo(
    () => computeRadarPreview(predictedUserRating, predictedCriticAvg),
    [predictedUserRating, predictedCriticAvg]
  );

  if (!isOpen) return null;

  const toggleTag = (tagName) => {
    setPredictedTags((prev) =>
      prev.includes(tagName) ? prev.filter((t) => t !== tagName) : [...prev, tagName]
    );
  };

  const handleSelectResult = (item) => {
    setSelectedMovie({
      tmdbId: item.tmdbId || null,
      title: item.title || '',
      originalTitle: item.originalTitle || '',
      releaseYear: item.releaseYear ? String(item.releaseYear) : '',
      releaseDate: item.releaseDate || '',
      posterUrl: item.posterUrl || '',
    });
    setSearchQuery('');
    setSearchResults([]);
    setErrorMsg('');
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setErrorMsg('');

    const cleanTitle = String(selectedMovie.title || '').trim();
    if (!cleanTitle) {
      setErrorMsg('Escolha um filme na busca ou informe o título antes de selar a cápsula.');
      return;
    }

    const userNum = Number(String(predictedUserRating || '').replace(',', '.'));
    if (!Number.isFinite(userNum) || userNum < 0 || userNum > 10) {
      setErrorMsg('Sua nota prevista precisa estar entre 0.000 e 10.000.');
      return;
    }

    const payload = {
      tmdbId: selectedMovie.tmdbId || null,
      title: cleanTitle,
      originalTitle: selectedMovie.originalTitle || null,
      releaseYear: selectedMovie.releaseYear ? Number(selectedMovie.releaseYear) : null,
      releaseDate: selectedMovie.releaseDate || null,
      posterUrl: selectedMovie.posterUrl || null,
      predictedUserRating: userNum,
      predictedCriticAvg: Number(predictedCriticAvg),
      predictedCinema,
      predictedTags,
      predictedTrophiesCount: Math.max(0, Number(predictedTrophiesCount) || 0),
      predictedAlbumCount: Math.max(0, Number(predictedAlbumCount) || 0),
      predictedTotalMilestones: Math.max(0, Number(predictedTotalMilestones) || 0),
      noteToFuture,
      isLab: allowLab ? isLabMode : false,
      includeLab: allowLab,
    };

    setSaving(true);
    try {
      const res = await axios.post(`${API_BASE_URL}/future-capsules`, payload);
      if (res.data?.success && res.data?.data) {
        onSaved?.(res.data.data);
        onClose?.();
      }
    } catch (err) {
      setErrorMsg(err.response?.data?.error || err.message || 'Erro ao salvar a cápsula.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="fixed inset-0 z-[70] bg-black/85 backdrop-blur-md flex items-center justify-center p-2 sm:p-4">
      <div className="w-full max-w-4xl max-h-[92vh] overflow-hidden rounded-3xl border border-fuchsia-500/35 bg-gradient-to-b from-[#13081c] via-zinc-950 to-zinc-950 shadow-[0_25px_75px_rgba(0,0,0,0.85)] flex flex-col">
        {/* Cabeçalho */}
        <div className="px-5 py-4 border-b border-white/10 bg-black/45 flex items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-10 h-10 rounded-2xl bg-fuchsia-500/15 border border-fuchsia-400/40 flex items-center justify-center text-lg shrink-0">
              🔮
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-2 flex-wrap">
                <h3 className="text-base sm:text-lg font-black text-white tracking-tight">
                  Selar Nova Cápsula do Futuro
                </h3>
                <span className="px-2 py-0.5 rounded-full bg-emerald-500/15 border border-emerald-400/40 text-[9.5px] font-black uppercase tracking-wider text-emerald-200">
                  🛡️ Anti-Spoiler • Sem Espiar Depois
                </span>
              </div>
              <p className="text-[11px] text-zinc-400 truncate">
                Sinopse e notas da crítica ficam ocultas — lacrou no cofre, só abre quando você cadastrar o filme real!
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-2 rounded-xl text-zinc-400 hover:text-white hover:bg-zinc-800/70 transition cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="flex-1 overflow-y-auto p-4 sm:p-6 flex flex-col gap-5">
          {errorMsg && (
            <div className="rounded-xl border border-rose-500/50 bg-rose-500/15 px-3.5 py-2.5 text-xs font-bold text-rose-200">
              {errorMsg}
            </div>
          )}

          {/* Bloco 1: Busca Anti-Spoiler no TMDB */}
          <div className="relative rounded-2xl border border-white/10 bg-zinc-900/50 p-3.5 flex flex-col gap-2">
            <label className="text-[10.5px] font-black uppercase tracking-widest text-fuchsia-300 flex items-center gap-1.5">
              <Search className="w-3.5 h-3.5" />
              <span>Buscar Filme no TMDB (Sem Sinopse &amp; Sem Notas)</span>
            </label>
            <div className="relative">
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Digite o título do filme que você pretende assistir..."
                className="w-full bg-zinc-950 border border-zinc-800 focus:border-fuchsia-400 rounded-xl px-3.5 py-2.5 text-sm text-zinc-100 outline-none placeholder:text-zinc-600"
              />
              {searching && (
                <div className="absolute right-3 top-1/2 -translate-y-1/2 w-4 h-4 border-2 border-fuchsia-400/30 border-t-fuchsia-400 rounded-full animate-spin" />
              )}
            </div>

            {searchResults.length > 0 && (
              <div className="absolute left-3.5 right-3.5 top-full mt-1.5 z-30 max-h-72 overflow-y-auto rounded-2xl border border-zinc-700 bg-zinc-950 shadow-2xl divide-y divide-zinc-900">
                {searchResults.map((item) => (
                  <button
                    key={item.tmdbId}
                    type="button"
                    onClick={() => handleSelectResult(item)}
                    className="w-full text-left px-3.5 py-2.5 hover:bg-zinc-900/90 flex items-center gap-3 transition cursor-pointer"
                  >
                    {item.posterUrl ? (
                      <img
                        src={item.posterUrl}
                        alt={item.title}
                        className="w-9 h-13 object-cover rounded-lg border border-zinc-800 shrink-0"
                      />
                    ) : (
                      <div className="w-9 h-13 rounded-lg bg-zinc-900 border border-zinc-800 flex items-center justify-center shrink-0">
                        <Film className="w-4 h-4 text-zinc-600" />
                      </div>
                    )}
                    <div className="min-w-0 flex-1">
                      <div className="text-sm font-bold text-zinc-100 flex items-center gap-2 flex-wrap">
                        <span className="truncate">{item.title}</span>
                        {item.releaseYear && (
                          <span className="text-[10.5px] font-mono font-black px-1.5 py-0.5 rounded bg-amber-500/15 text-amber-300 border border-amber-500/30">
                            {item.releaseYear}
                          </span>
                        )}
                      </div>
                      {item.originalTitle && (
                        <div className="text-[10px] text-zinc-500 truncate">{item.originalTitle}</div>
                      )}
                    </div>
                    <div className="flex flex-col items-end gap-1 shrink-0">
                      {item.alreadyInCatalog && (
                        <span className="px-2 py-0.5 rounded-md bg-amber-500/15 border border-amber-400/40 text-[9px] font-black text-amber-200">
                          Já no catálogo
                        </span>
                      )}
                      {item.existingCapsule && (
                        <span className="px-2 py-0.5 rounded-md bg-fuchsia-500/15 border border-fuchsia-400/40 text-[9px] font-black text-fuchsia-200">
                          Já tem cápsula
                        </span>
                      )}
                    </div>
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* Filme Selecionado / Entrada Manual */}
          <div className="rounded-2xl border border-white/10 bg-zinc-900/40 p-3.5 flex items-center gap-3.5">
            {selectedMovie.posterUrl ? (
              <img
                src={resolveBackendAssetUrl(selectedMovie.posterUrl)}
                alt={selectedMovie.title}
                className="w-14 h-21 object-cover rounded-xl border border-fuchsia-400/35 shrink-0 shadow-lg"
              />
            ) : (
              <div className="w-14 h-21 rounded-xl bg-zinc-950 border border-zinc-800 flex items-center justify-center shrink-0">
                <Film className="w-6 h-6 text-zinc-600" />
              </div>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-12 gap-2.5 flex-1">
              <div className="sm:col-span-8 flex flex-col gap-1">
                <label className="text-[9.5px] uppercase font-black tracking-wider text-zinc-400">
                  Título do Filme*
                </label>
                <input
                  type="text"
                  value={selectedMovie.title}
                  onChange={(e) => setSelectedMovie((p) => ({ ...p, title: e.target.value }))}
                  placeholder="Busque acima ou digite manualmente..."
                  className="bg-zinc-950 border border-zinc-800 focus:border-fuchsia-400 rounded-xl px-3 py-2 text-sm font-bold text-white outline-none"
                />
              </div>
              <div className="sm:col-span-4 flex flex-col gap-1">
                <label className="text-[9.5px] uppercase font-black tracking-wider text-zinc-400">
                  Ano de Lançamento
                </label>
                <input
                  type="number"
                  value={selectedMovie.releaseYear}
                  onChange={(e) => setSelectedMovie((p) => ({ ...p, releaseYear: e.target.value }))}
                  placeholder="Ex: 2026"
                  className="bg-zinc-950 border border-zinc-800 focus:border-fuchsia-400 rounded-xl px-3 py-2 text-sm font-mono text-zinc-200 outline-none"
                />
              </div>
            </div>
          </div>

          {/* Bloco 2: Minha Nota + Média Unificada da Crítica (Slider + 6 Categorias) */}
          <div className="rounded-2xl border border-amber-400/25 bg-gradient-to-br from-amber-950/20 via-zinc-950 to-zinc-950 p-4 flex flex-col gap-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="text-[11px] font-black uppercase tracking-widest text-amber-300 flex items-center gap-1.5">
                <Sparkles className="w-3.5 h-3.5" />
                <span>Sua Nota &amp; Consenso da Crítica (Média IMDb + Meta + Rotten)</span>
              </span>
              {radarPreview && (
                <span className={`px-2.5 py-0.5 rounded-full border text-[10px] font-black ${radarPreview.cls}`}>
                  {radarPreview.icon} Clima previsto: {radarPreview.label}
                </span>
              )}
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-stretch">
              {/* Minha Nota */}
              <div className="lg:col-span-4 rounded-2xl border border-amber-400/35 bg-black/55 p-3.5 flex flex-col justify-between gap-2">
                <label className="text-[10.5px] font-black uppercase tracking-wider text-amber-300">
                  ⭐ Minha Nota Prevista (0–10)
                </label>
                <input
                  type="text"
                  value={predictedUserRating}
                  onChange={(e) => setPredictedUserRating(e.target.value)}
                  placeholder="8.500"
                  required
                  className="bg-zinc-950 border border-zinc-800 focus:border-amber-400 rounded-xl px-3 py-2.5 text-2xl font-mono font-black text-white outline-none text-center"
                />
                <div className="flex flex-wrap justify-center gap-1.5">
                  {['5.500', '7.250', '8.500', '9.400'].map((preset) => (
                    <button
                      key={preset}
                      type="button"
                      onClick={() => setPredictedUserRating(preset)}
                      className="px-2 py-0.5 rounded-md bg-zinc-900 border border-zinc-800 hover:border-amber-400/45 text-[10px] font-mono text-zinc-300 cursor-pointer"
                    >
                      {preset}
                    </button>
                  ))}
                </div>
              </div>

              {/* Slider Crítica + 6 Categorias */}
              <div className="lg:col-span-8 rounded-2xl border border-sky-400/30 bg-black/55 p-3.5 flex flex-col gap-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="text-[10.5px] font-black uppercase tracking-wider text-sky-300">
                    🍅 Termômetro da Crítica (0 a 100%)
                  </span>
                  <div className="flex items-center gap-2">
                    <span className="text-lg font-mono font-black text-white">
                      {predictedCriticAvg}%
                    </span>
                    {activeCriticCat && (
                      <span
                        className={`px-2.5 py-0.5 rounded-full border text-[10px] font-black ${activeCriticCat.pillCls}`}
                      >
                        {activeCriticCat.icon} {activeCriticCat.label}
                      </span>
                    )}
                  </div>
                </div>

                {/* Slider com trilha gradiente */}
                <div className="flex flex-col gap-1">
                  <input
                    type="range"
                    min={0}
                    max={100}
                    step={1}
                    value={predictedCriticAvg}
                    onChange={(e) => setPredictedCriticAvg(Number(e.target.value))}
                    className="w-full accent-amber-400 cursor-pointer h-2 rounded-lg"
                  />
                  <div className="flex justify-between text-[9.5px] font-mono text-zinc-500">
                    <span>0% (Massacre)</span>
                    <span>50% (Dividida)</span>
                    <span>75% (Boa)</span>
                    <span>90%+ (Amar!)</span>
                  </div>
                </div>

                {/* 6 Categorias clicáveis */}
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-1.5">
                  {CRITIC_CONSENSUS_CATEGORIES.map((cat) => {
                    const isSelected = activeCriticCat?.id === cat.id;
                    return (
                      <button
                        key={cat.id}
                        type="button"
                        onClick={() => setPredictedCriticAvg(cat.defaultScore)}
                        title={cat.desc}
                        className={`rounded-xl border px-2.5 py-1.5 text-left transition cursor-pointer flex items-center gap-2 ${
                          isSelected
                            ? `${cat.pillCls} ring-1 ring-white/30 shadow`
                            : 'border-zinc-800 bg-zinc-950/80 text-zinc-400 hover:border-zinc-700 hover:text-zinc-200'
                        }`}
                      >
                        <span className="text-sm shrink-0">{cat.icon}</span>
                        <div className="min-w-0">
                          <div className="text-[10.5px] font-black truncate">{cat.label}</div>
                          <div className="text-[9px] font-mono opacity-80">{cat.rangeLabel}</div>
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>
          </div>

          {/* Bloco 3: Cinema vs Outro Lugar + Aposta dos Marcos */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
            <div className="lg:col-span-5 rounded-2xl border border-white/10 bg-zinc-900/40 p-4 flex flex-col gap-3">
              <span className="text-[10.5px] font-black uppercase tracking-widest text-sky-300 flex items-center gap-1.5">
                <Ticket className="w-3.5 h-3.5" />
                <span>Onde Acha Que Vai Assistir?</span>
              </span>
              <div className="grid grid-cols-2 gap-2.5 flex-1">
                <button
                  type="button"
                  onClick={() => setPredictedCinema(true)}
                  className={`rounded-2xl border p-3 flex flex-col items-center justify-center gap-1.5 text-center transition cursor-pointer ${
                    predictedCinema
                      ? 'border-amber-300 bg-gradient-to-br from-rose-500/20 via-amber-500/20 to-zinc-950 text-amber-100 shadow-[0_0_20px_rgba(251,191,36,0.22)]'
                      : 'border-zinc-800 bg-zinc-950/80 text-zinc-400 hover:text-zinc-200 hover:border-zinc-700'
                  }`}
                >
                  <span className="text-2xl">🎟️</span>
                  <span className="text-xs font-black uppercase tracking-wider">No Cinema</span>
                  <span className="text-[9.5px] opacity-75">Telona / IMAX / Sala VIP</span>
                </button>

                <button
                  type="button"
                  onClick={() => setPredictedCinema(false)}
                  className={`rounded-2xl border p-3 flex flex-col items-center justify-center gap-1.5 text-center transition cursor-pointer ${
                    !predictedCinema
                      ? 'border-sky-400 bg-gradient-to-br from-sky-500/20 via-indigo-500/15 to-zinc-950 text-sky-100 shadow-[0_0_20px_rgba(56,189,248,0.2)]'
                      : 'border-zinc-800 bg-zinc-950/80 text-zinc-400 hover:text-zinc-200 hover:border-zinc-700'
                  }`}
                >
                  <span className="text-2xl">🛋️</span>
                  <span className="text-xs font-black uppercase tracking-wider">Outro Lugar</span>
                  <span className="text-[9.5px] opacity-75">Em casa / Streaming / Disco</span>
                </button>
              </div>
            </div>

            <div className="lg:col-span-7 rounded-2xl border border-purple-400/25 bg-gradient-to-br from-purple-950/20 via-zinc-950 to-zinc-950 p-4 flex flex-col gap-3">
              <div className="flex items-center justify-between gap-2 flex-wrap">
                <span className="text-[10.5px] font-black uppercase tracking-widest text-purple-300 flex items-center gap-1.5">
                  <Trophy className="w-3.5 h-3.5" />
                  <span>Aposta de Marcos (Quantos Vão Subir / Desbloquear)</span>
                </span>
                {totalManualOverride && (
                  <button
                    type="button"
                    onClick={() => setTotalManualOverride(false)}
                    className="text-[9.5px] font-bold text-purple-300 hover:text-white underline cursor-pointer"
                  >
                    Sincronizar total (soma)
                  </button>
                )}
              </div>

              <div className="grid grid-cols-3 gap-2.5">
                <div className="rounded-xl border border-amber-400/30 bg-black/50 p-2.5 flex flex-col items-center gap-1.5">
                  <span className="text-[10px] font-black text-amber-300 uppercase">🏆 Troféus</span>
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => setPredictedTrophiesCount((v) => Math.max(0, Number(v || 0) - 1))}
                      className="w-7 h-7 rounded-lg bg-zinc-900 border border-zinc-700 flex items-center justify-center text-zinc-300 hover:text-white cursor-pointer"
                    >
                      <Minus className="w-3.5 h-3.5" />
                    </button>
                    <input
                      type="number"
                      min={0}
                      max={999}
                      value={predictedTrophiesCount}
                      onChange={(e) =>
                        setPredictedTrophiesCount(Math.max(0, Math.round(Number(e.target.value) || 0)))
                      }
                      className="w-11 text-center text-base font-mono font-black text-white bg-zinc-900/80 border border-white/10 rounded-lg py-0.5 focus:outline-none focus:border-amber-400/60"
                    />
                    <button
                      type="button"
                      onClick={() => setPredictedTrophiesCount((v) => Math.max(0, Number(v || 0) + 1))}
                      className="w-7 h-7 rounded-lg bg-zinc-900 border border-zinc-700 flex items-center justify-center text-zinc-300 hover:text-white cursor-pointer"
                    >
                      <Plus className="w-3.5 h-3.5" />
                    </button>
                  </div>
                  <div className="flex items-center gap-1 text-[9.5px]">
                    {[15, 18, 22, 25].map((n) => (
                      <button
                        key={n}
                        type="button"
                        onClick={() => setPredictedTrophiesCount(n)}
                        className={`px-1.5 py-0.5 rounded border font-mono font-bold cursor-pointer ${
                          Number(predictedTrophiesCount) === n
                            ? 'border-amber-400 bg-amber-500/25 text-amber-100'
                            : 'border-zinc-800 bg-zinc-900/70 text-zinc-400 hover:text-white'
                        }`}
                      >
                        {n}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="rounded-xl border border-yellow-400/30 bg-black/50 p-2.5 flex flex-col items-center gap-1.5">
                  <span className="text-[10px] font-black text-yellow-300 uppercase">🌟 Álbum</span>
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => setPredictedAlbumCount((v) => Math.max(0, Number(v || 0) - 1))}
                      className="w-7 h-7 rounded-lg bg-zinc-900 border border-zinc-700 flex items-center justify-center text-zinc-300 hover:text-white cursor-pointer"
                    >
                      <Minus className="w-3.5 h-3.5" />
                    </button>
                    <input
                      type="number"
                      min={0}
                      max={999}
                      value={predictedAlbumCount}
                      onChange={(e) =>
                        setPredictedAlbumCount(Math.max(0, Math.round(Number(e.target.value) || 0)))
                      }
                      className="w-11 text-center text-base font-mono font-black text-white bg-zinc-900/80 border border-white/10 rounded-lg py-0.5 focus:outline-none focus:border-yellow-400/60"
                    />
                    <button
                      type="button"
                      onClick={() => setPredictedAlbumCount((v) => Math.max(0, Number(v || 0) + 1))}
                      className="w-7 h-7 rounded-lg bg-zinc-900 border border-zinc-700 flex items-center justify-center text-zinc-300 hover:text-white cursor-pointer"
                    >
                      <Plus className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>

                <div className="rounded-xl border border-fuchsia-400/45 bg-fuchsia-950/25 p-2.5 flex flex-col items-center gap-1.5">
                  <span className="text-[10px] font-black text-fuchsia-300 uppercase">🔮 Total</span>
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => {
                        setTotalManualOverride(true);
                        setPredictedTotalMilestones((v) => Math.max(0, Number(v || 0) - 1));
                      }}
                      className="w-7 h-7 rounded-lg bg-zinc-900 border border-zinc-700 flex items-center justify-center text-zinc-300 hover:text-white cursor-pointer"
                    >
                      <Minus className="w-3.5 h-3.5" />
                    </button>
                    <input
                      type="number"
                      min={0}
                      max={999}
                      value={predictedTotalMilestones}
                      onChange={(e) => {
                        setTotalManualOverride(true);
                        setPredictedTotalMilestones(Math.max(0, Math.round(Number(e.target.value) || 0)));
                      }}
                      className="w-12 text-center text-base font-mono font-black text-fuchsia-100 bg-black/50 border border-fuchsia-400/30 rounded-lg py-0.5 focus:outline-none focus:border-fuchsia-400"
                    />
                    <button
                      type="button"
                      onClick={() => {
                        setTotalManualOverride(true);
                        setPredictedTotalMilestones((v) => Math.max(0, Number(v || 0) + 1));
                      }}
                      className="w-7 h-7 rounded-lg bg-zinc-900 border border-zinc-700 flex items-center justify-center text-zinc-300 hover:text-white cursor-pointer"
                    >
                      <Plus className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              </div>
              <p className="text-[10px] text-zinc-400">
                Mesma contagem do filtro &ldquo;Último Filme&rdquo; nos Troféus: conta todos que avançarem ou desbloquearem (geralmente 15 a 25) + estrelas do Álbum da Fama.
              </p>
            </div>
          </div>

          {/* Bloco 4: As 8 Tags Pessoais */}
          <div className="rounded-2xl border border-white/10 bg-zinc-900/40 p-4 flex flex-col gap-2.5">
            <div className="flex items-center justify-between gap-2">
              <span className="text-[10.5px] font-black uppercase tracking-widest text-amber-300 flex items-center gap-1.5">
                <Tag className="w-3.5 h-3.5" />
                <span>Tags Pessoais Previstas (8 Selos de Emoção)</span>
              </span>
              <span className="text-[10px] font-mono text-zinc-400">
                {predictedTags.length} marcada{predictedTags.length === 1 ? '' : 's'}
              </span>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
              {PERSONAL_CAPSULE_TAGS_META.map((tag) => {
                const active = predictedTags.includes(tag.name);
                return (
                  <button
                    key={tag.name}
                    type="button"
                    onClick={() => toggleTag(tag.name)}
                    className={`px-3 py-2 rounded-xl border text-xs font-bold flex items-center gap-2 transition cursor-pointer ${
                      active
                        ? 'border-amber-400/75 bg-amber-500/20 text-amber-100 shadow-[0_0_14px_rgba(245,158,11,0.18)]'
                        : 'border-zinc-800 bg-zinc-950/75 text-zinc-400 hover:border-zinc-700 hover:text-zinc-200'
                    }`}
                  >
                    <span>{tag.icon}</span>
                    <span className="truncate">{tag.name}</span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Bloco 5: Bilhete + Modo Lab */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-stretch">
            <div className="lg:col-span-8 flex flex-col gap-1.5">
              <label className="text-[10.5px] font-black uppercase tracking-widest text-zinc-300">
                ✉️ Bilhete para o Eu do Futuro
              </label>
              <textarea
                rows={3}
                value={noteToFuture}
                onChange={(e) => setNoteToFuture(e.target.value)}
                placeholder="Ex: Tenho certeza que vou chorar no último ato e que vai virar Top 3 do ano..."
                className="flex-1 bg-zinc-950 border border-zinc-800 focus:border-fuchsia-400 rounded-2xl px-3.5 py-2.5 text-sm text-zinc-100 outline-none resize-none placeholder:text-zinc-600"
              />
            </div>

            <div className="lg:col-span-4 flex flex-col justify-between gap-2.5 rounded-2xl border border-purple-500/30 bg-purple-950/15 p-3.5">
              <div>
                <div className="text-xs font-black text-purple-200 flex items-center gap-1.5">
                  <Lock className="w-3.5 h-3.5" />
                  <span>Sigilo Absoluto no Cofre</span>
                </div>
                <p className="text-[10.5px] text-zinc-400 mt-1 leading-snug">
                  Depois de selar, seus chutes ficam trancados sem opção de espiar até o filme real entrar no catálogo.
                </p>
              </div>

              {allowLab && (
                <label className="flex items-center justify-between gap-2 pt-2 border-t border-white/10 text-[10.5px] font-bold text-cyan-300 cursor-pointer">
                  <span>🧪 Marcar como item de Teste (Lab)</span>
                  <input
                    type="checkbox"
                    checked={isLabMode}
                    onChange={(e) => setIsLabMode(e.target.checked)}
                    className="accent-cyan-400 w-4 h-4 cursor-pointer"
                  />
                </label>
              )}
            </div>
          </div>

          {/* Rodapé */}
          <div className="flex items-center justify-end gap-2.5 pt-3 border-t border-white/10">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2.5 rounded-xl border border-zinc-800 bg-zinc-950 hover:bg-zinc-900 text-xs font-bold text-zinc-400 cursor-pointer"
            >
              Cancelar
            </button>
            <button
              type="submit"
              disabled={saving}
              className="px-5 py-2.5 rounded-xl bg-gradient-to-r from-fuchsia-500 via-purple-500 to-amber-500 hover:brightness-110 disabled:opacity-50 text-white text-xs font-black uppercase tracking-wider flex items-center gap-2 shadow-lg shadow-fuchsia-500/25 cursor-pointer"
            >
              <Lock className="w-3.5 h-3.5" />
              <span>{saving ? 'Selando...' : 'Lacrar Cápsula no Cofre'}</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
