import React, { useEffect, useMemo, useState } from 'react';
import axios from 'axios';
import {
  AlertTriangle,
  ArrowLeft,
  CheckCircle2,
  ClipboardPaste,
  Disc3,
  Film,
  Lock,
  Plus,
  RefreshCw,
  Search,
  Table2,
  Trash2,
  X,
} from 'lucide-react';
import { API_BASE_URL, resolveBackendAssetUrl } from '../../utils/apiConfig';
import { SHELF_MEDIA_FORMATS } from './shelfMediaFormats';

function makeRowId() {
  return `shelf_row_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
}

function createEmptyBatchRow(defaultCategory = 'bluray_original') {
  return {
    clientRowId: makeRowId(),
    title: '',
    hint: '',
    releaseYear: '',
    category: defaultCategory,
    editionLabel: '',
    include: true,
  };
}

function normalizeToken(raw) {
  return String(raw || '')
    .trim()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase();
}

function detectCategoryFromToken(raw) {
  const n = normalizeToken(raw);
  if (!n) return null;
  if (n.includes('dvd')) return 'dvd_original';
  if (
    n.includes('alternativo') ||
    n.includes('autorado') ||
    n === 'bd alt' ||
    n === 'bd-alt' ||
    n === 'alt'
  ) {
    return 'bluray_alternativo';
  }
  if (n.includes('blu-ray') || n.includes('bluray') || n === 'bd' || n.includes('original')) {
    return 'bluray_original';
  }
  return null;
}

function isSectionHeaderLine(line) {
  const n = normalizeToken(line);
  if (n.length > 60) return null;
  if (/^blu[-\s]?rays?\s+originais?(\s*\(.*\))?:?$/.test(n)) return 'bluray_original';
  if (/^blu[-\s]?rays?\s+(alternativos?|autorados?).*:?$/.test(n)) return 'bluray_alternativo';
  if (/^dvds?\s+originais?(\s*\(.*\))?:?$/.test(n)) return 'dvd_original';
  return null;
}

function parseTitleParenYear(raw) {
  let clean = String(raw || '').trim();
  let releaseYear = '';
  let hint = '';

  const parenMatch = clean.match(/\(([^()]{1,80})\)\s*$/);
  if (parenMatch) {
    const inside = parenMatch[1].trim();
    clean = clean.slice(0, parenMatch.index).trim();
    const parts = inside.split(',').map((p) => p.trim()).filter(Boolean);
    for (const part of parts) {
      if (/^(19|20)\d{2}$/.test(part)) {
        releaseYear = part;
      } else {
        hint = hint ? `${hint}, ${part}` : part;
      }
    }
  }
  return { title: clean, releaseYear, hint };
}

function parseBulkShelfText(rawText, fallbackCategory = 'bluray_original') {
  const lines = String(rawText || '')
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter(Boolean);

  const parsed = [];
  let currentBlockCategory = fallbackCategory;

  for (const line of lines) {
    const headerCat = isSectionHeaderLine(line);
    if (headerCat) {
      currentBlockCategory = headerCat;
      continue;
    }

    const cleanLine = line.replace(/^[-•*]\s*/, '').trim();
    if (!cleanLine) continue;

    // Formato pipe/tab/ponto-e-vírgula: Nome | Tipo | Ano/Dica | Edição
    const parts = cleanLine.split(/\s*[|;\t]\s*/).map((p) => p.trim()).filter(Boolean);
    let titlePart = parts[0] || cleanLine;
    let rowCat = currentBlockCategory;
    let releaseYear = '';
    let hint = '';
    let editionLabel = '';

    if (parts.length > 1) {
      for (let i = 1; i < parts.length; i += 1) {
        const seg = parts[i];
        const maybeCat = detectCategoryFromToken(seg);
        if (maybeCat) {
          rowCat = maybeCat;
        } else if (/^(19|20)\d{2}$/.test(seg) && !releaseYear) {
          releaseYear = seg;
        } else if (/^(edicao|edição|steelbook|box|disco|collector|2 discos)/i.test(seg) && !editionLabel) {
          editionLabel = seg;
        } else if (!hint) {
          hint = seg;
        } else if (!editionLabel) {
          editionLabel = seg;
        }
      }
    } else {
      // Também aceita "Título - DVD" ou "Título - Blu-ray Alternativo"
      const dashSplit = cleanLine.match(/^(.+?)\s+[-–]\s+([^-–]+)$/);
      if (dashSplit) {
        const tailCat = detectCategoryFromToken(dashSplit[2]);
        if (tailCat) {
          titlePart = dashSplit[1].trim();
          rowCat = tailCat;
        }
      }
    }

    const extracted = parseTitleParenYear(titlePart);
    if (!extracted.title) continue;

    parsed.push({
      clientRowId: makeRowId(),
      title: extracted.title,
      hint: hint || extracted.hint,
      releaseYear: releaseYear || extracted.releaseYear,
      category: rowCat,
      editionLabel,
      include: true,
    });
  }

  return parsed.slice(0, 60);
}

export default function PhysicalShelfBatchModal({ isOpen, onClose, onSaved }) {
  const [step, setStep] = useState('entry'); // 'entry' | 'review'
  const [entryMode, setEntryMode] = useState('table'); // 'table' | 'paste'
  const [defaultFormat, setDefaultFormat] = useState('bluray_original');
  const [rows, setRows] = useState(() => [
    createEmptyBatchRow('bluray_original'),
    createEmptyBatchRow('bluray_original'),
    createEmptyBatchRow('bluray_original'),
  ]);
  const [pasteText, setPasteText] = useState('');

  const [resolving, setResolving] = useState(false);
  const [resolveMap, setResolveMap] = useState({});
  const [selectedTmdbMap, setSelectedTmdbMap] = useState({});
  const [cardSearchQueryMap, setCardSearchQueryMap] = useState({});
  const [cardSearchingId, setCardSearchingId] = useState(null);

  const [saving, setSaving] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  useEffect(() => {
    if (!isOpen) return;
    setStep('entry');
    setEntryMode('table');
    setDefaultFormat('bluray_original');
    setRows([
      createEmptyBatchRow('bluray_original'),
      createEmptyBatchRow('bluray_original'),
      createEmptyBatchRow('bluray_original'),
    ]);
    setPasteText('');
    setResolveMap({});
    setSelectedTmdbMap({});
    setCardSearchQueryMap({});
    setErrorMsg('');
    setResolving(false);
    setSaving(false);
  }, [isOpen]);

  const activeRows = useMemo(
    () => rows.filter((r) => String(r.title || '').trim().length > 0),
    [rows]
  );

  const includedReviewRows = useMemo(
    () => activeRows.filter((r) => r.include !== false),
    [activeRows]
  );

  if (!isOpen) return null;

  const updateRowField = (clientRowId, field, value) => {
    setRows((prev) =>
      prev.map((r) => (r.clientRowId === clientRowId ? { ...r, [field]: value } : r))
    );
  };

  const addEmptyRows = (count = 1) => {
    setRows((prev) => [
      ...prev,
      ...Array.from({ length: count }, () => createEmptyBatchRow(defaultFormat)),
    ]);
  };

  const removeRow = (clientRowId) => {
    setRows((prev) => {
      const next = prev.filter((r) => r.clientRowId !== clientRowId);
      return next.length > 0 ? next : [createEmptyBatchRow(defaultFormat)];
    });
  };

  const handleConvertPasteToTable = (goResolveImmediately = false) => {
    setErrorMsg('');
    const parsed = parseBulkShelfText(pasteText, defaultFormat);
    if (parsed.length === 0) {
      setErrorMsg(
        'Não consegui identificar nenhum filme no texto. Use 1 filme por linha (ex.: "Duna (2021) | Blu-ray Original").'
      );
      return;
    }
    setRows(parsed);
    setEntryMode('table');
    if (goResolveImmediately) {
      runTmdbResolve(parsed);
    }
  };

  const runTmdbResolve = async (targetRows = null) => {
    const listToResolve = (targetRows || rows).filter(
      (r) => String(r.title || '').trim().length > 0
    );
    if (listToResolve.length === 0) {
      setErrorMsg('Preencha pelo menos 1 filme na planilha antes de buscar no TMDB.');
      return;
    }

    const includeLab =
      typeof window !== 'undefined' && window.localStorage.getItem('future_capsule_show_lab') === '1';

    setErrorMsg('');
    setResolving(true);
    try {
      const payloadItems = listToResolve.map((r) => ({
        clientRowId: r.clientRowId,
        title: String(r.title).trim(),
        originalTitle: null,
        hint: String(r.hint || '').trim() || null,
        releaseYear:
          r.releaseYear && /^\d{4}$/.test(String(r.releaseYear).trim())
            ? Number(r.releaseYear)
            : null,
      }));

      const res = await axios.post(`${API_BASE_URL}/physical-shelf/batch-resolve-tmdb`, {
        items: payloadItems,
        includeLab,
      });

      if (!res.data?.success) {
        throw new Error(res.data?.error || 'Falha ao consultar TMDB.');
      }

      const nextResolveMap = {};
      const nextSelected = {};
      for (const item of res.data.results || []) {
        nextResolveMap[item.clientRowId] = item;
        nextSelected[item.clientRowId] = item.selectedCandidate?.tmdbId
          ? String(item.selectedCandidate.tmdbId)
          : 'none';
      }
      setResolveMap(nextResolveMap);
      setSelectedTmdbMap(nextSelected);
      setStep('review');
    } catch (err) {
      setErrorMsg(
        err.response?.data?.error || err.message || 'Erro ao buscar informações no TMDB.'
      );
    } finally {
      setResolving(false);
    }
  };

  const handleManualCardSearch = async (row) => {
    const q = String(cardSearchQueryMap[row.clientRowId] ?? row.title ?? '').trim();
    if (!q) return;
    const includeLab =
      typeof window !== 'undefined' && window.localStorage.getItem('future_capsule_show_lab') === '1';
    setCardSearchingId(row.clientRowId);
    try {
      const res = await axios.get(`${API_BASE_URL}/physical-shelf/search-tmdb`, {
        params: { query: q, includeLab: includeLab ? '1' : '0' },
        timeout: 15000,
      });
      if (res.data?.success) {
        const list = (res.data.results || []).map((c) => ({
          ...c,
          directors: [],
          cast: [],
        }));
        setResolveMap((prev) => ({
          ...prev,
          [row.clientRowId]: {
            clientRowId: row.clientRowId,
            matchStatus: list.length > 0 ? 'ambiguous' : 'not_found',
            selectedCandidate: list[0] || null,
            candidates: list,
          },
        }));
        if (list[0]?.tmdbId) {
          setSelectedTmdbMap((prev) => ({
            ...prev,
            [row.clientRowId]: String(list[0].tmdbId),
          }));
        }
      }
    } catch (err) {
      setErrorMsg(err.response?.data?.error || err.message || 'Erro ao refinar busca.');
    } finally {
      setCardSearchingId(null);
    }
  };

  const handleSaveBatch = async () => {
    if (includedReviewRows.length === 0) {
      setErrorMsg('Marque pelo menos 1 filme para adicionar na estante.');
      return;
    }

    const includeLab =
      typeof window !== 'undefined' && window.localStorage.getItem('future_capsule_show_lab') === '1';

    setErrorMsg('');
    setSaving(true);
    try {
      const payloadItems = includedReviewRows.map((row) => {
        const resInfo = resolveMap[row.clientRowId];
        const chosenId = selectedTmdbMap[row.clientRowId];
        const chosenCandidate =
          chosenId && chosenId !== 'none'
            ? (resInfo?.candidates || []).find((c) => String(c.tmdbId) === String(chosenId)) || null
            : null;

        return {
          tmdbId: chosenCandidate?.tmdbId || null,
          title: chosenCandidate?.title || String(row.title).trim(),
          originalTitle: chosenCandidate?.originalTitle || null,
          releaseYear:
            chosenCandidate?.releaseYear ??
            (row.releaseYear && /^\d{4}$/.test(String(row.releaseYear).trim())
              ? Number(row.releaseYear)
              : null),
          posterUrl: chosenCandidate?.posterUrl || null,
          category: row.category || defaultFormat,
          editionLabel: String(row.editionLabel || '').trim() || null,
        };
      });

      const res = await axios.post(`${API_BASE_URL}/physical-shelf/batch`, {
        items: payloadItems,
        includeLab,
      });

      if (!res.data?.success) {
        throw new Error(res.data?.error || 'Erro ao salvar lote na Estante Física.');
      }

      onSaved?.({
        mode: 'batch',
        ...res.data.data,
      });
      onClose?.();
    } catch (err) {
      setErrorMsg(err.response?.data?.error || err.message || 'Erro ao salvar filmes em lote.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="fixed inset-0 z-[75] bg-black/85 backdrop-blur-md flex items-center justify-center p-2 sm:p-4">
      <div className="w-full max-w-6xl max-h-[93vh] overflow-hidden rounded-3xl border border-amber-500/40 bg-gradient-to-b from-[#1a1109] via-zinc-950 to-zinc-950 shadow-[0_28px_80px_rgba(0,0,0,0.92)] flex flex-col">
        {/* Cabeçalho */}
        <div className="px-5 py-4 border-b border-white/10 bg-black/50 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-10 h-10 rounded-2xl bg-amber-500/15 border border-amber-400/40 flex items-center justify-center text-amber-300 shrink-0">
              <Disc3 className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-2 flex-wrap">
                <h3 className="text-base sm:text-lg font-black text-white tracking-tight">
                  {step === 'entry'
                    ? 'Adicionar Vários na Estante (Planilha Rápida)'
                    : `Guichê de Conferência TMDB (${activeRows.length} filme${activeRows.length === 1 ? '' : 's'})`}
                </h3>
                <span className="px-2 py-0.5 rounded-full bg-purple-500/15 border border-purple-400/40 text-[9.5px] font-black uppercase tracking-wider text-purple-200 inline-flex items-center gap-1">
                  <Lock className="w-3 h-3" />
                  <span>Trava Auto do Cofre • Sem Spoilers</span>
                </span>
              </div>
              <p className="text-[11px] text-zinc-400 truncate">
                {step === 'entry'
                  ? 'Informe o nome do filme e o tipo (Blu-ray Original, Alternativo ou DVD) por linha — depois conferimos no TMDB!'
                  : 'Confira o filme encontrado no TMDB antes de colocar na estante. Itens do Cofre já entram trancados.'}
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

        {/* Erro */}
        {errorMsg && (
          <div className="mx-5 mt-3 rounded-xl border border-rose-500/50 bg-rose-500/15 px-3.5 py-2.5 text-xs font-bold text-rose-200 flex items-center gap-2">
            <AlertTriangle className="w-4 h-4 shrink-0 text-rose-300" />
            <span>{errorMsg}</span>
          </div>
        )}

        {/* ETAPA 1: ENTRADA POR LINHA */}
        {step === 'entry' && (
          <>
            <div className="px-5 pt-3.5 pb-2 flex flex-wrap items-center justify-between gap-2.5 border-b border-white/5">
              <div className="flex items-center gap-1.5 bg-zinc-900/90 p-1 rounded-xl border border-white/10">
                <button
                  type="button"
                  onClick={() => setEntryMode('table')}
                  className={`px-3 py-1.5 rounded-lg text-xs font-black inline-flex items-center gap-1.5 cursor-pointer transition ${
                    entryMode === 'table'
                      ? 'bg-amber-400 text-slate-950 shadow'
                      : 'text-zinc-400 hover:text-white'
                  }`}
                >
                  <Table2 className="w-3.5 h-3.5" />
                  <span>Planilha na Tela ({rows.length})</span>
                </button>
                <button
                  type="button"
                  onClick={() => setEntryMode('paste')}
                  className={`px-3 py-1.5 rounded-lg text-xs font-black inline-flex items-center gap-1.5 cursor-pointer transition ${
                    entryMode === 'paste'
                      ? 'bg-cyan-500 text-slate-950 shadow'
                      : 'text-zinc-400 hover:text-white'
                  }`}
                >
                  <ClipboardPaste className="w-3.5 h-3.5" />
                  <span>Colar Vários em Texto</span>
                </button>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <label className="text-[10.5px] text-zinc-400 font-bold inline-flex items-center gap-1.5">
                  <span>Formato padrão:</span>
                  <select
                    value={defaultFormat}
                    onChange={(e) => setDefaultFormat(e.target.value)}
                    className="bg-zinc-950 border border-zinc-800 rounded-lg px-2 py-1 text-xs font-bold text-zinc-200 outline-none"
                  >
                    {SHELF_MEDIA_FORMATS.map((f) => (
                      <option key={f.id} value={f.id}>
                        {f.label}
                      </option>
                    ))}
                  </select>
                </label>

                {entryMode === 'table' && (
                  <>
                    <button
                      type="button"
                      onClick={() => addEmptyRows(1)}
                      className="px-3 py-1.5 rounded-xl border border-white/15 bg-zinc-900 hover:bg-zinc-800 text-xs font-bold text-zinc-200 inline-flex items-center gap-1 cursor-pointer"
                    >
                      <Plus className="w-3.5 h-3.5" />
                      <span>Linha</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => addEmptyRows(5)}
                      className="px-3 py-1.5 rounded-xl border border-amber-400/40 bg-amber-500/15 hover:bg-amber-500/25 text-xs font-bold text-amber-200 inline-flex items-center gap-1 cursor-pointer"
                    >
                      <Plus className="w-3.5 h-3.5" />
                      <span>5 Linhas</span>
                    </button>
                  </>
                )}
              </div>
            </div>

            <div className="flex-1 overflow-y-auto p-4 sm:p-5">
              {entryMode === 'table' ? (
                <div className="flex flex-col gap-2.5">
                  {rows.map((row, idx) => (
                    <div
                      key={row.clientRowId}
                      className="rounded-2xl border border-white/10 bg-zinc-900/55 p-3 flex flex-wrap items-center gap-2"
                    >
                      <span className="w-6 text-[10px] font-mono font-black text-zinc-500 text-center shrink-0">
                        #{idx + 1}
                      </span>

                      <input
                        type="text"
                        value={row.title}
                        onChange={(e) => updateRowField(row.clientRowId, 'title', e.target.value)}
                        placeholder="Nome do filme..."
                        className="flex-1 min-w-[180px] bg-zinc-950 border border-zinc-800 focus:border-amber-400 rounded-xl px-3 py-2 text-xs font-bold text-white outline-none placeholder:text-zinc-600"
                      />

                      <select
                        value={row.category}
                        onChange={(e) => updateRowField(row.clientRowId, 'category', e.target.value)}
                        aria-label="Tipo de mídia"
                        className="bg-zinc-950 border border-zinc-800 focus:border-amber-400 rounded-xl px-2.5 py-2 text-xs font-bold text-amber-200 outline-none shrink-0"
                      >
                        {SHELF_MEDIA_FORMATS.map((f) => (
                          <option key={f.id} value={f.id}>
                            {f.label}
                          </option>
                        ))}
                      </select>

                      <input
                        type="text"
                        maxLength={4}
                        value={row.releaseYear}
                        onChange={(e) =>
                          updateRowField(row.clientRowId, 'releaseYear', e.target.value)
                        }
                        placeholder="Ano"
                        className="w-16 bg-zinc-950 border border-zinc-800 focus:border-amber-400 rounded-xl px-2 py-2 text-xs font-mono text-center text-zinc-200 outline-none placeholder:text-zinc-600"
                      />

                      <input
                        type="text"
                        value={row.hint}
                        onChange={(e) => updateRowField(row.clientRowId, 'hint', e.target.value)}
                        placeholder="Dica ator/diretor (opc.)"
                        className="w-40 bg-zinc-950 border border-zinc-800 focus:border-amber-400 rounded-xl px-2.5 py-2 text-xs text-zinc-300 outline-none placeholder:text-zinc-600"
                      />

                      <input
                        type="text"
                        value={row.editionLabel}
                        onChange={(e) =>
                          updateRowField(row.clientRowId, 'editionLabel', e.target.value)
                        }
                        placeholder="Edição (opc.)"
                        className="w-32 bg-zinc-950 border border-zinc-800 focus:border-amber-400 rounded-xl px-2.5 py-2 text-xs text-zinc-300 outline-none placeholder:text-zinc-600"
                      />

                      <button
                        type="button"
                        onClick={() => removeRow(row.clientRowId)}
                        title="Remover linha"
                        className="p-2 rounded-xl text-zinc-500 hover:text-rose-300 hover:bg-rose-500/10 transition cursor-pointer shrink-0"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="flex flex-col gap-3">
                  <div className="rounded-2xl border border-cyan-500/30 bg-cyan-500/10 p-3.5 text-xs text-cyan-100 leading-relaxed">
                    <strong>Como colar:</strong> coloque 1 filme por linha no formato{' '}
                    <code className="px-1.5 py-0.5 rounded bg-black/40 text-cyan-200">
                      Nome do Filme | Blu-ray Original
                    </code>{' '}
                    (ou separe por seções como{' '}
                    <code className="px-1.5 py-0.5 rounded bg-black/40 text-cyan-200">
                      Blu-rays Alternativos
                    </code>{' '}
                    e{' '}
                    <code className="px-1.5 py-0.5 rounded bg-black/40 text-cyan-200">
                      DVDs Originais
                    </code>
                    ). Se não informar o tipo na linha, usa o formato padrão acima.
                  </div>

                  <textarea
                    rows={10}
                    value={pasteText}
                    onChange={(e) => setPasteText(e.target.value)}
                    placeholder={`Exemplo:\nInterestelar (2014) | Blu-ray Original\nO Farol (2019) | Blu-ray Alternativo | Edição Especial\nClube da Luta | DVD Original`}
                    className="w-full rounded-2xl bg-zinc-950 border border-zinc-800 focus:border-cyan-400 p-3.5 text-xs font-mono text-zinc-100 outline-none placeholder:text-zinc-600"
                  />

                  <div className="flex flex-wrap justify-end gap-2">
                    <button
                      type="button"
                      onClick={() => handleConvertPasteToTable(false)}
                      className="px-4 py-2 rounded-xl border border-white/15 bg-zinc-900 hover:bg-zinc-800 text-xs font-bold text-zinc-200 cursor-pointer"
                    >
                      Converter para Planilha
                    </button>
                    <button
                      type="button"
                      onClick={() => handleConvertPasteToTable(true)}
                      className="px-4 py-2 rounded-xl bg-cyan-500 hover:bg-cyan-400 text-slate-950 text-xs font-black uppercase tracking-wider cursor-pointer"
                    >
                      Converter &amp; Buscar no TMDB
                    </button>
                  </div>
                </div>
              )}
            </div>

            {entryMode === 'table' && (
              <div className="px-5 py-3.5 border-t border-white/10 bg-black/45 flex flex-wrap items-center justify-between gap-3">
                <span className="text-xs text-zinc-400">
                  <strong className="text-white">{activeRows.length}</strong> filme
                  {activeRows.length === 1 ? '' : 's'} pronto
                  {activeRows.length === 1 ? '' : 's'} para conferir no TMDB
                </span>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={onClose}
                    className="px-4 py-2 rounded-xl border border-white/10 bg-zinc-900 hover:bg-zinc-800 text-xs font-bold text-zinc-300 cursor-pointer"
                  >
                    Cancelar
                  </button>
                  <button
                    type="button"
                    disabled={resolving || activeRows.length === 0}
                    onClick={() => runTmdbResolve()}
                    className="px-5 py-2.5 rounded-xl bg-gradient-to-r from-amber-500 via-orange-500 to-amber-400 hover:brightness-110 disabled:opacity-45 text-slate-950 text-xs font-black uppercase tracking-wider inline-flex items-center gap-1.5 cursor-pointer shadow-lg shadow-amber-500/20"
                  >
                    <Search className="w-4 h-4" />
                    <span>{resolving ? 'Consultando TMDB...' : 'Buscar Tudo no TMDB'}</span>
                  </button>
                </div>
              </div>
            )}
          </>
        )}

        {/* ETAPA 2: GUICHÊ DE CONFERÊNCIA TMDB */}
        {step === 'review' && (
          <>
            <div className="flex-1 overflow-y-auto p-4 sm:p-5 flex flex-col gap-3">
              {activeRows.map((row) => {
                const resInfo = resolveMap[row.clientRowId] || {
                  matchStatus: 'not_found',
                  candidates: [],
                };
                const selectedId = selectedTmdbMap[row.clientRowId] || 'none';
                const chosenCandidate =
                  selectedId !== 'none'
                    ? resInfo.candidates.find((c) => String(c.tmdbId) === String(selectedId)) || null
                    : null;
                const pUrl = resolveBackendAssetUrl(chosenCandidate?.posterUrl);
                const fmtMeta =
                  SHELF_MEDIA_FORMATS.find((f) => f.id === row.category) || SHELF_MEDIA_FORMATS[0];
                const sameFormatExists = (chosenCandidate?.existingShelfFormats || []).includes(
                  row.category
                );

                const statusBadge =
                  selectedId === 'none'
                    ? {
                        cls: 'border-zinc-500/50 bg-zinc-800/70 text-zinc-200',
                        text: 'Sem vínculo TMDB (cadastro manual)',
                      }
                    : resInfo.matchStatus === 'matched'
                      ? {
                          cls: 'border-emerald-400/50 bg-emerald-500/15 text-emerald-200',
                          text: chosenCandidate?.matchedByHint
                            ? '🎯 Confirmado pela Dica'
                            : '✅ Match Encontrado',
                        }
                      : {
                          cls: 'border-amber-400/60 bg-amber-500/15 text-amber-200',
                          text: '⚠️ Conferir Candidato',
                        };

                return (
                  <div
                    key={row.clientRowId}
                    className={`rounded-2xl border p-3.5 flex flex-col lg:flex-row gap-3.5 transition ${
                      row.include === false
                        ? 'border-zinc-800/60 bg-zinc-950/40 opacity-50'
                        : 'border-white/15 bg-zinc-900/65'
                    }`}
                  >
                    <div className="flex items-start gap-3 shrink-0">
                      <input
                        type="checkbox"
                        checked={row.include !== false}
                        onChange={(e) =>
                          updateRowField(row.clientRowId, 'include', e.target.checked)
                        }
                        title="Incluir neste lote"
                        className="mt-1 accent-amber-400 w-4 h-4 cursor-pointer shrink-0"
                      />
                      {pUrl ? (
                        <img
                          src={pUrl}
                          alt={row.title}
                          className="w-16 h-24 rounded-xl object-cover border border-white/15 shrink-0"
                        />
                      ) : (
                        <div className="w-16 h-24 rounded-xl bg-zinc-950 border border-zinc-800 flex items-center justify-center text-zinc-600 shrink-0">
                          <Film className="w-6 h-6" />
                        </div>
                      )}
                    </div>

                    <div className="min-w-0 flex-1 flex flex-col gap-2">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="flex items-center gap-2 flex-wrap">
                          <h4 className="text-sm font-black text-white">
                            {chosenCandidate?.title || row.title}
                          </h4>
                          <span className={`px-2 py-0.5 rounded-full border text-[10px] font-black ${statusBadge.cls}`}>
                            {statusBadge.text}
                          </span>
                          <select
                            value={row.category}
                            onChange={(e) =>
                              updateRowField(row.clientRowId, 'category', e.target.value)
                            }
                            className={`rounded-full border px-2.5 py-0.5 text-[10px] font-black outline-none cursor-pointer ${fmtMeta.pillCls}`}
                          >
                            {SHELF_MEDIA_FORMATS.map((f) => (
                              <option key={f.id} value={f.id} className="bg-zinc-950 text-white">
                                {f.label}
                              </option>
                            ))}
                          </select>
                          {chosenCandidate?.capsuleLocked && (
                            <span className="px-2 py-0.5 rounded-full border border-purple-400/60 bg-purple-500/20 text-[10px] font-black text-purple-200 inline-flex items-center gap-1">
                              <Lock className="w-3 h-3" />
                              <span>No Cofre (Entra Trancado Auto)</span>
                            </span>
                          )}
                          {chosenCandidate?.alreadyInCatalog && (
                            <span className="px-2 py-0.5 rounded-full border border-emerald-400/50 bg-emerald-500/15 text-[10px] font-black text-emerald-200 inline-flex items-center gap-1">
                              <CheckCircle2 className="w-3 h-3" />
                              <span>Já no catálogo</span>
                            </span>
                          )}
                          {sameFormatExists && (
                            <span className="px-2 py-0.5 rounded-full border border-rose-400/55 bg-rose-500/15 text-[10px] font-black text-rose-200">
                              Já existe em {fmtMeta.shortLabel}
                            </span>
                          )}
                        </div>
                      </div>

                      <div className="text-[11px] font-mono text-zinc-400 flex flex-wrap items-center gap-x-3 gap-y-0.5">
                        <span>Ano: {chosenCandidate?.releaseYear || row.releaseYear || '—'}</span>
                        {row.editionLabel && (
                          <span className="text-amber-300">Edição: {row.editionLabel}</span>
                        )}
                        {!chosenCandidate?.capsuleLocked && chosenCandidate?.directors?.length > 0 && (
                          <span>Dir.: {chosenCandidate.directors.join(', ')}</span>
                        )}
                        {!chosenCandidate?.capsuleLocked && chosenCandidate?.cast?.length > 0 && (
                          <span className="truncate">
                            Elenco: {chosenCandidate.cast.join(', ')}
                          </span>
                        )}
                      </div>

                      <div className="grid grid-cols-1 md:grid-cols-12 gap-2 items-center">
                        <div className="md:col-span-7">
                          <select
                            value={selectedId}
                            onChange={(e) =>
                              setSelectedTmdbMap((prev) => ({
                                ...prev,
                                [row.clientRowId]: e.target.value,
                              }))
                            }
                            className="w-full bg-zinc-950 border border-zinc-800 rounded-xl px-2.5 py-1.5 text-xs text-zinc-100 outline-none"
                          >
                            {resInfo.candidates.map((c) => (
                              <option key={c.tmdbId} value={String(c.tmdbId)}>
                                {c.title}
                                {c.originalTitle && c.originalTitle !== c.title
                                  ? ` (${c.originalTitle})`
                                  : ''}{' '}
                                — {c.releaseYear || 'Sem ano'}
                                {c.capsuleLocked ? ' 🔒 No Cofre' : ''}
                                {!c.capsuleLocked && c.directors?.[0] ? ` • Dir: ${c.directors[0]}` : ''}
                              </option>
                            ))}
                            <option value="none">Sem vínculo TMDB (usar título digitado)</option>
                          </select>
                        </div>

                        <div className="md:col-span-5 flex items-center gap-1.5">
                          <input
                            type="text"
                            value={cardSearchQueryMap[row.clientRowId] ?? ''}
                            onChange={(e) =>
                              setCardSearchQueryMap((prev) => ({
                                ...prev,
                                [row.clientRowId]: e.target.value,
                              }))
                            }
                            onKeyDown={(e) => {
                              if (e.key === 'Enter') {
                                e.preventDefault();
                                handleManualCardSearch(row);
                              }
                            }}
                            placeholder="Refinar busca TMDB..."
                            className="flex-1 bg-zinc-950 border border-zinc-800 rounded-xl px-2.5 py-1.5 text-xs text-zinc-200 outline-none placeholder:text-zinc-600"
                          />
                          <button
                            type="button"
                            disabled={cardSearchingId === row.clientRowId}
                            onClick={() => handleManualCardSearch(row)}
                            className="px-2.5 py-1.5 rounded-xl bg-zinc-800 hover:bg-zinc-700 text-xs font-bold text-zinc-200 inline-flex items-center gap-1 cursor-pointer shrink-0"
                          >
                            <RefreshCw
                              className={`w-3 h-3 ${cardSearchingId === row.clientRowId ? 'animate-spin' : ''}`}
                            />
                            <span>Buscar</span>
                          </button>
                        </div>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>

            <div className="px-5 py-3.5 border-t border-white/10 bg-black/45 flex flex-wrap items-center justify-between gap-3">
              <button
                type="button"
                onClick={() => setStep('entry')}
                className="px-4 py-2 rounded-xl border border-white/15 bg-zinc-900 hover:bg-zinc-800 text-xs font-bold text-zinc-200 inline-flex items-center gap-1.5 cursor-pointer"
              >
                <ArrowLeft className="w-3.5 h-3.5" />
                <span>Voltar à Planilha</span>
              </button>

              <button
                type="button"
                disabled={saving || includedReviewRows.length === 0}
                onClick={handleSaveBatch}
                className="px-5 py-2.5 rounded-xl bg-gradient-to-r from-amber-500 via-orange-500 to-amber-400 hover:brightness-110 disabled:opacity-45 text-slate-950 text-xs font-black uppercase tracking-wider inline-flex items-center gap-1.5 cursor-pointer shadow-lg shadow-amber-500/20"
              >
                <Plus className="w-4 h-4 stroke-[2.5]" />
                <span>
                  {saving
                    ? 'Adicionando na Estante...'
                    : `Adicionar ${includedReviewRows.length} na Estante`}
                </span>
              </button>
            </div>
          </>
        )}
      </div>
    </div>
  );
}
