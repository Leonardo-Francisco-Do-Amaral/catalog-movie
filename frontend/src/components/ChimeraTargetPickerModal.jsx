import React, { useEffect, useRef, useState } from 'react';
import axios from 'axios';
import {
  AlertTriangle,
  CheckCircle2,
  Film,
  Lock,
  PenLine,
  Pin,
  RefreshCw,
  Search,
  Sparkles,
  Star,
  X,
  XCircle,
} from 'lucide-react';
import { API_BASE_URL } from '../utils/apiConfig';

export default function ChimeraTargetPickerModal({
  contract,
  onClose = () => {},
  onPinTarget = async () => {},
}) {
  const [modeTab, setModeTab] = useState('search'); // 'search' | 'manual'
  const [queryText, setQueryText] = useState('');
  const [searching, setSearching] = useState(false);
  const [searchError, setSearchError] = useState('');
  const [results, setResults] = useState([]);
  const [hasSearched, setHasSearched] = useState(false);

  const [manualTitle, setManualTitle] = useState('');
  const [manualYear, setManualYear] = useState('');
  const [pinBusyKey, setPinBusyKey] = useState(null);
  const searchSeqRef = useRef(0);

  useEffect(() => {
    searchSeqRef.current += 1;
    setModeTab('search');
    setQueryText('');
    setResults([]);
    setHasSearched(false);
    setSearchError('');
    setManualTitle('');
    setManualYear('');
    setPinBusyKey(null);
  }, [contract?.id]);

  // Busca em tempo real conforme o usuário digita (igual no catálogo)
  useEffect(() => {
    if (!contract?.id || modeTab !== 'search') return undefined;
    const clean = queryText.trim();
    if (clean.length < 2) {
      searchSeqRef.current += 1;
      setResults([]);
      setHasSearched(false);
      setSearching(false);
      setSearchError('');
      return undefined;
    }

    const seq = ++searchSeqRef.current;
    const controller = new AbortController();
    const timer = setTimeout(async () => {
      setSearching(true);
      setSearchError('');
      try {
        const res = await axios.get(`${API_BASE_URL}/chimeras/search-movie`, {
          params: { chimeraId: contract.id, q: clean },
          signal: controller.signal,
        });
        if (searchSeqRef.current !== seq) return;
        setResults(Array.isArray(res.data?.results) ? res.data.results : []);
        setHasSearched(true);
      } catch (err) {
        if (axios.isCancel(err) || err?.name === 'CanceledError') return;
        if (searchSeqRef.current !== seq) return;
        setSearchError(err.response?.data?.error || 'Erro ao pesquisar filmes no radar.');
      } finally {
        if (searchSeqRef.current === seq) {
          setSearching(false);
        }
      }
    }, 350);

    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [queryText, modeTab, contract?.id]);

  if (!contract) return null;
  const r = contract.recipe || {};

  const handleSearch = async (e) => {
    if (e) e.preventDefault();
    const clean = queryText.trim();
    if (clean.length < 2) {
      setSearchError('Digite pelo menos 2 caracteres para buscar no radar TMDB.');
      return;
    }
    const seq = ++searchSeqRef.current;
    setSearching(true);
    setSearchError('');
    setHasSearched(true);
    try {
      const res = await axios.get(`${API_BASE_URL}/chimeras/search-movie`, {
        params: { chimeraId: contract.id, q: clean },
      });
      if (searchSeqRef.current !== seq) return;
      setResults(Array.isArray(res.data?.results) ? res.data.results : []);
    } catch (err) {
      if (searchSeqRef.current !== seq) return;
      setSearchError(err.response?.data?.error || 'Erro ao pesquisar filmes no radar.');
    } finally {
      if (searchSeqRef.current === seq) {
        setSearching(false);
      }
    }
  };

  const handlePinSearchItem = async (item) => {
    if (!item || item.inFutureVault || pinBusyKey) return;
    setPinBusyKey(`tmdb_${item.tmdbId}`);
    setSearchError('');
    try {
      await onPinTarget(contract.id, {
        tmdbId: item.tmdbId,
        title: item.title,
        originalTitle: item.originalTitle,
        releaseYear: item.releaseYear,
        posterUrl: item.posterUrl,
        backdropUrl: item.backdropUrl,
        runtime: item.runtime,
        countries: item.countries,
        genres: item.genres,
        directors: item.directors,
        source: 'custom_search',
        note: null,
      });
      onClose();
    } catch (err) {
      setSearchError(err?.response?.data?.error || err?.message || 'Não foi possível travar este filme.');
    } finally {
      setPinBusyKey(null);
    }
  };

  const handlePinManual = async (e) => {
    e.preventDefault();
    const cleanTitle = manualTitle.trim();
    if (!cleanTitle || pinBusyKey) return;
    setPinBusyKey('manual');
    setSearchError('');
    const parsedYear = manualYear.trim() ? Number(manualYear.trim()) : null;
    try {
      await onPinTarget(contract.id, {
        tmdbId: null,
        title: cleanTitle,
        releaseYear: Number.isFinite(parsedYear) && parsedYear > 1880 ? parsedYear : null,
        countries: [],
        genres: [],
        source: 'manual_title',
        note: null,
      });
      onClose();
    } catch (err) {
      setSearchError(err?.response?.data?.error || err?.message || 'Erro ao travar título próprio.');
    } finally {
      setPinBusyKey(null);
    }
  };

  const CheckPill = ({ ok, label }) => (
    <span
      className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-md border text-[10px] font-bold ${
        ok
          ? 'bg-emerald-500/15 border-emerald-400/40 text-emerald-200'
          : 'bg-rose-500/15 border-rose-400/45 text-rose-200'
      }`}
    >
      {ok ? <CheckCircle2 className="w-3 h-3" /> : <XCircle className="w-3 h-3" />}
      <span>{label}</span>
    </span>
  );

  return (
    <div
      className="fixed inset-0 z-[130] bg-black/80 backdrop-blur-md flex items-center justify-center p-3 sm:p-5 overflow-y-auto"
      onClick={onClose}
    >
      <div
        className="w-full max-w-3xl max-h-[90vh] overflow-y-auto rounded-3xl border border-emerald-400/35 bg-zinc-950 p-5 sm:p-6 shadow-[0_28px_90px_rgba(0,0,0,0.92)] flex flex-col gap-4"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Cabeçalho */}
        <div className="flex items-start justify-between gap-3">
          <div>
            <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-emerald-500/15 border border-emerald-400/40 text-emerald-200 text-[10px] font-black uppercase tracking-widest">
              <Pin className="w-3 h-3" />
              <span>Travar Alvo da Quimera #{contract.id}</span>
            </span>
            <h3 className="text-lg sm:text-xl font-black text-white mt-1.5">
              {r.creatureTitle || `Quimera #${contract.id}`}
            </h3>
            <p className="text-xs text-zinc-400 mt-0.5">
              Escolha um filme pelo Radar com Raio-X automático ou escreva um título próprio para fixar na Quimera e destacar na Principal.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-2 rounded-xl bg-zinc-900 hover:bg-zinc-800 border border-white/10 text-zinc-300 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Resumo dos 4 Pilares */}
        <div className="rounded-2xl border border-white/10 bg-zinc-900/60 p-3 flex flex-wrap gap-2 text-[11px]">
          <span className="px-2.5 py-1 rounded-lg bg-amber-500/15 border border-amber-400/35 text-amber-200 font-bold">
            ⏳ {r.minYear}–{r.maxYear} (Ouro: {r.targetYear})
          </span>
          <span className="px-2.5 py-1 rounded-lg bg-emerald-500/15 border border-emerald-400/35 text-emerald-200 font-bold">
            {r.blockIcon} {r.blockLabel} (Ouro: {r.jackpotCountry})
          </span>
          <span className="px-2.5 py-1 rounded-lg bg-fuchsia-500/15 border border-fuchsia-400/35 text-fuchsia-200 font-bold">
            🎬 {(r.genres || []).slice(0, 3).join(' / ')}
          </span>
          <span className="px-2.5 py-1 rounded-lg bg-cyan-500/15 border border-cyan-400/35 text-cyan-200 font-bold">
            🏷️ Tag Ouro: {r.jackpotTag}
          </span>
        </div>

        {/* Seletor Busca vs Título Próprio */}
        <div className="flex items-center gap-2 border-b border-white/10 pb-2">
          <button
            type="button"
            onClick={() => setModeTab('search')}
            className={`px-3.5 py-2 rounded-xl text-xs font-black uppercase tracking-wider inline-flex items-center gap-1.5 cursor-pointer transition ${
              modeTab === 'search'
                ? 'bg-emerald-500 text-slate-950'
                : 'bg-zinc-900 text-zinc-300 hover:bg-zinc-800 border border-white/10'
            }`}
          >
            <Search className="w-3.5 h-3.5" />
            <span>Buscar no Radar + Raio-X</span>
          </button>
          <button
            type="button"
            onClick={() => setModeTab('manual')}
            className={`px-3.5 py-2 rounded-xl text-xs font-black uppercase tracking-wider inline-flex items-center gap-1.5 cursor-pointer transition ${
              modeTab === 'manual'
                ? 'bg-amber-400 text-slate-950'
                : 'bg-zinc-900 text-zinc-300 hover:bg-zinc-800 border border-white/10'
            }`}
          >
            <PenLine className="w-3.5 h-3.5" />
            <span>Colocar Título Próprio</span>
          </button>
        </div>

        {searchError && (
          <div className="rounded-xl border border-rose-400/45 bg-rose-950/40 px-3.5 py-2 text-xs text-rose-200 flex items-center gap-2">
            <AlertTriangle className="w-4 h-4 shrink-0" />
            <span>{searchError}</span>
          </div>
        )}

        {modeTab === 'search' ? (
          <div className="flex flex-col gap-3">
            <form onSubmit={handleSearch} className="relative flex flex-col sm:flex-row gap-2">
              <div className="relative flex-1">
                <Search className="w-4 h-4 text-zinc-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  type="text"
                  autoFocus
                  value={queryText}
                  onChange={(e) => setQueryText(e.target.value)}
                  placeholder="Vá digitando o nome do filme (ex.: Oldboy, Seven, Suspiria...)"
                  className="w-full rounded-xl border border-white/15 bg-zinc-900 pl-10 pr-24 py-2.5 text-sm text-white placeholder:text-zinc-500 focus:outline-none focus:border-emerald-400"
                />
                {searching && (
                  <span className="absolute right-3 top-1/2 -translate-y-1/2 inline-flex items-center gap-1 text-[10px] font-bold text-emerald-300">
                    <RefreshCw className="w-3 h-3 animate-spin" />
                    <span>Buscando...</span>
                  </span>
                )}
              </div>
              <button
                type="submit"
                disabled={searching}
                className="px-4 py-2.5 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 text-xs font-black uppercase tracking-wider inline-flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-50"
              >
                {searching ? <RefreshCw className="w-4 h-4 animate-spin" /> : <Search className="w-4 h-4" />}
                <span>Buscar</span>
              </button>
            </form>

            {results.length > 0 ? (
              <div className="flex flex-col gap-2.5">
                {results.map((item) => {
                  const c = item.compatibility || {};
                  const busyThis = pinBusyKey === `tmdb_${item.tmdbId}`;
                  return (
                    <div
                      key={item.tmdbId}
                      className={`rounded-2xl border p-3 flex flex-col sm:flex-row gap-3 transition ${
                        item.inFutureVault
                          ? 'border-purple-400/45 bg-purple-950/25'
                          : c.compatible
                            ? 'border-emerald-400/40 bg-zinc-900/75'
                            : 'border-white/10 bg-zinc-900/50'
                      }`}
                    >
                      <div className="w-16 h-24 rounded-xl overflow-hidden bg-zinc-800 shrink-0 border border-white/10">
                        {item.posterUrl ? (
                          <img
                            src={item.posterUrl}
                            alt={item.title}
                            className={`w-full h-full object-cover ${item.inFutureVault ? 'brightness-50' : ''}`}
                          />
                        ) : (
                          <div className="w-full h-full flex items-center justify-center text-zinc-500">
                            <Film className="w-5 h-5" />
                          </div>
                        )}
                      </div>

                      <div className="min-w-0 flex-1 flex flex-col gap-1.5">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <div className="min-w-0">
                            <div className="text-sm font-black text-white truncate">
                              {item.title}
                            </div>
                            <div className="text-[11px] text-zinc-400">
                              {item.releaseYear || '?'}
                              {item.runtime ? ` • ${item.runtime} min` : ''}
                              {item.countries?.length ? ` • ${item.countries.slice(0, 2).join(', ')}` : ''}
                              {item.directors?.length ? ` • Dir. ${item.directors[0]}` : ''}
                            </div>
                          </div>

                          <div className="flex items-center gap-1.5 shrink-0">
                            {!item.inFutureVault && item.albumCount > 0 && (
                              <span
                                title={item.albumNames?.join(', ')}
                                className="px-2 py-0.5 rounded-full bg-amber-500/20 border border-amber-400/55 text-amber-200 text-[10px] font-black inline-flex items-center gap-0.5"
                              >
                                <Star className="w-2.5 h-2.5 fill-amber-300 text-amber-300" />
                                <span>{item.albumCount}</span>
                              </span>
                            )}
                          </div>
                        </div>

                        {item.inFutureVault ? (
                          <div className="inline-flex items-center gap-1.5 text-xs text-purple-200 font-bold">
                            <Lock className="w-3.5 h-3.5" />
                            <span>Filme selado no Cofre (Cápsula do Futuro) — bloqueado por anti-spoiler.</span>
                          </div>
                        ) : (
                          <>
                            <div className="flex flex-wrap gap-1.5">
                              <CheckPill ok={c.yearOk} label="Ano" />
                              <CheckPill ok={c.countryOk} label="País" />
                              <CheckPill
                                ok={c.genreOk}
                                label={
                                  c.genreOk && c.matchedGenres?.length > 0
                                    ? `Gênero (${c.matchedGenres[0]})`
                                    : 'Gênero (mín. 1)'
                                }
                              />
                              <CheckPill ok={c.runtimeOk} label="Duração" />
                              {item.alreadyWatched && (
                                <span className="px-2 py-0.5 rounded-md bg-zinc-800 border border-zinc-600 text-zinc-200 text-[10px] font-bold">
                                  Já no Catálogo
                                </span>
                              )}
                              {item.synergyBadges?.slice(0, 3).map((sb, i) => (
                                <span
                                  key={`${sb}_${i}`}
                                  className="px-2 py-0.5 rounded-md bg-amber-500/15 border border-amber-400/35 text-amber-200 text-[10px] font-bold"
                                >
                                  {sb}
                                </span>
                              ))}
                            </div>
                            {c.warnings?.length > 0 && (
                              <div className="text-[10.5px] text-rose-300">
                                ⚠️ {c.warnings.join(' • ')}
                              </div>
                            )}
                            <div className="text-[11px] text-zinc-300 italic truncate">
                              {item.oraclePitch}
                            </div>
                          </>
                        )}
                      </div>

                      <div className="flex sm:flex-col justify-end items-stretch sm:items-end gap-2 shrink-0">
                        <button
                          type="button"
                          disabled={item.inFutureVault || Boolean(pinBusyKey)}
                          onClick={() => handlePinSearchItem(item)}
                          className={`px-3.5 py-2 rounded-xl text-[11px] font-black uppercase tracking-wider inline-flex items-center justify-center gap-1.5 cursor-pointer transition disabled:opacity-45 ${
                            c.compatible
                              ? 'bg-emerald-500 hover:bg-emerald-400 text-slate-950'
                              : 'bg-zinc-800 hover:bg-zinc-700 text-amber-200 border border-amber-400/40'
                          }`}
                        >
                          <Pin className="w-3.5 h-3.5" />
                          <span>{busyThis ? 'Travando...' : c.compatible ? 'Travar Alvo' : 'Travar c/ Aviso'}</span>
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            ) : hasSearched && !searching ? (
              <div className="rounded-2xl border border-dashed border-white/15 p-5 text-center text-xs text-zinc-400">
                Nenhum filme encontrado para &ldquo;{queryText}&rdquo;. Você pode trocar os termos ou usar a aba <strong>Colocar Título Próprio</strong>.
              </div>
            ) : null}
          </div>
        ) : (
          <form onSubmit={handlePinManual} className="flex flex-col gap-3 rounded-2xl border border-amber-400/25 bg-amber-950/15 p-4">
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div className="sm:col-span-2 flex flex-col gap-1">
                <label className="text-[11px] font-black uppercase tracking-wider text-amber-200">
                  Título do Filme Próprio *
                </label>
                <input
                  type="text"
                  required
                  value={manualTitle}
                  onChange={(e) => setManualTitle(e.target.value)}
                  placeholder="Ex.: O Castelo no Céu, O Sacrifício..."
                  className="rounded-xl border border-white/15 bg-zinc-900 px-3.5 py-2 text-sm text-white placeholder:text-zinc-500 focus:outline-none focus:border-amber-400"
                />
              </div>
              <div className="flex flex-col gap-1">
                <label className="text-[11px] font-black uppercase tracking-wider text-amber-200">
                  Ano (opcional)
                </label>
                <input
                  type="number"
                  min={1895}
                  max={2035}
                  value={manualYear}
                  onChange={(e) => setManualYear(e.target.value)}
                  placeholder={String(r.targetYear || 1995)}
                  className="rounded-xl border border-white/15 bg-zinc-900 px-3.5 py-2 text-sm text-white placeholder:text-zinc-500 focus:outline-none focus:border-amber-400"
                />
              </div>
            </div>

            <div className="flex items-center justify-between gap-3 pt-1">
              <span className="text-[11px] text-zinc-400 flex items-center gap-1.5">
                <Sparkles className="w-3.5 h-3.5 text-amber-300 shrink-0" />
                <span>Cria um cartaz de alvo selado na Quimera e joga direto para a Principal.</span>
              </span>
              <button
                type="submit"
                disabled={!manualTitle.trim() || Boolean(pinBusyKey)}
                className="px-4 py-2.5 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 text-xs font-black uppercase tracking-wider inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-45 shrink-0"
              >
                <Pin className="w-3.5 h-3.5" />
                <span>{pinBusyKey === 'manual' ? 'Travando...' : 'Travar Título Próprio'}</span>
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}
