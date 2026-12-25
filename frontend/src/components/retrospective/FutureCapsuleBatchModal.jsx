import React, { useEffect, useMemo, useState } from 'react';
import axios from 'axios';
import {
  AlertTriangle,
  ArrowLeft,
  Calendar,
  CheckCircle2,
  ClipboardPaste,
  Film,
  Plus,
  RefreshCw,
  Search,
  Sparkles,
  Table2,
  Tag,
  Ticket,
  Trash2,
  X,
} from 'lucide-react';
import { API_BASE_URL, resolveBackendAssetUrl } from '../../utils/apiConfig';
import {
  PERSONAL_CAPSULE_TAGS_META,
  formatCapsuleReleaseDatePt,
} from '../../utils/retrospectiveHelpers';

function makeRowId() {
  return `row_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
}

function createEmptyBatchRow() {
  return {
    clientRowId: makeRowId(),
    title: '',
    hint: '',
    releaseYear: '',
    predictedUserRating: '8.000',
    predictedCinema: false,
    predictedCriticAvg: '71',
    predictedTags: [],
    predictedAlbumCount: '2',
    predictedTrophiesCount: '18',
    predictedTotalMilestones: '20',
    totalManualOverride: false,
    noteToFuture: '',
    include: true,
  };
}

function normalizeTagToken(raw) {
  return String(raw || '')
    .trim()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase();
}

const CANONICAL_TAG_BY_NORM = new Map(
  PERSONAL_CAPSULE_TAGS_META.map((t) => [normalizeTagToken(t.name), t.name])
);

function parseTitleParenMeta(rawHeader) {
  let clean = String(rawHeader || '')
    .replace(/^filme\s*:\s*/i, '')
    .trim();
  let originalTitle = '';
  let releaseYear = '';

  const parenMatch = clean.match(/\(([^()]{1,120})\)\s*$/);
  if (parenMatch) {
    const inside = parenMatch[1].trim();
    clean = clean.slice(0, parenMatch.index).trim();
    const parts = inside.split(',').map((p) => p.trim()).filter(Boolean);
    for (const part of parts) {
      if (/^(19|20)\d{2}$/.test(part)) {
        releaseYear = part;
      } else if (!/sem data|indefinid|tbd/i.test(part)) {
        originalTitle = originalTitle ? `${originalTitle}, ${part}` : part;
      }
    }
  }

  return {
    title: clean,
    originalTitle,
    releaseYear,
  };
}

function extractLeadingHeaderFromTail(tailText) {
  const cleaned = String(tailText || '').trim();
  if (!cleaned) return { noteTail: '', headerLine: '' };

  // Se houver "Filme:" explícito, corta nele primeiro
  const filmeIdx = cleaned.search(/(?:^|\n|\s{2,}|[.!?]\s+)Filme\s*:/i);
  if (filmeIdx !== -1) {
    const prefix = cleaned.slice(0, filmeIdx).trim();
    const headerPart = cleaned.slice(filmeIdx).replace(/^[.!?\s]+/, '').trim();
    return { noteTail: prefix, headerLine: headerPart };
  }

  // Se houver quebra de linha com título com ano/parênteses no final do bloco
  const lines = cleaned.split(/\n+/).map((l) => l.trim()).filter(Boolean);
  if (lines.length > 1) {
    const lastLine = lines[lines.length - 1];
    if (lastLine.length <= 130 && /\([^)]*(?:(?:19|20)\d{2}|sem data)[^)]*\)\s*$/i.test(lastLine)) {
      return {
        noteTail: lines.slice(0, -1).join('\n'),
        headerLine: lastLine,
      };
    }
  }

  // Caso colado na mesma frase após . ! ?
  const inlineMatch = cleaned.match(
    /(?:[.!?]|…|\.{3})\s+([A-ZÀ-Ý0-9][^.!?\n]{1,95}\([^)]*(?:(?:19|20)\d{2}|sem data)[^)]*\))\s*$/i
  );
  if (inlineMatch && inlineMatch.index != null) {
    return {
      noteTail: cleaned.slice(0, inlineMatch.index + 1).trim(),
      headerLine: inlineMatch[1].trim(),
    };
  }

  return { noteTail: '', headerLine: cleaned };
}

/**
 * Interpreta tanto texto no formato de fichas (ex.: Filme: ... Nota Esperada: ... Descrição: ...)
 * quanto linhas copiadas de tabela (separadas por TAB ou ponto e vírgula).
 */
function parseBulkCapsuleText(rawText) {
  const raw = String(rawText || '').replace(/\r\n/g, '\n').trim();
  if (!raw) return [];

  // Formato tabular (TAB ou ';') se não contiver marcadores "Nota Esperada:"
  if (!/nota\s+esperada\s*:/i.test(raw)) {
    const lines = raw.split('\n').map((l) => l.trim()).filter(Boolean);
    const parsedRows = [];
    for (const line of lines) {
      const sep = line.includes('\t') ? '\t' : line.includes(';') ? ';' : null;
      if (sep) {
        const cols = line.split(sep).map((c) => c.trim());
        if (!cols[0] || /^(filme|t[ií]tulo)$/i.test(cols[0])) continue;
        const headerMeta = parseTitleParenMeta(cols[0]);
        const album = Number.parseInt(cols[5] || '2', 10) || 0;
        const trophies = Number.parseInt(cols[6] || '18', 10) || 0;
        const tags = String(cols[4] || '')
          .split(/[,|]+/)
          .map((t) => CANONICAL_TAG_BY_NORM.get(normalizeTagToken(t)))
          .filter(Boolean);
        parsedRows.push({
          ...createEmptyBatchRow(),
          title: headerMeta.title || cols[0],
          hint: headerMeta.originalTitle || '',
          releaseYear: headerMeta.releaseYear || (cols[2]?.match(/^(19|20)\d{2}$/) ? cols[2] : ''),
          predictedUserRating: cols[1] ? cols[1].replace(',', '.') : '8.000',
          predictedCinema: /sim|cinema|true|1/i.test(cols[2] || ''),
          predictedCriticAvg: cols[3] ? String(parseInt(cols[3], 10) || 71) : '71',
          predictedTags: tags,
          predictedAlbumCount: String(album),
          predictedTrophiesCount: String(trophies),
          predictedTotalMilestones: String(album + trophies),
          noteToFuture: cols[7] || '',
        });
      } else {
        // Lista simples de títulos (1 filme por linha, ex: "Ilha do Tesouro (2027)" ou "Shiver | Keanu Reeves")
        const pipeParts = line.split('|').map((s) => s.trim());
        const meta = parseTitleParenMeta(pipeParts[0]);
        if (!meta.title) continue;
        parsedRows.push({
          ...createEmptyBatchRow(),
          title: meta.title,
          hint: pipeParts[1] || meta.originalTitle || '',
          releaseYear: meta.releaseYear || (pipeParts[2]?.match(/^(19|20)\d{2}$/) ? pipeParts[2] : ''),
        });
      }
    }
    return parsedRows;
  }

  // Formato completo por blocos (estilo ficha)
  const normalized = raw
    .replace(/\s+(?=Nota Esperada\s*:)/gi, '\n')
    .replace(/\s+(?=Onde assistir\s*:)/gi, '\n')
    .replace(/\s+(?=Tags Pessoais\s*:)/gi, '\n')
    .replace(/\s+(?=Chute da Nota Cr[ií]tica[^:]*:)/gi, '\n')
    .replace(/\s+(?=[ÁA]lbum da Fama[^:]*:)/gi, '\n')
    .replace(/\s+(?=Trof[eé]us[^:]*:)/gi, '\n')
    .replace(/\s+(?=Total\s*:)/gi, '\n')
    .replace(/\s+(?=Descri[çc][ãa]o(?:\s*\/\s*Expectativa)?\s*:)/gi, '\n')
    .replace(/\s+(?=Filme\s*:)/gi, '\n');

  const blocks = normalized
    .split(/\n(?=Nota Esperada\s*:)/i)
    .map((b) => b.trim())
    .filter(Boolean);

  if (blocks.length < 2) return [];

  const rows = [];
  let nextHeaderRaw = blocks[0];

  for (let i = 1; i < blocks.length; i++) {
    const body = blocks[i];
    const headerMeta = parseTitleParenMeta(nextHeaderRaw);

    const notaMatch = body.match(/Nota Esperada\s*:\s*([0-9]+(?:[.,][0-9]+)?)/i);
    const ondeMatch = body.match(/Onde assistir\s*:\s*([^\n]+)/i);
    const tagsMatch = body.match(/Tags Pessoais\s*:\s*([^\n]+)/i);
    const critMatch = body.match(/Chute da Nota Cr[ií]tica[^:]*:\s*(\d{1,3})/i);
    const albumMatch = body.match(/[ÁA]lbum da Fama[^:]*:\s*(\d+)/i);
    const trofMatch = body.match(/Trof[eé]us[^:]*:\s*(\d+)/i);
    const totalMatch = body.match(/Total\s*:\s*(\d+)/i);
    const descMatch = body.match(/Descri[çc][ãa]o(?:\s*\/\s*Expectativa)?\s*:\s*([\s\S]*)$/i);

    let noteText = descMatch ? descMatch[1].trim() : '';
    let upcomingHeader = '';
    if (i < blocks.length - 1 && noteText) {
      const splitTail = extractLeadingHeaderFromTail(noteText);
      noteText = splitTail.noteTail;
      upcomingHeader = splitTail.headerLine;
    }

    const rawTags = tagsMatch ? tagsMatch[1].trim() : '';
    const tags = /nenhuma|none|-/i.test(rawTags)
      ? []
      : rawTags
          .split(/[,;|]+/)
          .map((t) => CANONICAL_TAG_BY_NORM.get(normalizeTagToken(t)))
          .filter(Boolean);

    const albumNum = albumMatch ? Number.parseInt(albumMatch[1], 10) : 2;
    const trofNum = trofMatch ? Number.parseInt(trofMatch[1], 10) : 18;
    const totalNum = totalMatch ? Number.parseInt(totalMatch[1], 10) : albumNum + trofNum;
    const ondeText = ondeMatch ? ondeMatch[1].trim() : '';
    const isCinema = /^cinema\b/i.test(ondeText) && !/fora do cinema/i.test(ondeText);

    rows.push({
      ...createEmptyBatchRow(),
      title: headerMeta.title,
      hint: headerMeta.originalTitle,
      releaseYear: headerMeta.releaseYear,
      predictedUserRating: notaMatch ? notaMatch[1].replace(',', '.') : '8.000',
      predictedCinema: isCinema,
      predictedCriticAvg: critMatch ? critMatch[1] : '71',
      predictedTags: tags,
      predictedAlbumCount: String(albumNum),
      predictedTrophiesCount: String(trofNum),
      predictedTotalMilestones: String(totalNum),
      totalManualOverride: totalNum !== albumNum + trofNum,
      noteToFuture: noteText,
    });

    nextHeaderRaw = upcomingHeader;
  }

  return rows.filter((r) => Boolean(r.title));
}

export default function FutureCapsuleBatchModal({
  isOpen,
  onClose,
  onSaved,
  allowLab = false,
}) {
  const [step, setStep] = useState('entry'); // 'entry' | 'review'
  const [entryMode, setEntryMode] = useState('table'); // 'table' | 'paste'
  const [rows, setRows] = useState(() =>
    Array.from({ length: 4 }, () => createEmptyBatchRow())
  );
  const [openTagsRowId, setOpenTagsRowId] = useState(null);
  const [pasteText, setPasteText] = useState('');
  const [resolving, setResolving] = useState(false);
  const [saving, setSaving] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [batchLabMode, setBatchLabMode] = useState(false);

  // Estado da etapa 'review': mapa clientRowId -> resultado TMDB + seleção do usuário
  const [resolveMap, setResolveMap] = useState({});
  const [selectedTmdbMap, setSelectedTmdbMap] = useState({}); // clientRowId -> tmdbId | 'none'
  const [cardSearchQueryMap, setCardSearchQueryMap] = useState({});
  const [cardSearchingId, setCardSearchingId] = useState(null);

  useEffect(() => {
    if (!isOpen) return;
    setStep('entry');
    setEntryMode('table');
    setRows(Array.from({ length: 4 }, () => createEmptyBatchRow()));
    setOpenTagsRowId(null);
    setPasteText('');
    setResolving(false);
    setSaving(false);
    setErrorMsg('');
    setBatchLabMode(false);
    setResolveMap({});
    setSelectedTmdbMap({});
    setCardSearchQueryMap({});
    setCardSearchingId(null);
  }, [isOpen]);

  const activeRows = useMemo(
    () => rows.filter((r) => String(r.title || '').trim().length > 0),
    [rows]
  );

  const selectedToSealCount = useMemo(
    () => activeRows.filter((r) => r.include !== false).length,
    [activeRows]
  );

  if (!isOpen) return null;

  const updateRowField = (clientRowId, field, value) => {
    setRows((prev) =>
      prev.map((r) => {
        if (r.clientRowId !== clientRowId) return r;
        const next = { ...r, [field]: value };
        if (
          (field === 'predictedAlbumCount' || field === 'predictedTrophiesCount') &&
          !next.totalManualOverride
        ) {
          const alb = Math.max(0, Number.parseInt(next.predictedAlbumCount || '0', 10) || 0);
          const tro = Math.max(0, Number.parseInt(next.predictedTrophiesCount || '0', 10) || 0);
          next.predictedTotalMilestones = String(alb + tro);
        }
        return next;
      })
    );
  };

  const toggleRowTag = (clientRowId, tagName) => {
    setRows((prev) =>
      prev.map((r) => {
        if (r.clientRowId !== clientRowId) return r;
        const exists = r.predictedTags.includes(tagName);
        return {
          ...r,
          predictedTags: exists
            ? r.predictedTags.filter((t) => t !== tagName)
            : [...r.predictedTags, tagName],
        };
      })
    );
  };

  const addEmptyRows = (count = 1) => {
    setRows((prev) => [
      ...prev,
      ...Array.from({ length: count }, () => createEmptyBatchRow()),
    ]);
  };

  const removeRow = (clientRowId) => {
    setRows((prev) => {
      const next = prev.filter((r) => r.clientRowId !== clientRowId);
      return next.length > 0 ? next : [createEmptyBatchRow()];
    });
  };

  const handleConvertPasteToTable = (goResolveImmediately = false) => {
    setErrorMsg('');
    const parsed = parseBulkCapsuleText(pasteText);
    if (parsed.length === 0) {
      setErrorMsg(
        'Não consegui identificar nenhum filme no texto. Você pode colocar 1 filme por linha (ex.: "Shiver | Keanu Reeves | 2027") ou colar blocos completos.'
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

    setErrorMsg('');
    setResolving(true);
    try {
      const payloadItems = listToResolve.map((r) => {
        const cleanHint = String(r.hint || '').trim();
        const yearVal =
          r.releaseYear && /^\d{4}$/.test(String(r.releaseYear).trim())
            ? Number(r.releaseYear)
            : null;
        return {
          clientRowId: r.clientRowId,
          title: String(r.title).trim(),
          originalTitle: null,
          hint: cleanHint || null,
          releaseYear: yearVal,
        };
      });

      const res = await axios.post(`${API_BASE_URL}/future-capsules/batch-resolve-tmdb`, {
        items: payloadItems,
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
    const q = String(cardSearchQueryMap[row.clientRowId] || row.title || '').trim();
    if (!q) return;
    setCardSearchingId(row.clientRowId);
    try {
      const res = await axios.post(`${API_BASE_URL}/future-capsules/batch-resolve-tmdb`, {
        items: [
          {
            clientRowId: row.clientRowId,
            title: q,
            hint: row.hint || null,
            releaseYear:
              row.releaseYear && /^\d{4}$/.test(String(row.releaseYear).trim())
                ? Number(row.releaseYear)
                : null,
          },
        ],
      });
      const updated = res.data?.results?.[0];
      if (updated) {
        setResolveMap((prev) => ({ ...prev, [row.clientRowId]: updated }));
        setSelectedTmdbMap((prev) => ({
          ...prev,
          [row.clientRowId]: updated.selectedCandidate?.tmdbId
            ? String(updated.selectedCandidate.tmdbId)
            : 'none',
        }));
      }
    } catch {
      // ignore individual search failure
    } finally {
      setCardSearchingId(null);
    }
  };

  const handleConfirmBatchSeal = async () => {
    const toSubmit = activeRows.filter((r) => r.include !== false);
    if (toSubmit.length === 0) {
      setErrorMsg('Marque pelo menos 1 cápsula para lacrar.');
      return;
    }

    setErrorMsg('');
    setSaving(true);
    try {
      const capsulesPayload = toSubmit.map((row) => {
        const resInfo = resolveMap[row.clientRowId];
        const chosenId = selectedTmdbMap[row.clientRowId];
        const chosenCandidate =
          chosenId && chosenId !== 'none'
            ? (resInfo?.candidates || []).find(
                (c) => String(c.tmdbId) === String(chosenId)
              ) || null
            : null;

        const userRatingNum = Number(String(row.predictedUserRating || '8').replace(',', '.'));
        const safeUser = Number.isFinite(userRatingNum)
          ? Math.max(0, Math.min(10, userRatingNum))
          : 8;
        const safeCritic = Math.max(
          0,
          Math.min(100, Number.parseInt(row.predictedCriticAvg || '71', 10) || 0)
        );
        const albumNum = Math.max(0, Number.parseInt(row.predictedAlbumCount || '0', 10) || 0);
        const trofNum = Math.max(0, Number.parseInt(row.predictedTrophiesCount || '0', 10) || 0);
        const totalNum = Math.max(
          0,
          Number.parseInt(row.predictedTotalMilestones || String(albumNum + trofNum), 10) || 0
        );
        const rowYear =
          chosenCandidate?.releaseYear ??
          (row.releaseYear && /^\d{4}$/.test(String(row.releaseYear).trim())
            ? Number(row.releaseYear)
            : null);

        return {
          tmdbId: chosenCandidate?.tmdbId || null,
          title: String(row.title || chosenCandidate?.title || '').trim(),
          originalTitle: chosenCandidate?.originalTitle || row.hint || null,
          releaseYear: rowYear,
          releaseDate: chosenCandidate?.releaseDate || null,
          posterUrl: chosenCandidate?.posterUrl || null,
          releaseChannel: chosenCandidate?.releaseChannel || null,
          releaseProvider: chosenCandidate?.releaseProvider || null,
          digitalReleaseDate: chosenCandidate?.digitalReleaseDate || null,
          watchProvidersBr: chosenCandidate?.watchProvidersBr || [],
          predictedUserRating: safeUser,
          predictedCriticAvg: safeCritic,
          predictedCinema: Boolean(row.predictedCinema),
          predictedTags: row.predictedTags || [],
          predictedAlbumCount: albumNum,
          predictedTrophiesCount: trofNum,
          predictedTotalMilestones: totalNum,
          noteToFuture: String(row.noteToFuture || '').trim(),
          isLab: allowLab ? batchLabMode : false,
        };
      });

      const res = await axios.post(`${API_BASE_URL}/future-capsules/batch`, {
        capsules: capsulesPayload,
        includeLab: allowLab,
      });

      if (!res.data?.success) {
        throw new Error(res.data?.error || 'Erro ao salvar lote de cápsulas.');
      }

      onSaved?.(res.data.data);
      onClose?.();
    } catch (err) {
      setErrorMsg(
        err.response?.data?.error || err.message || 'Falha ao lacrar cápsulas em lote.'
      );
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="fixed inset-0 z-[75] bg-black/85 backdrop-blur-md flex items-center justify-center p-2 sm:p-4">
      <div className="w-full max-w-6xl max-h-[93vh] overflow-hidden rounded-3xl border border-fuchsia-500/40 bg-gradient-to-b from-[#13081c] via-zinc-950 to-zinc-950 shadow-[0_28px_80px_rgba(0,0,0,0.9)] flex flex-col">
        {/* Cabeçalho */}
        <div className="px-5 py-4 border-b border-white/10 bg-black/50 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-10 h-10 rounded-2xl bg-gradient-to-br from-fuchsia-500/25 to-cyan-500/20 border border-fuchsia-400/40 flex items-center justify-center text-lg shrink-0">
              📋
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-2 flex-wrap">
                <h3 className="text-base sm:text-lg font-black text-white tracking-tight">
                  {step === 'entry'
                    ? 'Selar Cápsulas em Lote (Planilha Rápida)'
                    : `Guichê de Conferência TMDB (${activeRows.length} filme${activeRows.length === 1 ? '' : 's'})`}
                </h3>
                <span className="px-2 py-0.5 rounded-full bg-emerald-500/15 border border-emerald-400/40 text-[9.5px] font-black uppercase tracking-wider text-emerald-200">
                  🛡️ Anti-Spoiler • Sem Baixar Excel
                </span>
              </div>
              <p className="text-[11px] text-zinc-400 truncate">
                {step === 'entry'
                  ? 'Preencha vários filmes direto na tela ou cole blocos de texto — depois o site busca tudo no TMDB para você confirmar!'
                  : 'Confira o filme encontrado no TMDB (sem sinopse ou notas) e escolha entre candidatos se algum título tiver homônimo.'}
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

        {/* ETAPA 1: ENTRADA DE DADOS */}
        {step === 'entry' && (
          <>
            {/* Barra de Sub-Modos */}
            <div className="px-5 pt-3.5 pb-2 flex flex-wrap items-center justify-between gap-2.5 border-b border-white/5">
              <div className="flex items-center gap-1.5 bg-zinc-900/90 p-1 rounded-xl border border-white/10">
                <button
                  type="button"
                  onClick={() => setEntryMode('table')}
                  className={`px-3 py-1.5 rounded-lg text-xs font-black inline-flex items-center gap-1.5 cursor-pointer transition ${
                    entryMode === 'table'
                      ? 'bg-fuchsia-500 text-white shadow'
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

              {entryMode === 'table' && (
                <div className="flex flex-wrap items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => addEmptyRows(1)}
                    className="px-2.5 py-1.5 rounded-lg border border-zinc-700 bg-zinc-900 hover:bg-zinc-800 text-[11px] font-bold text-zinc-200 inline-flex items-center gap-1 cursor-pointer"
                  >
                    <Plus className="w-3 h-3 text-amber-300" />
                    <span>+1 Linha</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => addEmptyRows(5)}
                    className="px-2.5 py-1.5 rounded-lg border border-zinc-700 bg-zinc-900 hover:bg-zinc-800 text-[11px] font-bold text-zinc-200 inline-flex items-center gap-1 cursor-pointer"
                  >
                    <Plus className="w-3 h-3 text-cyan-300" />
                    <span>+5 Linhas</span>
                  </button>
                </div>
              )}
            </div>

            {/* Conteúdo da Etapa 1 */}
            <div className="flex-1 overflow-y-auto p-4 sm:p-5">
              {entryMode === 'paste' ? (
                <div className="flex flex-col gap-3">
                  <div className="rounded-2xl border border-cyan-500/30 bg-cyan-950/15 p-3.5 text-[11.5px] text-zinc-300 leading-relaxed">
                    <strong className="text-cyan-300">Como colar em segundos:</strong> Cole quantos
                    filmes quiser usando blocos de texto (ex.:{' '}
                    <code className="text-amber-300">Filme: Nome (Título Orig, Ano)</code> +{' '}
                    <code className="text-amber-300">Nota Esperada:</code> /{' '}
                    <code className="text-amber-300">Onde assistir:</code> /{' '}
                    <code className="text-amber-300">Tags Pessoais:</code> /{' '}
                    <code className="text-amber-300">Chute da Nota Crítica:</code> /{' '}
                    <code className="text-amber-300">Álbum/Troféus/Descrição</code>) — ou
                    simplesmente{' '}
                    <code className="text-fuchsia-300">Título | Ator ou Diretor Dica | Ano</code> um
                    por linha!
                  </div>

                  <textarea
                    rows={12}
                    value={pasteText}
                    onChange={(e) => setPasteText(e.target.value)}
                    placeholder={`Exemplo:\nShiver | Keanu Reeves | 2027\nIlha do Tesouro | Hugh Jackman | 2027\n\nou cole vários blocos completos de uma vez...`}
                    className="w-full rounded-2xl border border-zinc-800 focus:border-cyan-400 bg-black/70 p-4 text-xs sm:text-sm text-zinc-100 font-mono outline-none resize-y placeholder:text-zinc-600"
                  />

                  <div className="flex flex-wrap items-center justify-end gap-2">
                    <button
                      type="button"
                      onClick={() => handleConvertPasteToTable(false)}
                      disabled={!pasteText.trim()}
                      className="px-4 py-2 rounded-xl border border-zinc-700 bg-zinc-900 hover:bg-zinc-800 disabled:opacity-45 text-xs font-black text-zinc-200 inline-flex items-center gap-1.5 cursor-pointer"
                    >
                      <Table2 className="w-3.5 h-3.5 text-fuchsia-300" />
                      <span>Jogar na Planilha Editável</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => handleConvertPasteToTable(true)}
                      disabled={!pasteText.trim() || resolving}
                      className="px-4 py-2 rounded-xl bg-gradient-to-r from-cyan-500 to-fuchsia-500 hover:brightness-110 disabled:opacity-45 text-slate-950 text-xs font-black uppercase tracking-wider inline-flex items-center gap-1.5 cursor-pointer"
                    >
                      <Sparkles className="w-3.5 h-3.5" />
                      <span>Interpretar &amp; Buscar no TMDB</span>
                    </button>
                  </div>
                </div>
              ) : (
                <div className="flex flex-col gap-2.5">
                  {rows.map((row, idx) => {
                    const tagsPopoverOpen = openTagsRowId === row.clientRowId;
                    return (
                      <div
                        key={row.clientRowId}
                        className="rounded-2xl border border-white/10 bg-zinc-900/55 p-3 flex flex-col gap-2.5 hover:border-fuchsia-400/35 transition"
                      >
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="w-6 h-6 rounded-lg bg-zinc-950 border border-zinc-800 text-[10px] font-mono font-black text-zinc-400 flex items-center justify-center shrink-0">
                            {idx + 1}
                          </span>

                          {/* Título */}
                          <input
                            type="text"
                            value={row.title}
                            onChange={(e) =>
                              updateRowField(row.clientRowId, 'title', e.target.value)
                            }
                            placeholder="Nome do Filme *"
                            className="flex-1 min-w-[170px] bg-zinc-950 border border-zinc-800 focus:border-fuchsia-400 rounded-xl px-3 py-1.5 text-xs font-bold text-white outline-none placeholder:text-zinc-600"
                          />

                          {/* Dica TMDB (Título Original ou Ator/Diretor) */}
                          <input
                            type="text"
                            value={row.hint}
                            onChange={(e) =>
                              updateRowField(row.clientRowId, 'hint', e.target.value)
                            }
                            placeholder="Dica TMDB (orig. ou ator/diretor)"
                            title="Ex: Keanu Reeves, Wagner Moura ou título original em inglês — ajuda quando há filmes com o mesmo nome!"
                            className="w-48 sm:w-56 bg-zinc-950 border border-zinc-800 focus:border-cyan-400 rounded-xl px-2.5 py-1.5 text-xs text-cyan-100 outline-none placeholder:text-zinc-600"
                          />

                          {/* Ano */}
                          <input
                            type="text"
                            maxLength={4}
                            value={row.releaseYear}
                            onChange={(e) =>
                              updateRowField(row.clientRowId, 'releaseYear', e.target.value)
                            }
                            placeholder="Ano"
                            className="w-16 bg-zinc-950 border border-zinc-800 focus:border-fuchsia-400 rounded-xl px-2 py-1.5 text-xs font-mono text-center text-zinc-200 outline-none placeholder:text-zinc-600"
                          />

                          {/* Minha Nota */}
                          <label className="flex items-center gap-1 bg-zinc-950 border border-zinc-800 rounded-xl px-2 py-1 text-[10px] text-zinc-400">
                            <span className="font-bold text-amber-300">⭐</span>
                            <input
                              type="text"
                              value={row.predictedUserRating}
                              onChange={(e) =>
                                updateRowField(
                                  row.clientRowId,
                                  'predictedUserRating',
                                  e.target.value
                                )
                              }
                              title="Nota esperada (0.000 a 10.000)"
                              className="w-14 bg-transparent text-xs font-mono font-bold text-white outline-none text-center"
                            />
                          </label>

                          {/* Cinema vs Casa */}
                          <button
                            type="button"
                            onClick={() =>
                              updateRowField(
                                row.clientRowId,
                                'predictedCinema',
                                !row.predictedCinema
                              )
                            }
                            title="Alternar Cinema ou Fora do Cinema"
                            className={`px-2.5 py-1.5 rounded-xl border text-[10.5px] font-black inline-flex items-center gap-1 cursor-pointer transition shrink-0 ${
                              row.predictedCinema
                                ? 'border-amber-400/70 bg-amber-500/20 text-amber-200'
                                : 'border-zinc-800 bg-zinc-950 text-zinc-400 hover:text-zinc-200'
                            }`}
                          >
                            <Ticket className="w-3 h-3" />
                            <span>{row.predictedCinema ? 'Cinema' : 'Casa'}</span>
                          </button>

                          {/* Crítica 0-100 */}
                          <label className="flex items-center gap-1 bg-zinc-950 border border-zinc-800 rounded-xl px-2 py-1 text-[10px] text-zinc-400">
                            <span>🍅</span>
                            <input
                              type="number"
                              min={0}
                              max={100}
                              value={row.predictedCriticAvg}
                              onChange={(e) =>
                                updateRowField(
                                  row.clientRowId,
                                  'predictedCriticAvg',
                                  e.target.value
                                )
                              }
                              title="Chute da Média da Crítica (0-100)"
                              className="w-11 bg-transparent text-xs font-mono font-bold text-white outline-none text-center"
                            />
                          </label>

                          {/* Marcos: Álbum / Troféus / Total */}
                          <div className="flex items-center gap-1 bg-zinc-950 border border-zinc-800 rounded-xl px-2 py-1 text-[10px]">
                            <span title="Álbum da Fama" className="text-zinc-500 font-bold">
                              📖
                            </span>
                            <input
                              type="number"
                              min={0}
                              value={row.predictedAlbumCount}
                              onChange={(e) =>
                                updateRowField(
                                  row.clientRowId,
                                  'predictedAlbumCount',
                                  e.target.value
                                )
                              }
                              title="Chute Álbum da Fama"
                              className="w-9 bg-transparent text-xs font-mono text-white outline-none text-center"
                            />
                            <span title="Troféus" className="text-zinc-500 font-bold">
                              🏆
                            </span>
                            <input
                              type="number"
                              min={0}
                              value={row.predictedTrophiesCount}
                              onChange={(e) =>
                                updateRowField(
                                  row.clientRowId,
                                  'predictedTrophiesCount',
                                  e.target.value
                                )
                              }
                              title="Chute Troféus"
                              className="w-9 bg-transparent text-xs font-mono text-white outline-none text-center"
                            />
                            <span className="text-zinc-600 font-bold">=</span>
                            <input
                              type="number"
                              min={0}
                              value={row.predictedTotalMilestones}
                              onChange={(e) => {
                                updateRowField(row.clientRowId, 'totalManualOverride', true);
                                updateRowField(
                                  row.clientRowId,
                                  'predictedTotalMilestones',
                                  e.target.value
                                );
                              }}
                              title="Total de Marcos"
                              className="w-9 bg-transparent text-xs font-mono font-black text-amber-300 outline-none text-center"
                            />
                          </div>

                          {/* Botão Tags */}
                          <button
                            type="button"
                            onClick={() =>
                              setOpenTagsRowId(tagsPopoverOpen ? null : row.clientRowId)
                            }
                            className={`px-2.5 py-1.5 rounded-xl border text-[10.5px] font-bold inline-flex items-center gap-1 cursor-pointer transition ${
                              row.predictedTags.length > 0
                                ? 'border-amber-400/60 bg-amber-500/15 text-amber-200'
                                : 'border-zinc-800 bg-zinc-950 text-zinc-400 hover:text-zinc-200'
                            }`}
                          >
                            <Tag className="w-3 h-3" />
                            <span>
                              Tags ({row.predictedTags.length})
                            </span>
                          </button>

                          <button
                            type="button"
                            onClick={() => removeRow(row.clientRowId)}
                            title="Remover linha"
                            className="p-1.5 rounded-lg border border-zinc-800 text-zinc-500 hover:text-rose-300 hover:border-rose-500/40 cursor-pointer"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>

                        {/* Seleção inline de Tags */}
                        {tagsPopoverOpen && (
                          <div className="flex flex-wrap gap-1.5 pt-1 border-t border-white/5">
                            {PERSONAL_CAPSULE_TAGS_META.map((tag) => {
                              const active = row.predictedTags.includes(tag.name);
                              return (
                                <button
                                  key={tag.name}
                                  type="button"
                                  onClick={() => toggleRowTag(row.clientRowId, tag.name)}
                                  className={`px-2 py-1 rounded-lg border text-[10.5px] font-bold inline-flex items-center gap-1 cursor-pointer ${
                                    active
                                      ? 'border-amber-400 bg-amber-500/20 text-amber-100'
                                      : 'border-zinc-800 bg-zinc-950 text-zinc-400 hover:text-zinc-200'
                                  }`}
                                >
                                  <span>{tag.icon}</span>
                                  <span>{tag.name}</span>
                                </button>
                              );
                            })}
                          </div>
                        )}

                        {/* Bilhete */}
                        <input
                          type="text"
                          value={row.noteToFuture}
                          onChange={(e) =>
                            updateRowField(row.clientRowId, 'noteToFuture', e.target.value)
                          }
                          placeholder="✉️ Bilhete / expectativa para o Eu do Futuro (opcional)..."
                          className="w-full bg-zinc-950/75 border border-zinc-800/80 focus:border-purple-400 rounded-xl px-3 py-1.5 text-[11.5px] text-zinc-200 outline-none placeholder:text-zinc-600"
                        />
                      </div>
                    );
                  })}
                </div>
              )}
            </div>

            {/* Rodapé Etapa 1 */}
            <div className="px-5 py-3.5 border-t border-white/10 bg-black/50 flex flex-wrap items-center justify-between gap-3">
              <div className="text-[11px] text-zinc-400">
                <strong className="text-zinc-200">{activeRows.length}</strong> filme(s)
                preenchido(s) pronto(s) para buscar no TMDB
              </div>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={onClose}
                  className="px-4 py-2 rounded-xl border border-zinc-800 bg-zinc-950 hover:bg-zinc-900 text-xs font-bold text-zinc-400 cursor-pointer"
                >
                  Cancelar
                </button>
                <button
                  type="button"
                  disabled={resolving || activeRows.length === 0}
                  onClick={() => runTmdbResolve()}
                  className="px-5 py-2 rounded-xl bg-gradient-to-r from-cyan-500 via-fuchsia-500 to-amber-500 hover:brightness-110 disabled:opacity-45 text-white text-xs font-black uppercase tracking-wider inline-flex items-center gap-2 shadow-lg cursor-pointer"
                >
                  {resolving ? (
                    <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                  ) : (
                    <Search className="w-3.5 h-3.5" />
                  )}
                  <span>
                    {resolving
                      ? 'Consultando TMDB (Anti-Spoiler)...'
                      : `Buscar no TMDB & Conferir (${activeRows.length})`}
                  </span>
                </button>
              </div>
            </div>
          </>
        )}

        {/* ETAPA 2: GUICHÊ DE CONFERÊNCIA TMDB ANTI-SPOILER */}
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
                    ? resInfo.candidates.find((c) => String(c.tmdbId) === String(selectedId)) ||
                      null
                    : null;
                const pUrl = resolveBackendAssetUrl(chosenCandidate?.posterUrl);
                const relInfo = formatCapsuleReleaseDatePt(
                  chosenCandidate?.releaseDate,
                  chosenCandidate?.releaseYear || (row.releaseYear ? Number(row.releaseYear) : null)
                );

                const statusBadge =
                  selectedId === 'none'
                    ? {
                        cls: 'border-purple-400/50 bg-purple-500/15 text-purple-200',
                        text: '🔮 Sem vínculo TMDB (Futuro)',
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
                    {/* Pôster TMDB */}
                    <div className="flex items-start gap-3 shrink-0">
                      <input
                        type="checkbox"
                        checked={row.include !== false}
                        onChange={(e) =>
                          updateRowField(row.clientRowId, 'include', e.target.checked)
                        }
                        title="Incluir neste lacre em lote"
                        className="mt-1 accent-fuchsia-400 w-4 h-4 cursor-pointer shrink-0"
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

                    {/* Detalhes TMDB & Seleção */}
                    <div className="min-w-0 flex-1 flex flex-col gap-2">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="min-w-0">
                          <div className="flex items-center gap-2 flex-wrap">
                            <h4 className="text-sm font-black text-white">{row.title}</h4>
                            <span
                              className={`px-2 py-0.5 rounded-full border text-[10px] font-black ${statusBadge.cls}`}
                            >
                              {statusBadge.text}
                            </span>
                            {chosenCandidate?.alreadyInCatalog && (
                              <span className="px-2 py-0.5 rounded-full border border-rose-400/60 bg-rose-500/20 text-[10px] font-black text-rose-200">
                                Já no catálogo!
                              </span>
                            )}
                            {chosenCandidate?.existingCapsule && (
                              <span className="px-2 py-0.5 rounded-full border border-amber-400/60 bg-amber-500/20 text-[10px] font-black text-amber-200">
                                Já tem cápsula!
                              </span>
                            )}
                          </div>

                          <div className="text-[11px] font-mono text-zinc-400 flex flex-wrap items-center gap-x-3 gap-y-0.5 mt-0.5">
                            <span className="inline-flex items-center gap-1 text-cyan-300 font-bold">
                              <Calendar className="w-3 h-3" />
                              <span>{relInfo.label}</span>
                            </span>
                            {chosenCandidate?.channelBadge && (
                              <span className="px-1.5 py-0.2 rounded bg-emerald-500/15 border border-emerald-400/35 text-[10px] font-bold text-emerald-200">
                                {chosenCandidate.channelBadge}
                              </span>
                            )}
                            {chosenCandidate?.directors?.length > 0 && (
                              <span>Dir.: {chosenCandidate.directors.join(', ')}</span>
                            )}
                            {chosenCandidate?.cast?.length > 0 && (
                              <span className="truncate">
                                Elenco: {chosenCandidate.cast.join(', ')}
                              </span>
                            )}
                          </div>
                        </div>
                      </div>

                      {/* Trocar candidato TMDB / busca manual */}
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
                                {c.directors?.[0] ? ` • Dir: ${c.directors[0]}` : ''}
                                {c.cast?.[0] ? ` • ${c.cast[0]}` : ''}
                              </option>
                            ))}
                            <option value="none">
                              🔮 Sem vínculo TMDB (aguardando ficha / estreia futura)
                            </option>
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

                      {/* Resumo da Aposta */}
                      <div className="flex flex-wrap items-center gap-2 text-[10.5px] font-mono text-zinc-300 bg-black/40 border border-white/5 rounded-xl px-2.5 py-1.5">
                        <span className="text-amber-300 font-black">
                          ⭐ {row.predictedUserRating}
                        </span>
                        <span>•</span>
                        <span>{row.predictedCinema ? '🎟️ Cinema' : '🏠 Fora do cinema'}</span>
                        <span>•</span>
                        <span>🍅 Crítica {row.predictedCriticAvg}%</span>
                        <span>•</span>
                        <span>
                          📖 {row.predictedAlbumCount} + 🏆 {row.predictedTrophiesCount} ={' '}
                          <strong className="text-white">{row.predictedTotalMilestones}</strong>
                        </span>
                        {row.predictedTags.length > 0 && (
                          <>
                            <span>•</span>
                            <span className="text-amber-200">
                              🏷️ {row.predictedTags.join(', ')}
                            </span>
                          </>
                        )}
                        {row.noteToFuture && (
                          <>
                            <span>•</span>
                            <span className="text-zinc-400 truncate max-w-sm">
                              ✉️ &quot;{row.noteToFuture}&quot;
                            </span>
                          </>
                        )}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>

            {/* Rodapé Etapa 2 */}
            <div className="px-5 py-3.5 border-t border-white/10 bg-black/50 flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-3 flex-wrap">
                <button
                  type="button"
                  onClick={() => setStep('entry')}
                  className="px-3.5 py-2 rounded-xl border border-zinc-700 bg-zinc-900 hover:bg-zinc-800 text-xs font-bold text-zinc-200 inline-flex items-center gap-1.5 cursor-pointer"
                >
                  <ArrowLeft className="w-3.5 h-3.5" />
                  <span>Voltar &amp; Editar Planilha</span>
                </button>

                {allowLab && (
                  <label className="flex items-center gap-1.5 text-[11px] font-bold text-cyan-300 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={batchLabMode}
                      onChange={(e) => setBatchLabMode(e.target.checked)}
                      className="accent-cyan-400 w-4 h-4 cursor-pointer"
                    />
                    <span>🧪 Marcar lote como Teste (Lab)</span>
                  </label>
                )}
              </div>

              <button
                type="button"
                disabled={saving || selectedToSealCount === 0}
                onClick={handleConfirmBatchSeal}
                className="px-5 py-2.5 rounded-xl bg-gradient-to-r from-fuchsia-500 via-purple-500 to-amber-500 hover:brightness-110 disabled:opacity-45 text-white text-xs font-black uppercase tracking-wider inline-flex items-center gap-2 shadow-lg shadow-fuchsia-500/25 cursor-pointer"
              >
                {saving ? (
                  <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                ) : (
                  <CheckCircle2 className="w-3.5 h-3.5" />
                )}
                <span>
                  {saving
                    ? 'Lacrando Cápsulas...'
                    : `Lacrar ${selectedToSealCount} Cápsula(s) no Cofre`}
                </span>
              </button>
            </div>
          </>
        )}
      </div>
    </div>
  );
}
