import React, { useEffect, useState } from 'react';
import axios from 'axios';
import { CheckCircle2, Disc3, Film, Lock, Plus, Search, ShieldCheck, X } from 'lucide-react';
import { API_BASE_URL, resolveBackendAssetUrl } from '../../utils/apiConfig';
import { SHELF_MEDIA_FORMATS } from './shelfMediaFormats';

const SPINE_PRESETS = [
  { id: 'auto', label: 'Automática', spineStyle: null },
  { id: 'sky', label: 'Azul Safira', spineStyle: { bg: '#0f172a', accent: '#38bdf8' } },
  { id: 'crimson', label: 'Vermelho Rubi', spineStyle: { bg: '#1f1215', accent: '#f43f5e' } },
  { id: 'amber', label: 'Âmbar Dourado', spineStyle: { bg: '#1c1917', accent: '#f59e0b' } },
  { id: 'violet', label: 'Violeta Neon', spineStyle: { bg: '#1e1b4b', accent: '#a78bfa' } },
  { id: 'emerald', label: 'Esmeralda', spineStyle: { bg: '#14231b', accent: '#34d399' } },
];

export default function PhysicalShelfAddModal({ isOpen, onClose, onSaved }) {
  const [searchQuery, setSearchQuery] = useState('');
  const [searching, setSearching] = useState(false);
  const [searchResults, setSearchResults] = useState([]);

  const [selectedMovie, setSelectedMovie] = useState({
    tmdbId: null,
    title: '',
    originalTitle: '',
    releaseYear: '',
    posterUrl: '',
    capsuleLocked: false,
    alreadyInCatalog: false,
    existingShelfFormats: [],
  });

  const [category, setCategory] = useState('bluray_original');
  const [editionLabel, setEditionLabel] = useState('');
  const [spinePresetId, setSpinePresetId] = useState('auto');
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
      posterUrl: '',
      capsuleLocked: false,
      alreadyInCatalog: false,
      existingShelfFormats: [],
    });
    setCategory('bluray_original');
    setEditionLabel('');
    setSpinePresetId('auto');
  }, [isOpen]);

  useEffect(() => {
    if (!isOpen) return;
    if (searchQuery.trim().length < 2) {
      setSearchResults([]);
      return;
    }
    const tid = setTimeout(async () => {
      setSearching(true);
      try {
        const includeLab =
          typeof window !== 'undefined' && window.localStorage.getItem('future_capsule_show_lab') === '1';
        const res = await axios.get(`${API_BASE_URL}/physical-shelf/search-tmdb`, {
          params: { query: searchQuery.trim(), includeLab: includeLab ? '1' : '0' },
          timeout: 15000,
        });
        if (res.data?.success) {
          setSearchResults(res.data.results || []);
        }
      } catch {
        // ignore transient search errors
      } finally {
        setSearching(false);
      }
    }, 380);
    return () => clearTimeout(tid);
  }, [searchQuery, isOpen]);

  if (!isOpen) return null;

  const handleSelectResult = (item) => {
    setSelectedMovie({
      tmdbId: item.tmdbId || null,
      title: item.title || '',
      originalTitle: item.originalTitle || '',
      releaseYear: item.releaseYear ? String(item.releaseYear) : '',
      posterUrl: item.posterUrl || '',
      capsuleLocked: Boolean(item.capsuleLocked),
      alreadyInCatalog: Boolean(item.alreadyInCatalog),
      existingShelfFormats: Array.isArray(item.existingShelfFormats) ? item.existingShelfFormats : [],
    });
    setSearchQuery('');
    setSearchResults([]);
    setErrorMsg('');
  };

  const selectedSpineStyle =
    SPINE_PRESETS.find((p) => p.id === spinePresetId)?.spineStyle || null;

  const alreadyHasSameFormat = (selectedMovie.existingShelfFormats || []).includes(category);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setErrorMsg('');

    const cleanTitle = String(selectedMovie.title || '').trim();
    if (!cleanTitle) {
      setErrorMsg('Escolha um filme na busca TMDB ou digite o título antes de adicionar.');
      return;
    }

    const includeLab =
      typeof window !== 'undefined' && window.localStorage.getItem('future_capsule_show_lab') === '1';

    setSaving(true);
    try {
      const res = await axios.post(`${API_BASE_URL}/physical-shelf/items`, {
        tmdbId: selectedMovie.tmdbId || null,
        title: cleanTitle,
        originalTitle: selectedMovie.originalTitle || null,
        releaseYear: selectedMovie.releaseYear ? Number(selectedMovie.releaseYear) : null,
        posterUrl: selectedMovie.posterUrl || null,
        category,
        editionLabel: editionLabel.trim() || null,
        spineStyle: selectedSpineStyle,
        includeLab,
      });

      if (res.data?.success && res.data?.data) {
        if (res.data.data.alreadyExistsInFormat) {
          setErrorMsg('Este filme já está cadastrado neste mesmo formato na estante.');
          setSaving(false);
          return;
        }
        onSaved?.({
          mode: 'single',
          ...res.data.data,
        });
        onClose?.();
      }
    } catch (err) {
      setErrorMsg(err.response?.data?.error || err.message || 'Erro ao adicionar filme à estante.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="fixed inset-0 z-[70] bg-black/85 backdrop-blur-md flex items-center justify-center p-2 sm:p-4">
      <div className="w-full max-w-3xl max-h-[92vh] overflow-hidden rounded-3xl border border-amber-500/35 bg-gradient-to-b from-[#1a1109] via-zinc-950 to-zinc-950 shadow-[0_25px_75px_rgba(0,0,0,0.88)] flex flex-col">
        {/* Cabeçalho */}
        <div className="px-5 py-4 border-b border-white/10 bg-black/45 flex items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-10 h-10 rounded-2xl bg-amber-500/15 border border-amber-400/40 flex items-center justify-center text-amber-300 shrink-0">
              <Disc3 className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-2 flex-wrap">
                <h3 className="text-base sm:text-lg font-black text-white tracking-tight">
                  Adicionar Filme na Estante Física
                </h3>
                <span className="px-2 py-0.5 rounded-full bg-purple-500/15 border border-purple-400/40 text-[9.5px] font-black uppercase tracking-wider text-purple-200 inline-flex items-center gap-1">
                  <ShieldCheck className="w-3 h-3" />
                  <span>Trava Auto do Cofre</span>
                </span>
              </div>
              <p className="text-[11px] text-zinc-400 truncate">
                Busque no TMDB (sem spoilers) e escolha se entrou como Blu-ray Original, Alternativo ou DVD.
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
            <label className="text-[10.5px] font-black uppercase tracking-widest text-amber-300 flex items-center gap-1.5">
              <Search className="w-3.5 h-3.5" />
              <span>Buscar Filme no TMDB (Sem Sinopse &amp; Sem Notas)</span>
            </label>
            <div className="relative">
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Digite o título do filme adquirido..."
                className="w-full bg-zinc-950 border border-zinc-800 focus:border-amber-400 rounded-xl px-3.5 py-2.5 text-sm text-zinc-100 outline-none placeholder:text-zinc-600"
              />
              {searching && (
                <div className="absolute right-3 top-1/2 -translate-y-1/2 w-4 h-4 border-2 border-amber-400/30 border-t-amber-400 rounded-full animate-spin" />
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
                      {item.capsuleLocked && (
                        <span className="px-2 py-0.5 rounded-md bg-purple-500/20 border border-purple-400/50 text-[9px] font-black text-purple-200 inline-flex items-center gap-1">
                          <Lock className="w-2.5 h-2.5" />
                          <span>No Cofre (Tranca Auto)</span>
                        </span>
                      )}
                      {item.alreadyInCatalog && (
                        <span className="px-2 py-0.5 rounded-md bg-emerald-500/15 border border-emerald-400/40 text-[9px] font-black text-emerald-200">
                          Já assistido
                        </span>
                      )}
                      {item.existingShelfFormats?.length > 0 && (
                        <span className="px-2 py-0.5 rounded-md bg-sky-500/15 border border-sky-400/40 text-[9px] font-black text-sky-200">
                          Na estante:{' '}
                          {item.existingShelfFormats
                            .map((f) => SHELF_MEDIA_FORMATS.find((m) => m.id === f)?.shortLabel || f)
                            .join(', ')}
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
                className="w-14 h-21 object-cover rounded-xl border border-amber-400/35 shrink-0 shadow-lg"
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
                  placeholder="Ex: Duna: Parte Dois"
                  className="bg-zinc-950 border border-zinc-800 focus:border-amber-400 rounded-xl px-3 py-2 text-sm font-bold text-white outline-none placeholder:text-zinc-600"
                />
              </div>
              <div className="sm:col-span-4 flex flex-col gap-1">
                <label className="text-[9.5px] uppercase font-black tracking-wider text-zinc-400">
                  Ano (Opcional)
                </label>
                <input
                  type="number"
                  value={selectedMovie.releaseYear}
                  onChange={(e) => setSelectedMovie((p) => ({ ...p, releaseYear: e.target.value }))}
                  placeholder="2024"
                  className="bg-zinc-950 border border-zinc-800 focus:border-amber-400 rounded-xl px-3 py-2 text-sm font-mono text-zinc-200 outline-none placeholder:text-zinc-600"
                />
              </div>
            </div>
          </div>

          {selectedMovie.capsuleLocked && (
            <div className="rounded-2xl border border-purple-400/50 bg-purple-500/15 px-4 py-3 text-xs text-purple-100 flex items-center gap-2.5">
              <Lock className="w-4 h-4 text-purple-300 shrink-0" />
              <span>
                <strong>Este filme está selado no Cofre!</strong> Ele será salvo na estante já trancado
                automaticamente até você assistir e revelar a cápsula.
              </span>
            </div>
          )}

          {/* Bloco 2: Tipo / Formato da Mídia */}
          <div className="rounded-2xl border border-white/10 bg-zinc-900/40 p-4 flex flex-col gap-3">
            <label className="text-[10.5px] font-black uppercase tracking-widest text-zinc-300">
              Formato na Estante*
            </label>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
              {SHELF_MEDIA_FORMATS.map((fmt) => {
                const active = category === fmt.id;
                const existsHere = (selectedMovie.existingShelfFormats || []).includes(fmt.id);
                return (
                  <button
                    key={fmt.id}
                    type="button"
                    onClick={() => setCategory(fmt.id)}
                    className={`px-3.5 py-2.5 rounded-xl border text-left transition cursor-pointer flex items-center justify-between gap-2 ${
                      active
                        ? `${fmt.pillCls} ring-1 ring-white/25`
                        : 'border-zinc-800 bg-zinc-950/70 text-zinc-400 hover:text-zinc-200 hover:border-zinc-700'
                    }`}
                  >
                    <span className="text-xs font-black">{fmt.label}</span>
                    {existsHere ? (
                      <span className="text-[9.5px] font-mono text-amber-300">Já tem</span>
                    ) : active ? (
                      <CheckCircle2 className="w-4 h-4 shrink-0" />
                    ) : null}
                  </button>
                );
              })}
            </div>

            {alreadyHasSameFormat && (
              <p className="text-[11px] font-bold text-amber-300">
                Você já possui este filme cadastrado exatamente em{' '}
                {SHELF_MEDIA_FORMATS.find((f) => f.id === category)?.label}. Escolha outro formato caso
                queira ter uma segunda edição.
              </p>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
              <div className="flex flex-col gap-1">
                <label className="text-[9.5px] uppercase font-black tracking-wider text-zinc-400">
                  Selo / Edição (Opcional)
                </label>
                <input
                  type="text"
                  value={editionLabel}
                  onChange={(e) => setEditionLabel(e.target.value)}
                  placeholder="Ex: Edição Especial • Steelbook • 2 Discos"
                  className="bg-zinc-950 border border-zinc-800 focus:border-amber-400 rounded-xl px-3 py-2 text-xs text-zinc-100 outline-none placeholder:text-zinc-600"
                />
              </div>

              <div className="flex flex-col gap-1">
                <label className="text-[9.5px] uppercase font-black tracking-wider text-zinc-400">
                  Cor da Lombada
                </label>
                <div className="flex flex-wrap items-center gap-1.5 pt-0.5">
                  {SPINE_PRESETS.map((preset) => {
                    const active = spinePresetId === preset.id;
                    return (
                      <button
                        key={preset.id}
                        type="button"
                        onClick={() => setSpinePresetId(preset.id)}
                        title={preset.label}
                        className={`px-2.5 py-1.5 rounded-lg border text-[10px] font-bold inline-flex items-center gap-1.5 cursor-pointer transition ${
                          active
                            ? 'border-amber-400 bg-amber-500/20 text-amber-100'
                            : 'border-zinc-800 bg-zinc-950 text-zinc-400 hover:text-zinc-200'
                        }`}
                      >
                        {preset.spineStyle && (
                          <span
                            className="w-2.5 h-2.5 rounded-full border border-white/25"
                            style={{ backgroundColor: preset.spineStyle.accent }}
                          />
                        )}
                        <span>{preset.label}</span>
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>
          </div>

          <div className="flex items-center justify-end gap-2.5 pt-2 border-t border-white/10">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2.5 rounded-xl border border-white/10 bg-zinc-900 hover:bg-zinc-800 text-xs font-bold text-zinc-300 cursor-pointer transition"
            >
              Cancelar
            </button>
            <button
              type="submit"
              disabled={saving || alreadyHasSameFormat}
              className="px-5 py-2.5 rounded-xl bg-gradient-to-r from-amber-500 via-orange-500 to-amber-400 hover:brightness-110 disabled:opacity-45 text-slate-950 text-xs font-black uppercase tracking-wider shadow-lg shadow-amber-500/20 inline-flex items-center gap-1.5 cursor-pointer transition"
            >
              <Plus className="w-4 h-4 stroke-[2.5]" />
              <span>{saving ? 'Adicionando...' : 'Colocar na Estante'}</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
