import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import axios from 'axios';
import {
  Activity,
  ArrowUpDown,
  Calendar,
  Clock,
  Crown,
  Dices,
  Film,
  FlaskConical,
  Link2,
  Lock,
  Plus,
  RefreshCw,
  RotateCcw,
  Search,
  Sparkles,
  Swords,
  Table2,
  Trash2,
  Tv,
  X,
} from 'lucide-react';
import { API_BASE_URL, resolveBackendAssetUrl } from '../../utils/apiConfig';
import { triggerApiRefreshToast } from '../ApiRefreshToastContainer';
import {
  PERSONAL_CAPSULE_TAGS_META,
  compareCapsulesByReleaseAsc,
  formatCapsuleFutureCountdown,
  formatCapsuleReleaseDatePt,
  resolveCapsuleVaultEraClient,
  resolveSyncPhaseClient,
} from '../../utils/retrospectiveHelpers';
import FutureCapsuleFormModal from './FutureCapsuleFormModal';
import FutureCapsuleBatchModal from './FutureCapsuleBatchModal';
import FutureCapsuleDuelModal from './FutureCapsuleDuelModal';
import FutureCapsuleSummaryModal from './FutureCapsuleSummaryModal';
import SealedVaultLockVisual from './SealedVaultLockVisual';
import FutureCapsuleSeismograph from './FutureCapsuleSeismograph';
import CapsuleStarRating from './CapsuleStarRating';

const ARCHIVE_FILTERS = [
  { id: 'all', label: 'Todos' },
  { id: 'cinema', label: '🎟️ Vistos no Cinema' },
  { id: 'illusion', label: '📉 Queda de Nota' },
  { id: 'surprise', label: '⚡ Surpresas' },
];

const STAR_TIER_FILTERS = [
  { id: 'all', sampleAccuracy: null, hint: 'Todas as estrelas' },
  { id: 'colorful_2', sampleAccuracy: 95, hint: '90%+' },
  { id: 'yellow_1_5', sampleAccuracy: 85, hint: '80% – 89%' },
  { id: 'yellow_1', sampleAccuracy: 75, hint: '70% – 79%' },
  { id: 'yellow_0_5', sampleAccuracy: 65, hint: '60% – 69%' },
  { id: 'none', sampleAccuracy: 50, hint: '41% – 59% (Sem estrela)' },
  { id: 'black_1', sampleAccuracy: 35, hint: '26% – 40%' },
  { id: 'black_2', sampleAccuracy: 15, hint: '≤ 25%' },
];

const ARCHIVE_SORT_OPTIONS = [
  { id: 'accuracy_desc', label: 'Maior % e Estrela (Padrão)' },
  { id: 'release_asc', label: '📅 Ordem de Estreia (Mais Antiga → Nova)' },
  { id: 'release_desc', label: '📅 Estreia Mais Recente (Nova → Antiga)' },
  { id: 'accuracy_asc', label: 'Menor %' },
  { id: 'name_asc', label: 'Nome (A → Z)' },
  { id: 'name_desc', label: 'Nome (Z → A)' },
  { id: 'recent', label: 'Revelação Mais Recente' },
  { id: 'real_note_desc', label: 'Maior Nota Real' },
  { id: 'past_note_desc', label: 'Maior Nota do Passado' },
];

function dispatchCapsuleSync(detail = {}) {
  if (typeof window !== 'undefined') {
    window.dispatchEvent(new CustomEvent('cine-future-capsules-sync', { detail }));
  }
}

export default function FutureCapsuleTab({
  onReadyCountChange = () => {},
  onAlertCountChange = () => {},
  onOpenAddMovieFromCapsule = null,
}) {
  const [dashboard, setDashboard] = useState(null);
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState('');
  const [viewTab, setViewTab] = useState('vault'); // 'vault' | 'archive' | 'charts'
  const [archiveFilter, setArchiveFilter] = useState('all');
  const [archiveStarFilter, setArchiveStarFilter] = useState('all');
  const [archiveSort, setArchiveSort] = useState('accuracy_desc');

  // Modais
  const [isFormOpen, setIsFormOpen] = useState(false);
  const [isBatchOpen, setIsBatchOpen] = useState(false);
  const [linkingCapsule, setLinkingCapsule] = useState(null);
  const [linkQuery, setLinkQuery] = useState('');
  const [linkResults, setLinkResults] = useState([]);
  const [linkSearching, setLinkSearching] = useState(false);
  const [linkSaving, setLinkSaving] = useState(false);
  const [duelModalState, setDuelModalState] = useState({
    open: false,
    capsule: null,
    newlyClaimedBelts: [],
    playSealBreak: false,
  });
  const [summaryCapsule, setSummaryCapsule] = useState(null);

  // Roleta do Cofre
  const [roulettePick, setRoulettePick] = useState(null);

  // Atualização em Lote de Datas de Lançamento (TMDB)
  const [dateRefreshJob, setDateRefreshJob] = useState(null);
  const [lastDateRefreshReport, setLastDateRefreshReport] = useState(null);
  const dateRefreshPollRef = useRef(null);

  // Laboratório oculto por padrão — revelado com Alt+L (igual às outras guias)
  const [showLabTools, setShowLabTools] = useState(() => {
    try {
      return window.localStorage.getItem('future_capsule_show_lab') === '1';
    } catch {
      return false;
    }
  });
  const [labOpen, setLabOpen] = useState(true);
  const [labBusy, setLabBusy] = useState(false);

  const readyCountCbRef = useRef(onReadyCountChange);
  const alertCountCbRef = useRef(onAlertCountChange);
  useEffect(() => {
    readyCountCbRef.current = onReadyCountChange;
    alertCountCbRef.current = onAlertCountChange;
  }, [onReadyCountChange, onAlertCountChange]);

  const toggleLabTools = useCallback((forcedNext) => {
    setShowLabTools((prev) => {
      const next = typeof forcedNext === 'boolean' ? forcedNext : !prev;
      try {
        window.localStorage.setItem('future_capsule_show_lab', next ? '1' : '0');
      } catch {
        // ignore storage error
      }
      return next;
    });
  }, []);

  useEffect(() => {
    if (showLabTools) {
      setLabOpen(true);
    }
    dispatchCapsuleSync({ source: 'capsule-tab', showLab: showLabTools });
  }, [showLabTools]);

  useEffect(() => {
    if (!linkingCapsule) {
      setLinkQuery('');
      setLinkResults([]);
      return;
    }
    const qInitial = String(linkingCapsule.originalTitle || linkingCapsule.title || '').trim();
    setLinkQuery(qInitial);
  }, [linkingCapsule]);

  useEffect(() => {
    if (!linkingCapsule) return;
    const qClean = linkQuery.trim();
    if (qClean.length < 2) {
      setLinkResults([]);
      return;
    }
    const tid = setTimeout(async () => {
      setLinkSearching(true);
      try {
        const res = await axios.get(
          `${API_BASE_URL}/future-capsules/search-tmdb?query=${encodeURIComponent(qClean)}`
        );
        if (res.data?.success) {
          setLinkResults(res.data.results || []);
        }
      } catch {
        // ignore transient errors
      } finally {
        setLinkSearching(false);
      }
    }, 350);
    return () => clearTimeout(tid);
  }, [linkingCapsule, linkQuery]);

  useEffect(() => {
    const onKeyDown = (e) => {
      if (e.altKey && e.key.toLowerCase() === 'l') {
        e.preventDefault();
        toggleLabTools();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [toggleLabTools]);

  useEffect(() => {
    return () => {
      if (dateRefreshPollRef.current) {
        clearInterval(dateRefreshPollRef.current);
        dateRefreshPollRef.current = null;
      }
    };
  }, []);
  const [labTargetId, setLabTargetId] = useState('');
  const [labCustomOpen, setLabCustomOpen] = useState(false);
  const [labCustom, setLabCustom] = useState({
    userRating: '7.800',
    criticAvg: '74',
    isCinema: false,
    personalTags: ['Emocionante'],
    trophiesCount: 18,
    albumCount: 1,
    daysWaited: 45,
    daysSinceRelease: 32,
  });

  const loadDashboard = useCallback(
    async (silent = false) => {
      if (!silent) setLoading(true);
      setErrorMsg('');
      try {
        const res = await axios.get(`${API_BASE_URL}/future-capsules/dashboard`, {
          params: { includeLab: showLabTools },
        });
        if (res.data?.success && res.data?.data) {
          setDashboard(res.data.data);
          readyCountCbRef.current?.(Number(res.data.data.readyCount || 0));
          alertCountCbRef.current?.(Number(res.data.data.releaseAlertCount || 0));
        }
      } catch (err) {
        setErrorMsg(err.response?.data?.error || err.message || 'Erro ao carregar Cápsula do Futuro.');
      } finally {
        if (!silent) setLoading(false);
      }
    },
    [showLabTools]
  );

  useEffect(() => {
    loadDashboard(false);
    const onSync = (e) => {
      if (e?.detail?.source === 'capsule-tab') return;
      loadDashboard(true);
    };
    window.addEventListener('cine-future-capsules-sync', onSync);
    return () => window.removeEventListener('cine-future-capsules-sync', onSync);
  }, [loadDashboard]);

  const applyDashboardPayload = useCallback(
    (nextDash) => {
      if (!nextDash) return;
      setDashboard(nextDash);
      readyCountCbRef.current?.(Number(nextDash.readyCount || 0));
      alertCountCbRef.current?.(Number(nextDash.releaseAlertCount || 0));
      dispatchCapsuleSync({
        source: 'capsule-tab',
        readyCount: nextDash.readyCount,
        releaseAlertCount: Number(nextDash.releaseAlertCount || 0),
      });
    },
    []
  );

  const sealed = useMemo(
    () =>
      (dashboard?.sealed || [])
        .filter((c) => showLabTools || !c.isLab)
        .sort(compareCapsulesByReleaseAsc),
    [dashboard, showLabTools]
  );
  const releaseAlerts = useMemo(
    () =>
      (dashboard?.releaseAlerts || [])
        .filter((c) => c.isRealReleaseAlert || (showLabTools && c.hasActiveReleaseAlert))
        .sort(compareCapsulesByReleaseAsc),
    [dashboard, showLabTools]
  );
  const readyToReveal = useMemo(
    () =>
      (dashboard?.readyToReveal || [])
        .filter((c) => showLabTools || !c.isLab)
        .sort(compareCapsulesByReleaseAsc),
    [dashboard, showLabTools]
  );
  const revealed = useMemo(
    () => (dashboard?.revealed || []).filter((c) => showLabTools || !c.isLab),
    [dashboard, showLabTools]
  );

  const vaultSections = useMemo(() => {
    const currentYear = new Date().getFullYear();
    const pastList = [];
    const presentList = [];
    const futureList = [];

    for (const cap of sealed) {
      const era = resolveCapsuleVaultEraClient(cap.releaseDate, cap.releaseYear);
      if (era === 'past') pastList.push(cap);
      else if (era === 'present') presentList.push(cap);
      else futureList.push(cap);
    }

    pastList.sort(compareCapsulesByReleaseAsc);
    presentList.sort(compareCapsulesByReleaseAsc);
    futureList.sort(compareCapsulesByReleaseAsc);

    return [
      {
        id: 'past',
        icon: '📼',
        kicker: 'PASSADO • ESTREIAS ANTERIORES',
        title: 'Relicário do Passado — Já Disponíveis',
        desc: 'Filmes de anos anteriores já lançados — só falta apertar o play e romper o selo.',
        wrapperCls:
          'border-emerald-500/30 bg-gradient-to-br from-emerald-950/20 via-zinc-950/90 to-black',
        badgeCls: 'border-emerald-400/40 bg-emerald-500/15 text-emerald-200',
        cardCls: 'border-emerald-500/25 hover:border-emerald-400/50 bg-gradient-to-b from-[#081713] via-zinc-950 to-black',
        dateCls: 'text-emerald-300',
        subCls: 'text-emerald-200/75',
        items: pastList,
      },
      {
        id: 'present',
        icon: '🔥',
        kicker: `PRESENTE • SAFRA ${currentYear} EM CARTAZ`,
        title: 'Janela do Agora — Já Dá Pra Ver',
        desc: `Estreias de ${currentYear} cuja data já chegou e estão disponíveis para sua sessão real.`,
        wrapperCls:
          'border-amber-400/35 bg-gradient-to-br from-amber-950/25 via-zinc-950/90 to-black',
        badgeCls: 'border-amber-400/45 bg-amber-500/15 text-amber-200',
        cardCls: 'border-amber-500/30 hover:border-amber-400/60 bg-gradient-to-b from-[#1c1306] via-zinc-950 to-black',
        dateCls: 'text-amber-300',
        subCls: 'text-amber-200/80',
        items: presentList,
      },
      {
        id: 'future',
        icon: '🔮',
        kicker: 'FUTURO • POR VIR OU SEM DATA',
        title: 'Horizonte do Futuro — Aguardando Lançamento',
        desc: 'Lançamentos que ainda vão estrear neste ano, nos próximos anos ou sem data oficial definida.',
        wrapperCls:
          'border-purple-500/35 bg-gradient-to-br from-[#160a24] via-zinc-950/90 to-black',
        badgeCls: 'border-purple-400/45 bg-purple-500/15 text-purple-200',
        cardCls: 'border-purple-500/30 hover:border-purple-400/55 bg-gradient-to-b from-[#130a1e] via-zinc-950 to-black',
        dateCls: 'text-purple-200',
        subCls: 'text-fuchsia-300/80',
        items: futureList,
      },
    ];
  }, [sealed]);

  useEffect(() => {
    if (sealed.length > 0 && !sealed.some((c) => String(c.id) === String(labTargetId))) {
      setLabTargetId(String(sealed[0].id));
    } else if (sealed.length === 0) {
      setLabTargetId('');
    }
  }, [sealed, labTargetId]);

  const { filteredRevealed, starTierCounts } = useMemo(() => {
    const byAttr = revealed.filter((c) => {
      const d = c.duelResult;
      if (!d) return false;
      if (archiveFilter === 'cinema') return Boolean(c.realSnapshot?.isCinema);
      if (archiveFilter === 'illusion') return d.userSignedDelta <= -1.5;
      if (archiveFilter === 'surprise') return d.userSignedDelta >= 1.5;
      return true;
    });

    const counts = {
      all: byAttr.length,
      colorful_2: 0,
      yellow_1_5: 0,
      yellow_1: 0,
      yellow_0_5: 0,
      none: 0,
      black_1: 0,
      black_2: 0,
    };

    for (const c of byAttr) {
      const tier = resolveSyncPhaseClient(c.duelResult).starTier;
      if (Object.prototype.hasOwnProperty.call(counts, tier)) {
        counts[tier] += 1;
      }
    }

    const byStar =
      archiveStarFilter === 'all'
        ? byAttr
        : byAttr.filter((c) => resolveSyncPhaseClient(c.duelResult).starTier === archiveStarFilter);

    const sorted = [...byStar].sort((a, b) => {
      const da = a.duelResult || {};
      const db = b.duelResult || {};
      const accA = Number(da.accuracy || 0);
      const accB = Number(db.accuracy || 0);
      const revA = a.revealedAt ? new Date(a.revealedAt).getTime() : 0;
      const revB = b.revealedAt ? new Date(b.revealedAt).getTime() : 0;
      const realA = Number(da.userJudge?.real ?? a.realSnapshot?.userRating ?? 0);
      const realB = Number(db.userJudge?.real ?? b.realSnapshot?.userRating ?? 0);
      const pastA = Number(da.userJudge?.predicted ?? a.predictions?.userRating ?? 0);
      const pastB = Number(db.userJudge?.predicted ?? b.predictions?.userRating ?? 0);

      if (archiveSort === 'release_asc') {
        return compareCapsulesByReleaseAsc(a, b);
      }
      if (archiveSort === 'release_desc') {
        return compareCapsulesByReleaseAsc(b, a);
      }
      if (archiveSort === 'accuracy_asc') {
        return accA - accB || String(a.title || '').localeCompare(String(b.title || ''), 'pt-BR');
      }
      if (archiveSort === 'name_asc') {
        return String(a.title || '').localeCompare(String(b.title || ''), 'pt-BR') || accB - accA;
      }
      if (archiveSort === 'name_desc') {
        return String(b.title || '').localeCompare(String(a.title || ''), 'pt-BR') || accB - accA;
      }
      if (archiveSort === 'recent') {
        return revB - revA || b.id - a.id;
      }
      if (archiveSort === 'real_note_desc') {
        return realB - realA || accB - accA;
      }
      if (archiveSort === 'past_note_desc') {
        return pastB - pastA || accB - accA;
      }
      // Padrão ('accuracy_desc'): maior % e estrela primeiro
      return accB - accA || revB - revA || b.id - a.id;
    });

    return { filteredRevealed: sorted, starTierCounts: counts };
  }, [revealed, archiveFilter, archiveStarFilter, archiveSort]);

  const handleRevealCapsule = async (capsuleId) => {
    try {
      const res = await axios.post(`${API_BASE_URL}/future-capsules/${capsuleId}/reveal`, {
        includeLab: showLabTools,
      });
      if (res.data?.success && res.data?.data) {
        const { capsule, newlyClaimedBelts = [], dashboard: nextDash } = res.data.data;
        if (nextDash) {
          setDashboard(nextDash);
          onReadyCountChange(Number(nextDash.readyCount || 0));
          dispatchCapsuleSync({ readyCount: nextDash.readyCount, revealedCapsuleId: capsuleId });
        }
        setDuelModalState({
          open: true,
          capsule,
          newlyClaimedBelts,
          playSealBreak: true,
        });
      }
    } catch (err) {
      alert(err.response?.data?.error || 'Falha ao romper o selo da cápsula.');
    }
  };

  const handleDeleteCapsule = async (capsuleId) => {
    try {
      const res = await axios.delete(`${API_BASE_URL}/future-capsules/${capsuleId}`, {
        params: { includeLab: showLabTools },
      });
      if (res.data?.success && res.data?.data?.dashboard) {
        applyDashboardPayload(res.data.data.dashboard);
      }
    } catch (err) {
      alert(err.response?.data?.error || 'Falha ao remover cápsula.');
    }
  };

  const handleStartCapsuleDatesRefresh = useCallback(async () => {
    if (dateRefreshJob?.status === 'running') return;
    try {
      const startRes = await axios.post(`${API_BASE_URL}/future-capsules/refresh-dates/start`, {
        includeLab: showLabTools,
      });
      if (!startRes.data?.success) {
        throw new Error(startRes.data?.error || 'Falha ao iniciar atualização de datas no TMDB.');
      }
      const { jobId, total } = startRes.data;
      setDateRefreshJob({
        jobId,
        status: 'running',
        total,
        processed: 0,
        updatedCount: 0,
        unchangedCount: 0,
        errorCount: 0,
        currentTitle: '',
      });

      if (dateRefreshPollRef.current) clearInterval(dateRefreshPollRef.current);

      dateRefreshPollRef.current = setInterval(async () => {
        try {
          const statusRes = await axios.get(`${API_BASE_URL}/future-capsules/refresh-dates/status/${jobId}`);
          const job = statusRes.data?.data;
          if (!job) return;
          setDateRefreshJob(job);

          if (job.status !== 'running') {
            clearInterval(dateRefreshPollRef.current);
            dateRefreshPollRef.current = null;
            setDateRefreshJob(null);

            if (job.dashboard) {
              applyDashboardPayload(job.dashboard);
            } else {
              loadDashboard(true);
            }

            setLastDateRefreshReport(job);
            triggerApiRefreshToast({
              isCapsuleBatch: true,
              ...job,
            });
          }
        } catch (pollErr) {
          console.error('[FutureCapsuleTab] Erro no polling de datas TMDB:', pollErr);
        }
      }, 450);
    } catch (err) {
      console.error('[FutureCapsuleTab] Erro ao iniciar atualização TMDB:', err);
      triggerApiRefreshToast({
        title: 'Datas da Cápsula (TMDB)',
        error: err.response?.data?.error || err.message,
      });
    }
  }, [dateRefreshJob?.status, showLabTools, applyDashboardPayload, loadDashboard]);

  const handleCancelCapsuleDatesRefresh = useCallback(async () => {
    if (!dateRefreshJob?.jobId) return;
    try {
      await axios.post(`${API_BASE_URL}/future-capsules/refresh-dates/cancel/${dateRefreshJob.jobId}`);
    } catch {
      // ignore cancel errors
    }
  }, [dateRefreshJob?.jobId]);

  const handleLabSimulate = async (preset, capsuleId = null, useCustom = false) => {
    setLabBusy(true);
    try {
      const payload = {
        capsuleId: capsuleId ? Number(capsuleId) : null,
        preset,
      };
      if (useCustom) {
        payload.customReal = {
          userRating: Number(String(labCustom.userRating || '0').replace(',', '.')),
          criticAvg:
            String(labCustom.criticAvg || '').trim() === ''
              ? null
              : Number(labCustom.criticAvg),
          isCinema: Boolean(labCustom.isCinema),
          personalTags: labCustom.personalTags,
          trophiesCount: Number(labCustom.trophiesCount || 0),
          albumCount: Number(labCustom.albumCount || 0),
          daysWaited: Number(labCustom.daysWaited || 0),
          daysSinceRelease: Number(labCustom.daysSinceRelease || 0),
        };
      }
      const res = await axios.post(`${API_BASE_URL}/future-capsules/lab/simulate`, payload);
      if (res.data?.success && res.data?.data?.dashboard) {
        applyDashboardPayload(res.data.data.dashboard);
      }
    } catch (err) {
      alert(err.response?.data?.error || 'Erro na simulação do Lab.');
    } finally {
      setLabBusy(false);
    }
  };

  const handleLabRewind = async (capsuleId, targetStatus = 'ready_to_reveal') => {
    setLabBusy(true);
    try {
      const res = await axios.post(`${API_BASE_URL}/future-capsules/${capsuleId}/lab/rewind`, {
        targetStatus,
      });
      if (res.data?.success && res.data?.data?.dashboard) {
        applyDashboardPayload(res.data.data.dashboard);
      }
    } catch (err) {
      alert(err.response?.data?.error || 'Erro ao rebobinar cápsula.');
    } finally {
      setLabBusy(false);
    }
  };

  const handleClearLab = async () => {
    setLabBusy(true);
    try {
      const res = await axios.delete(`${API_BASE_URL}/future-capsules/lab/clear`);
      if (res.data?.success && res.data?.data?.dashboard) {
        applyDashboardPayload(res.data.data.dashboard);
      }
    } catch (err) {
      alert(err.response?.data?.error || 'Erro ao limpar dados de Lab.');
    } finally {
      setLabBusy(false);
    }
  };

  const handleLabSimulateReleaseAlert = async (capsuleId = null, mode = 'premiere') => {
    setLabBusy(true);
    try {
      const res = await axios.post(`${API_BASE_URL}/future-capsules/lab/release-alert/simulate`, {
        capsuleId: capsuleId ? Number(capsuleId) : null,
        mode,
      });
      if (res.data?.success && res.data?.data) {
        const { capsule, dashboard: nextDash } = res.data.data;
        if (nextDash) applyDashboardPayload(nextDash);
        if (capsule) {
          triggerApiRefreshToast({
            isCapsuleReleaseAlert: true,
            capsule,
          });
        }
      }
    } catch (err) {
      alert(err.response?.data?.error || 'Erro ao simular aviso de estreia no Lab.');
    } finally {
      setLabBusy(false);
    }
  };

  const handleLabResetReleaseAlerts = async () => {
    setLabBusy(true);
    try {
      const res = await axios.post(`${API_BASE_URL}/future-capsules/lab/release-alert/reset`);
      if (res.data?.success && res.data?.data?.dashboard) {
        applyDashboardPayload(res.data.data.dashboard);
      }
    } catch (err) {
      alert(err.response?.data?.error || 'Erro ao resetar avisos de estreia.');
    } finally {
      setLabBusy(false);
    }
  };

  const handleReleaseAlertAction = async (
    capsuleId,
    action,
    days = 7,
    alertKind = 'premiere'
  ) => {
    try {
      const res = await axios.post(`${API_BASE_URL}/future-capsules/${capsuleId}/release-alert`, {
        action,
        days,
        alertKind,
        includeLab: showLabTools,
      });
      if (res.data?.success && res.data?.data?.dashboard) {
        applyDashboardPayload(res.data.data.dashboard);
      }
    } catch (err) {
      alert(err.response?.data?.error || 'Erro ao atualizar notificação da cápsula.');
    }
  };

  const handleToggleNotifyOnDigital = async (capsule) => {
    if (!capsule?.id) return;
    try {
      const res = await axios.patch(
        `${API_BASE_URL}/future-capsules/${capsule.id}/notify-digital`,
        {
          enabled: !capsule.notifyOnDigital,
          includeLab: showLabTools,
        }
      );
      if (res.data?.success && res.data?.data?.dashboard) {
        applyDashboardPayload(res.data.data.dashboard);
      }
    } catch (err) {
      alert(err.response?.data?.error || 'Erro ao alternar alerta de streaming/digital.');
    }
  };

  const handleConfirmLinkTmdb = async (tmdbItem) => {
    if (!linkingCapsule || !tmdbItem?.tmdbId) return;
    setLinkSaving(true);
    try {
      const res = await axios.patch(
        `${API_BASE_URL}/future-capsules/${linkingCapsule.id}/link-tmdb`,
        {
          tmdbId: tmdbItem.tmdbId,
          originalTitle: tmdbItem.originalTitle,
          releaseYear: tmdbItem.releaseYear,
          releaseDate: tmdbItem.releaseDate,
          posterUrl: tmdbItem.posterUrl,
          includeLab: showLabTools,
        }
      );
      if (res.data?.success && res.data?.data?.dashboard) {
        applyDashboardPayload(res.data.data.dashboard);
        setLinkingCapsule(null);
      }
    } catch (err) {
      alert(err.response?.data?.error || 'Erro ao vincular filme no TMDB.');
    } finally {
      setLinkSaving(false);
    }
  };

  const handleSpinRoulette = () => {
    if (sealed.length === 0) return;
    const picked = sealed[Math.floor(Math.random() * sealed.length)];
    setRoulettePick(picked);
    setViewTab('vault');
  };

  const syncSummary = dashboard?.syncSummary || {
    syncedCount: 0,
    paradoxCount: 0,
    totalRevealed: 0,
    syncRate: 0,
  };
  const vaultTiming = dashboard?.vaultTiming || {
    avgWaitDays: 0,
    longestWaitDays: 0,
    longestWaitTitle: null,
  };
  const chronicleProfile = dashboard?.chronicleProfile || {
    icon: '🔮',
    title: 'Cofre Recém-Aberto',
    subtitle: '',
  };
  const belts = dashboard?.belts || [];
  const biasStats = dashboard?.biasStats || {};

  if (loading && !dashboard) {
    return (
      <div className="rounded-3xl border border-fuchsia-500/30 bg-zinc-950/90 p-12 flex flex-col items-center justify-center gap-3">
        <RefreshCw className="w-7 h-7 text-fuchsia-400 animate-spin" />
        <span className="text-xs font-mono uppercase tracking-widest text-zinc-400">
          Abrindo Cofre da Cápsula do Futuro...
        </span>
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-5">
      {errorMsg && (
        <div className="rounded-2xl border border-rose-500/50 bg-rose-500/15 px-4 py-3 text-xs font-bold text-rose-200">
          {errorMsg}
        </div>
      )}

      {/* HUD Arcade Superior */}
      <section className="relative overflow-hidden rounded-3xl border border-fuchsia-500/35 bg-gradient-to-br from-[#180828] via-zinc-950 to-[#0c1222] p-4 sm:p-6 shadow-2xl">
        <div className="pointer-events-none absolute -top-24 -right-24 w-72 h-72 rounded-full bg-fuchsia-500/12 blur-3xl" />
        <div className="pointer-events-none absolute -bottom-24 -left-24 w-72 h-72 rounded-full bg-cyan-500/10 blur-3xl" />

        <div className="relative z-10 flex flex-col gap-4">
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
            <div className="flex flex-col gap-1.5">
              <div className="inline-flex items-center gap-2 self-start px-3 py-1 rounded-full border border-fuchsia-400/40 bg-fuchsia-500/15 text-[10px] font-black uppercase tracking-widest text-fuchsia-200">
                <span>🔮 Watchlist Profética • Sigilo Absoluto</span>
              </div>
              <h2 className="text-2xl sm:text-3xl font-black tracking-tight text-white flex flex-wrap items-center gap-2.5">
                <span>Cápsula do Futuro</span>
                <span className="px-2.5 py-0.5 rounded-xl bg-zinc-900/90 border border-white/10 text-xs font-bold text-amber-300">
                  {chronicleProfile.icon} {chronicleProfile.title}
                </span>
              </h2>
              <p className="text-xs text-zinc-400 max-w-2xl">
                {chronicleProfile.subtitle ||
                  'Chute sua nota, a média da crítica, Cinema/Casa, 8 tags, marcos e um bilhete às cegas. Sem espiar até cadastrar o filme real!'}
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => setIsFormOpen(true)}
                className="px-4 py-2.5 rounded-xl bg-gradient-to-r from-fuchsia-500 via-purple-500 to-amber-500 hover:brightness-110 text-white text-xs font-black uppercase tracking-wider shadow-lg shadow-fuchsia-500/20 inline-flex items-center gap-1.5 cursor-pointer"
              >
                <Plus className="w-4 h-4 stroke-[2.5]" />
                <span>Selar Novo Filme</span>
              </button>

              <button
                type="button"
                onClick={() => setIsBatchOpen(true)}
                title="Preencha vários filmes em planilha rápida na tela ou cole em bloco sem baixar Excel"
                className="px-3.5 py-2.5 rounded-xl border border-amber-400/50 bg-amber-500/15 hover:bg-amber-500/25 text-amber-100 text-xs font-black uppercase tracking-wider inline-flex items-center gap-1.5 cursor-pointer"
              >
                <Table2 className="w-4 h-4" />
                <span>Selar em Lote</span>
              </button>

              <button
                type="button"
                disabled={sealed.length === 0}
                onClick={handleSpinRoulette}
                className="px-3.5 py-2.5 rounded-xl border border-cyan-400/45 bg-cyan-500/15 hover:bg-cyan-500/25 disabled:opacity-40 text-cyan-100 text-xs font-black uppercase tracking-wider inline-flex items-center gap-1.5 cursor-pointer"
              >
                <Dices className="w-4 h-4" />
                <span>Roleta do Cofre</span>
              </button>

              <button
                type="button"
                disabled={dateRefreshJob?.status === 'running' || sealed.length === 0}
                onClick={handleStartCapsuleDatesRefresh}
                title="Consulta o TMDB para atualizar as datas de lançamento dos filmes lacrados (sem revelar notas ou sinopses)"
                className="px-3.5 py-2.5 rounded-xl border border-cyan-500/40 hover:border-cyan-400/70 bg-cyan-500/12 hover:bg-cyan-500/22 disabled:opacity-50 text-cyan-200 text-xs font-black uppercase tracking-wider inline-flex items-center gap-1.5 cursor-pointer"
              >
                <RefreshCw className={`w-4 h-4 ${dateRefreshJob?.status === 'running' ? 'animate-spin' : ''}`} />
                <span>
                  {dateRefreshJob?.status === 'running'
                    ? `Atualizando (${dateRefreshJob.processed}/${dateRefreshJob.total})...`
                    : 'Atualizar Datas (API)'}
                </span>
              </button>

              {showLabTools && (
                <button
                  type="button"
                  onClick={() => setLabOpen((v) => !v)}
                  title="Laboratório liberado com Alt+L (clique para recolher/expandir)"
                  className={`px-3.5 py-2.5 rounded-xl border text-xs font-black uppercase tracking-wider inline-flex items-center gap-1.5 cursor-pointer ${
                    labOpen
                      ? 'border-fuchsia-300/70 bg-fuchsia-500/20 text-fuchsia-100'
                      : 'border-zinc-700 bg-zinc-900/80 text-zinc-300 hover:text-white'
                  }`}
                >
                  <FlaskConical className="w-4 h-4" />
                  <span>Laboratório (Alt+L)</span>
                </button>
              )}
            </div>
          </div>

          {/* Balanço de Sintonia + Paciência Temporal + Precisão + Cofre */}
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 pt-2 border-t border-white/10">
            <div className="rounded-2xl border border-white/10 bg-black/50 p-3 flex flex-col justify-between gap-1.5">
              <span className="text-[10px] font-black uppercase tracking-widest text-zinc-400 flex items-center gap-1.5">
                <Swords className="w-3.5 h-3.5 text-fuchsia-300" />
                <span>Saldo de Previsões</span>
              </span>
              <div className="flex items-baseline gap-2 flex-wrap">
                <span className="text-xl font-mono font-black text-emerald-300">
                  {syncSummary.syncedCount} Positivas
                </span>
                <span className="text-xs font-black text-zinc-500">•</span>
                <span className="text-base font-mono font-black text-rose-300">
                  {syncSummary.paradoxCount} Abaixo de 60%
                </span>
              </div>
              <div className="text-[10px] text-zinc-500">
                Estrelas amarelas/coloridas (60%+) • {syncSummary.syncRate}% de acerto
              </div>
            </div>

            <div className="rounded-2xl border border-amber-400/25 bg-black/50 p-3 flex flex-col justify-between gap-1.5">
              <span className="text-[10px] font-black uppercase tracking-widest text-amber-300 flex items-center gap-1.5">
                <Clock className="w-3.5 h-3.5" />
                <span>Espera no Cofre</span>
              </span>
              <div className="flex items-baseline gap-2.5">
                <span className="text-2xl font-mono font-black text-white">
                  {vaultTiming.avgWaitDays}d
                </span>
                <span className="text-[11px] font-mono text-amber-300">
                  Maior: {vaultTiming.longestWaitDays}d
                </span>
              </div>
              <div className="text-[10px] text-zinc-400 truncate">
                {vaultTiming.longestWaitTitle
                  ? `Mais longa: ${vaultTiming.longestWaitTitle}`
                  : 'Tempo entre selar e assistir (sem pontos)'}
              </div>
            </div>

            <div className="rounded-2xl border border-cyan-400/25 bg-black/50 p-3 flex flex-col justify-between gap-1.5">
              <span className="text-[10px] font-black uppercase tracking-widest text-cyan-300 flex items-center gap-1.5">
                <Sparkles className="w-3.5 h-3.5" />
                <span>Precisão Global</span>
              </span>
              <div className="text-2xl font-mono font-black text-white">
                {biasStats.totalRevealed > 0 ? `${biasStats.avgAccuracy}%` : '—'}
              </div>
              <div className="text-[10px] text-zinc-400 truncate">
                {biasStats.biasProfile?.icon} {biasStats.biasProfile?.label || 'Aguardando revelações'}
              </div>
            </div>

            <div className="rounded-2xl border border-purple-400/25 bg-black/50 p-3 flex flex-col justify-between gap-1.5">
              <span className="text-[10px] font-black uppercase tracking-widest text-purple-300 flex items-center gap-1.5">
                <Lock className="w-3.5 h-3.5" />
                <span>Cofre &amp; Arquivo</span>
              </span>
              <div className="flex items-center gap-3 text-sm font-mono font-black">
                <span className="text-zinc-200">🔒 {sealed.length}</span>
                <span className="text-fuchsia-300">🔓 {readyToReveal.length}</span>
                <span className="text-emerald-300">🎞️ {revealed.length}</span>
              </div>
              <div className="text-[10px] text-zinc-500">
                Lacrado • Pronto • Revelado
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* BARRA AO VIVO: ATUALIZAÇÃO DE DATAS TMDB */}
      {dateRefreshJob?.status === 'running' && (
        <div className="rounded-2xl border border-cyan-500/35 bg-zinc-900/90 p-4 flex flex-col gap-2.5 shadow-xl">
          <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
            <div className="flex items-center gap-2 font-bold text-cyan-300">
              <RefreshCw className="w-4 h-4 animate-spin shrink-0" />
              <span>
                Sincronizando datas de lançamento das cápsulas no TMDB...{' '}
                <span className="text-zinc-200 font-mono">
                  ({dateRefreshJob.processed}/{dateRefreshJob.total})
                </span>
              </span>
            </div>
            <div className="flex items-center gap-3">
              {dateRefreshJob.updatedCount > 0 && (
                <span className="text-[11px] font-bold text-emerald-400">
                  {dateRefreshJob.updatedCount} atualizada{dateRefreshJob.updatedCount === 1 ? '' : 's'}
                </span>
              )}
              <button
                type="button"
                onClick={handleCancelCapsuleDatesRefresh}
                className="text-[11px] font-bold uppercase tracking-wider text-rose-400 hover:text-rose-300 bg-rose-500/10 border border-rose-500/30 px-2.5 py-1 rounded-lg transition-colors cursor-pointer"
              >
                Cancelar
              </button>
            </div>
          </div>
          <div className="w-full h-2 bg-zinc-950 rounded-full overflow-hidden border border-zinc-800">
            <div
              className="h-full bg-gradient-to-r from-cyan-500 to-fuchsia-400 transition-all duration-300"
              style={{
                width: `${
                  dateRefreshJob.total > 0
                    ? Math.min(100, Math.round((dateRefreshJob.processed / dateRefreshJob.total) * 100))
                    : 0
                }%`,
              }}
            />
          </div>
          {dateRefreshJob.currentTitle && (
            <span className="text-[10px] font-mono text-zinc-400 truncate">
              Verificando agora: {dateRefreshJob.currentTitle}
            </span>
          )}
        </div>
      )}

      {/* RELATÓRIO DA ÚLTIMA SINCRONIZAÇÃO DE DATAS TMDB (IGUAL ÁLBUM DA FAMA / CATÁLOGO) */}
      {lastDateRefreshReport && (
        <div className="rounded-2xl border border-fuchsia-500/35 bg-fuchsia-950/20 p-3.5 flex flex-col gap-2 shadow-lg">
          <div className="flex items-start justify-between gap-2 flex-wrap">
            <div>
              <p className="text-xs font-black text-fuchsia-200 flex items-center gap-1.5">
                <Calendar className="w-3.5 h-3.5 text-fuchsia-300" />
                <span>Relatório da Sincronização de Lançamentos (TMDB API)</span>
              </p>
              <p className="text-[11px] text-zinc-300 mt-0.5">
                {lastDateRefreshReport.processed} verificada(s) •{' '}
                <span className="text-emerald-400 font-bold">
                  {lastDateRefreshReport.updatedCount} atualizada(s)
                </span>{' '}
                •{' '}
                <span className="text-zinc-400">
                  {lastDateRefreshReport.unchangedCount} sem alteração
                </span>
                {lastDateRefreshReport.errorCount > 0 && (
                  <span className="text-rose-400 font-bold">
                    {' '}
                    • {lastDateRefreshReport.errorCount} erro(s)
                  </span>
                )}
              </p>
            </div>
            <button
              type="button"
              onClick={() => setLastDateRefreshReport(null)}
              className="text-zinc-400 hover:text-white p-1 rounded-lg hover:bg-zinc-800/70 transition-colors cursor-pointer"
              title="Fechar relatório"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          {Array.isArray(lastDateRefreshReport.updatedCapsules) &&
          lastDateRefreshReport.updatedCapsules.length > 0 ? (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-2 max-h-56 overflow-y-auto pr-1">
              {lastDateRefreshReport.updatedCapsules.map((item) => {
                const fmtD = (d) =>
                  d && /^\d{4}-\d{2}-\d{2}/.test(d) ? d.slice(0, 10).split('-').reverse().join('/') : 'Sem data';
                const eraText = (e) =>
                  e === 'past' ? 'Passado' : e === 'present' ? 'Presente' : 'Futuro';
                return (
                  <div
                    key={item.capsuleId}
                    className="rounded-xl bg-zinc-900/85 border border-zinc-800 p-2.5 flex flex-col gap-1 text-[11px]"
                  >
                    <span className="font-black text-amber-300 truncate">🔮 {item.title}</span>
                    {item.changes?.releaseDate?.changed && (
                      <div className="flex items-center justify-between gap-2 font-mono text-[10.5px]">
                        <span className="text-zinc-400">Data:</span>
                        <span className="text-emerald-300 font-bold">
                          {fmtD(item.changes.releaseDate.before)} <span className="text-amber-400">➔</span>{' '}
                          {fmtD(item.changes.releaseDate.after)}
                        </span>
                      </div>
                    )}
                    {item.changes?.era?.changed && (
                      <div className="flex items-center justify-between gap-2 font-mono text-[10.5px]">
                        <span className="text-zinc-400">Ala:</span>
                        <span className="text-fuchsia-300 font-bold">
                          {eraText(item.changes.era.before)} <span className="text-amber-400">➔</span>{' '}
                          {eraText(item.changes.era.after)}
                        </span>
                      </div>
                    )}
                    {item.changes?.releaseYear?.changed && !item.changes?.releaseDate?.changed && (
                      <div className="flex items-center justify-between gap-2 font-mono text-[10.5px]">
                        <span className="text-zinc-400">Ano:</span>
                        <span className="text-emerald-300 font-bold">
                          {item.changes.releaseYear.before || 'N/A'} <span className="text-amber-400">➔</span>{' '}
                          {item.changes.releaseYear.after}
                        </span>
                      </div>
                    )}
                    {item.changes?.availability?.changed && (
                      <div className="flex items-center justify-between gap-2 font-mono text-[10.5px]">
                        <span className="text-zinc-400">Canal:</span>
                        <span className="text-emerald-300 font-bold truncate">
                          {item.changes.availability.before || 'N/A'}{' '}
                          <span className="text-amber-400">➔</span>{' '}
                          {item.changes.availability.after}
                        </span>
                      </div>
                    )}
                    {item.changes?.posterAdded && (
                      <span className="text-[10px] font-bold text-cyan-300">📸 Pôster oficial carregado</span>
                    )}
                    {item.changes?.tmdbLinked && (
                      <span className="text-[10px] font-bold text-cyan-300">
                        🔗 Vínculo TMDB (#{item.tmdbId})
                      </span>
                    )}
                  </div>
                );
              })}
            </div>
          ) : (
            <p className="text-[11px] text-zinc-400">
              Nenhuma mudança de data detectada — todas as cápsulas lacradas já estão sincronizadas com o TMDB.
            </p>
          )}
        </div>
      )}

      {/* PAINEL LABORATÓRIO */}
      {showLabTools && labOpen && (
        <section className="rounded-3xl border border-cyan-400/35 bg-gradient-to-br from-cyan-950/25 via-zinc-950 to-zinc-950 p-4 sm:p-5 flex flex-col gap-4 shadow-xl">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <FlaskConical className="w-4 h-4 text-cyan-300" />
              <h3 className="text-xs sm:text-sm font-black uppercase tracking-wider text-cyan-200">
                Laboratório da Cápsula (Liberado para Testes)
              </h3>
              {Number(dashboard?.labCount || 0) > 0 && (
                <span className="px-2 py-0.5 rounded-full bg-cyan-500/20 border border-cyan-400/40 text-[10px] font-mono text-cyan-200">
                  {dashboard.labCount} item(ns) Lab
                </span>
              )}
            </div>

            {(Number(dashboard?.labCount || 0) > 0 || releaseAlerts.length > 0) && (
              <button
                type="button"
                disabled={labBusy}
                onClick={handleClearLab}
                className="px-3 py-1.5 rounded-xl bg-rose-500/15 hover:bg-rose-500/25 border border-rose-400/45 text-[10.5px] font-black uppercase tracking-wider text-rose-200 inline-flex items-center gap-1.5 cursor-pointer"
              >
                <Trash2 className="w-3.5 h-3.5" />
                <span>Limpar Itens Lab</span>
              </button>
            )}
          </div>

          {/* Simulador de Notificação #1: Estreia Liberada! */}
          <div className="rounded-2xl border border-emerald-400/35 bg-emerald-950/20 p-3 flex flex-wrap items-center justify-between gap-2.5">
            <div className="flex flex-col gap-0.5">
              <span className="text-[11px] font-black uppercase tracking-wider text-emerald-300">
                🎟️ Teste de Notificação #1 — &quot;Estreia Liberada! O Futuro Chegou&quot;
              </span>
              <span className="text-[10.5px] text-zinc-400">
                Teste o aviso criativo em tela, no Toast flutuante, no Radar do Saguão e os botões de 7d Soneca / Dispensar.
              </span>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                disabled={labBusy}
                onClick={() => handleLabSimulateReleaseAlert(null, 'premiere')}
                className="px-3 py-1.5 rounded-xl border border-emerald-400/55 bg-emerald-500/20 hover:bg-emerald-500/30 text-[11px] font-black text-emerald-100 cursor-pointer"
              >
                🎟️ Criar Estreia Hoje (Lab)
              </button>
              <button
                type="button"
                disabled={labBusy}
                onClick={() => handleLabSimulateReleaseAlert(null, 'digital_arrival')}
                className="px-3 py-1.5 rounded-xl border border-sky-400/55 bg-sky-500/20 hover:bg-sky-500/30 text-[11px] font-black text-sky-100 cursor-pointer"
              >
                📺 Simular Chegada no Streaming (Lab)
              </button>
              {sealed.length > 0 && (
                <>
                  <button
                    type="button"
                    disabled={labBusy || !labTargetId}
                    onClick={() => handleLabSimulateReleaseAlert(labTargetId, 'premiere')}
                    title="Ativa uma prévia da notificação na cápsula selecionada abaixo sem alterar a data real dela"
                    className="px-3 py-1.5 rounded-xl border border-cyan-400/45 bg-cyan-500/15 hover:bg-cyan-500/25 text-[11px] font-bold text-cyan-100 cursor-pointer"
                  >
                    🔔 Aviso Estreia na Selecionada
                  </button>
                  <button
                    type="button"
                    disabled={labBusy || !labTargetId}
                    onClick={() => handleLabSimulateReleaseAlert(labTargetId, 'digital_arrival')}
                    title="Ativa uma prévia de chegada no Streaming/Digital na cápsula selecionada abaixo"
                    className="px-3 py-1.5 rounded-xl border border-purple-400/45 bg-purple-500/15 hover:bg-purple-500/25 text-[11px] font-bold text-purple-100 cursor-pointer"
                  >
                    📺 Aviso Streaming na Selecionada
                  </button>
                </>
              )}
              <button
                type="button"
                disabled={labBusy}
                onClick={handleLabResetReleaseAlerts}
                className="px-2.5 py-1.5 rounded-xl border border-zinc-700 bg-zinc-900 hover:bg-zinc-800 text-[11px] font-bold text-zinc-300 cursor-pointer"
              >
                🔄 Resetar Dispensadas/Sonecas
              </button>
            </div>
          </div>

          {/* Geradores & Simulador Lab */}
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              disabled={labBusy}
              onClick={() => handleLabSimulate('eclipse')}
              className="px-3 py-1.5 rounded-xl border border-amber-400/45 bg-amber-500/15 hover:bg-amber-500/25 text-xs font-bold text-amber-100 cursor-pointer"
            >
              🌟 Simular 90%+ (Estrelas Coloridas)
            </button>
            <button
              type="button"
              disabled={labBusy}
              onClick={() => handleLabSimulate('paradox')}
              className="px-3 py-1.5 rounded-xl border border-rose-400/45 bg-rose-500/15 hover:bg-rose-500/25 text-xs font-bold text-rose-100 cursor-pointer"
            >
              🖤 Simular ≤25% (Estrelas Pretas)
            </button>
            <button
              type="button"
              disabled={labBusy}
              onClick={() => handleLabSimulate('twist')}
              className="px-3 py-1.5 rounded-xl border border-purple-400/45 bg-purple-500/15 hover:bg-purple-500/25 text-xs font-bold text-purple-100 cursor-pointer"
            >
              ⚡ Gerar &amp; Simular Reviravolta
            </button>
            <button
              type="button"
              disabled={labBusy}
              onClick={() => handleLabSimulate('random')}
              className="px-3 py-1.5 rounded-xl border border-cyan-400/45 bg-cyan-500/15 hover:bg-cyan-500/25 text-xs font-bold text-cyan-100 cursor-pointer"
            >
              🎲 Gerar &amp; Simular Aleatório
            </button>
          </div>

          {sealed.length > 0 && (
            <div className="pt-3 border-t border-white/10 flex flex-col gap-2.5">
              <div className="flex flex-wrap items-center gap-2">
                <span className="text-[11px] font-bold text-zinc-300">Simular match em cápsula lacrada:</span>
                <select
                  value={labTargetId}
                  onChange={(e) => setLabTargetId(e.target.value)}
                  className="bg-zinc-900 border border-zinc-700 rounded-xl px-2.5 py-1 text-xs text-zinc-100 outline-none"
                >
                  {sealed.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.title} {c.isLab ? '(Lab)' : ''}
                    </option>
                  ))}
                </select>
                <button
                  type="button"
                  disabled={labBusy || !labTargetId}
                  onClick={() => handleLabSimulate('eclipse', labTargetId)}
                  className="px-2.5 py-1 rounded-lg bg-amber-500/20 border border-amber-400/45 text-[11px] font-bold text-amber-200 cursor-pointer"
                >
                  Como Eclipse
                </button>
                <button
                  type="button"
                  disabled={labBusy || !labTargetId}
                  onClick={() => handleLabSimulate('paradox', labTargetId)}
                  className="px-2.5 py-1 rounded-lg bg-rose-500/20 border border-rose-400/45 text-[11px] font-bold text-rose-200 cursor-pointer"
                >
                  Como Paradoxo
                </button>
                <button
                  type="button"
                  disabled={labBusy || !labTargetId}
                  onClick={() => handleLabSimulate('random', labTargetId)}
                  className="px-2.5 py-1 rounded-lg bg-cyan-500/20 border border-cyan-400/45 text-[11px] font-bold text-cyan-200 cursor-pointer"
                >
                  Aleatório
                </button>
                <button
                  type="button"
                  onClick={() => setLabCustomOpen((v) => !v)}
                  className="px-2.5 py-1 rounded-lg bg-zinc-900 border border-zinc-700 text-[11px] font-bold text-zinc-300 hover:text-white cursor-pointer"
                >
                  {labCustomOpen ? 'Fechar Custom' : '⚙️ Valores Customizados'}
                </button>
              </div>

              {labCustomOpen && (
                <div className="rounded-2xl border border-white/10 bg-black/50 p-3 flex flex-col gap-3">
                  <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-7 gap-2 text-[11px]">
                    <label className="flex flex-col gap-1">
                      <span className="text-zinc-400 font-bold">Nota Real</span>
                      <input
                        type="text"
                        value={labCustom.userRating}
                        onChange={(e) => setLabCustom((p) => ({ ...p, userRating: e.target.value }))}
                        className="bg-zinc-900 border border-zinc-700 rounded-lg px-2 py-1 text-white font-mono"
                      />
                    </label>
                    <label className="flex flex-col gap-1">
                      <span className="text-zinc-400 font-bold">Crítica Média %</span>
                      <input
                        type="number"
                        min={0}
                        max={100}
                        value={labCustom.criticAvg}
                        onChange={(e) => setLabCustom((p) => ({ ...p, criticAvg: e.target.value }))}
                        className="bg-zinc-900 border border-zinc-700 rounded-lg px-2 py-1 text-white font-mono"
                      />
                    </label>
                    <label className="flex flex-col gap-1">
                      <span className="text-zinc-400 font-bold">Troféus</span>
                      <input
                        type="number"
                        min={0}
                        value={labCustom.trophiesCount}
                        onChange={(e) => setLabCustom((p) => ({ ...p, trophiesCount: e.target.value }))}
                        className="bg-zinc-900 border border-zinc-700 rounded-lg px-2 py-1 text-white font-mono"
                      />
                    </label>
                    <label className="flex flex-col gap-1">
                      <span className="text-zinc-400 font-bold">Álbum</span>
                      <input
                        type="number"
                        min={0}
                        value={labCustom.albumCount}
                        onChange={(e) => setLabCustom((p) => ({ ...p, albumCount: e.target.value }))}
                        className="bg-zinc-900 border border-zinc-700 rounded-lg px-2 py-1 text-white font-mono"
                      />
                    </label>
                    <label className="flex flex-col gap-1">
                      <span className="text-zinc-400 font-bold">Dias no Cofre</span>
                      <input
                        type="number"
                        min={0}
                        value={labCustom.daysWaited}
                        onChange={(e) => setLabCustom((p) => ({ ...p, daysWaited: e.target.value }))}
                        className="bg-zinc-900 border border-zinc-700 rounded-lg px-2 py-1 text-white font-mono"
                      />
                    </label>
                    <label className="flex flex-col gap-1">
                      <span className="text-zinc-400 font-bold">Dias pós-estreia</span>
                      <input
                        type="number"
                        value={labCustom.daysSinceRelease}
                        onChange={(e) => setLabCustom((p) => ({ ...p, daysSinceRelease: e.target.value }))}
                        className="bg-zinc-900 border border-zinc-700 rounded-lg px-2 py-1 text-white font-mono"
                      />
                    </label>
                    <label className="flex items-center gap-1.5 pt-4 font-bold text-amber-200 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={labCustom.isCinema}
                        onChange={(e) => setLabCustom((p) => ({ ...p, isCinema: e.target.checked }))}
                        className="accent-amber-400"
                      />
                      <span>🎟️ Cinema</span>
                    </label>
                  </div>

                  {/* Atalhos para testar frases da Ponte Temporal */}
                  <div className="flex flex-wrap items-center gap-1.5 text-[10px]">
                    <span className="text-cyan-300 font-bold">Ponte Temporal rápida:</span>
                    {[
                      { label: 'Estreia (3d)', days: 3 },
                      { label: 'Saiu do Forno (28d)', days: 28 },
                      { label: '1 Ano (370d)', days: 370 },
                      { label: '15 Anos', days: 5475 },
                      { label: '25 Anos', days: 9125 },
                    ].map((p) => (
                      <button
                        key={p.label}
                        type="button"
                        onClick={() => setLabCustom((prev) => ({ ...prev, daysSinceRelease: p.days }))}
                        className="px-2 py-0.5 rounded bg-cyan-500/15 border border-cyan-400/35 text-cyan-200 cursor-pointer"
                      >
                        {p.label}
                      </button>
                    ))}
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex flex-wrap gap-1.5">
                      {PERSONAL_CAPSULE_TAGS_META.map((t) => {
                        const active = labCustom.personalTags.includes(t.name);
                        return (
                          <button
                            key={t.name}
                            type="button"
                            onClick={() =>
                              setLabCustom((p) => ({
                                ...p,
                                personalTags: active
                                  ? p.personalTags.filter((x) => x !== t.name)
                                  : [...p.personalTags, t.name],
                              }))
                            }
                            className={`px-2 py-0.5 rounded-lg border text-[10px] font-bold cursor-pointer ${
                              active
                                ? 'border-amber-400 bg-amber-500/20 text-amber-100'
                                : 'border-zinc-800 bg-zinc-900 text-zinc-500'
                            }`}
                          >
                            {t.icon} {t.name}
                          </button>
                        );
                      })}
                    </div>

                    <button
                      type="button"
                      disabled={labBusy || !labTargetId}
                      onClick={() => handleLabSimulate('random', labTargetId, true)}
                      className="px-3.5 py-1.5 rounded-xl bg-cyan-500 hover:bg-cyan-400 text-slate-950 text-xs font-black uppercase tracking-wider cursor-pointer"
                    >
                      Aplicar Simulação Custom
                    </button>
                  </div>
                </div>
              )}
            </div>
          )}
        </section>
      )}

      {/* BANNER ROLETA DO COFRE */}
      {roulettePick && (
        <div className="rounded-2xl border border-cyan-400/55 bg-gradient-to-r from-cyan-950/60 via-zinc-950 to-purple-950/40 p-4 flex flex-wrap items-center justify-between gap-3 shadow-lg">
          <div className="flex items-center gap-3">
            <span className="text-2xl">🎲</span>
            <div>
              <div className="text-[10px] font-black uppercase tracking-widest text-cyan-300">
                Roleta do Cofre • Sugestão para Assistir Hoje
              </div>
              <div className="text-base font-black text-white">
                {roulettePick.title} {roulettePick.releaseYear ? `(${roulettePick.releaseYear})` : ''}
              </div>
            </div>
          </div>
          <div className="flex items-center gap-2">
            {onOpenAddMovieFromCapsule && (
              <button
                type="button"
                onClick={() => onOpenAddMovieFromCapsule(roulettePick)}
                className="px-3 py-1.5 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 text-xs font-black uppercase cursor-pointer"
              >
                🎬 Cadastrar Real
              </button>
            )}
            <button
              type="button"
              onClick={() => setRoulettePick(null)}
              className="px-2.5 py-1.5 rounded-xl border border-zinc-700 text-xs text-zinc-400 hover:text-white cursor-pointer"
            >
              Fechar
            </button>
          </div>
        </div>
      )}

      {/* NOTIFICAÇÃO #1: ESTREIA LIBERADA — O FUTURO CHEGOU */}
      {releaseAlerts.length > 0 && (
        <section className="rounded-3xl border-2 border-emerald-400/60 bg-gradient-to-r from-emerald-950/50 via-[#081915] to-amber-950/35 p-4 sm:p-5 flex flex-col gap-3.5 shadow-[0_0_38px_rgba(16,185,129,0.22)]">
          <div className="flex items-center justify-between gap-2 flex-wrap">
            <div className="flex items-center gap-2">
              <span className="w-2.5 h-2.5 rounded-full bg-emerald-400 animate-ping" />
              <h3 className="text-sm sm:text-base font-black uppercase tracking-wider text-emerald-100">
                🎟️ Estreia &amp; Streaming! O Futuro Chegou ({releaseAlerts.length})
              </h3>
              {releaseAlerts.some((c) => !c.isRealReleaseAlert) && (
                <span className="px-2 py-0.5 rounded-full border border-cyan-400/50 bg-cyan-500/20 text-[9.5px] font-black text-cyan-200">
                  🧪 INCLUI TESTE LAB
                </span>
              )}
            </div>
            <span className="text-[11px] text-emerald-200/80">
              Filmes que você selou no cofre e já chegaram nos cinemas ou streaming (zero spoiler da sua aposta!)
            </span>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
            {releaseAlerts.map((cap) => {
              const pUrl = resolveBackendAssetUrl(cap.posterUrl);
              const relInfo = formatCapsuleReleaseDatePt(cap.releaseDate, cap.releaseYear);
              const alertKind = cap.activeAlertKind || 'premiere';
              const isDigitalAlert = alertKind === 'digital_arrival';
              const isLabAlert =
                cap.isLab ||
                ((cap.labSimulatedAlert || cap.labSimulatedDigitalAlert) && !cap.isRealReleaseAlert);
              const availLabel =
                cap.availabilityAlertLabel || '🎉 Já está disponível para assistir!';
              const canOfferStreamingWatch =
                !isDigitalAlert && cap.releaseChannel === 'cinema' && !cap.notifyOnDigital;
              return (
                <div
                  key={cap.id}
                  className={`rounded-2xl border bg-black/70 p-3 flex items-stretch gap-3 shadow-lg ${
                    isDigitalAlert ? 'border-sky-400/55' : 'border-emerald-400/45'
                  }`}
                >
                  <SealedVaultLockVisual
                    posterUrl={pUrl}
                    title={cap.title}
                    size="sm"
                    sealState="sealed"
                    hideBottomLabel
                  />
                  <div className="min-w-0 flex-1 flex flex-col justify-between gap-1.5">
                    <div>
                      <div className="flex items-center gap-1.5">
                        <span className="text-[13px] font-black text-white truncate">{cap.title}</span>
                        {isLabAlert && (
                          <span className="px-1 py-0.2 rounded bg-cyan-500/20 border border-cyan-400/40 text-[8.5px] font-black text-cyan-200 shrink-0">
                            LAB
                          </span>
                        )}
                      </div>
                      <p
                        title={
                          Array.isArray(cap.watchProvidersBr) && cap.watchProvidersBr.length > 0
                            ? `Plataformas BR: ${cap.watchProvidersBr.join(', ')}`
                            : availLabel
                        }
                        className={`text-[11px] font-black mt-0.5 leading-snug ${
                          isDigitalAlert ? 'text-sky-300' : 'text-emerald-300'
                        }`}
                      >
                        {availLabel}
                      </p>
                      <p className="text-[10px] text-zinc-400 font-mono mt-0.5">
                        📅 {relInfo.label} • Selado há {cap.daysInVault}d
                      </p>
                    </div>

                    <div className="flex flex-wrap items-center gap-1.5 pt-1 border-t border-white/10">
                      {onOpenAddMovieFromCapsule && (
                        <button
                          type="button"
                          onClick={() => onOpenAddMovieFromCapsule(cap)}
                          className="px-2.5 py-1 rounded-lg bg-amber-500 hover:bg-amber-400 text-slate-950 text-[10px] font-black uppercase tracking-wider cursor-pointer"
                        >
                          🎬 Já Assisti
                        </button>
                      )}
                      {canOfferStreamingWatch && (
                        <button
                          type="button"
                          onClick={() =>
                            handleReleaseAlertAction(cap.id, 'watch_digital', 7, alertKind)
                          }
                          title="Dispensar aviso do cinema e me avisar quando chegar em Streaming / Digital"
                          className="px-2 py-1 rounded-lg border border-sky-400/45 bg-sky-500/15 hover:bg-sky-500/25 text-sky-200 text-[10px] font-bold cursor-pointer"
                        >
                          📺 Avisar no Streaming
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => handleReleaseAlertAction(cap.id, 'snooze', 7, alertKind)}
                        title="Ocultar aviso por 7 dias (Soneca)"
                        className="px-2 py-1 rounded-lg border border-cyan-400/40 bg-cyan-500/15 hover:bg-cyan-500/25 text-cyan-200 text-[10px] font-bold cursor-pointer"
                      >
                        ⏰ 7d Soneca
                      </button>
                      <button
                        type="button"
                        onClick={() => handleReleaseAlertAction(cap.id, 'dismiss', 7, alertKind)}
                        title="Dispensar notificação definitivamente"
                        className="px-2 py-1 rounded-lg border border-zinc-700 bg-zinc-900 hover:bg-zinc-800 text-zinc-300 text-[10px] font-bold cursor-pointer"
                      >
                        ✓ Dispensar
                      </button>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </section>
      )}

      {/* FAIXA PULSANTE: PRONTAS PARA ROMPER O SELO */}
      {readyToReveal.length > 0 && (
        <section className="rounded-3xl border-2 border-fuchsia-400/60 bg-gradient-to-r from-fuchsia-950/45 via-[#180a26] to-amber-950/30 p-4 sm:p-5 flex flex-col gap-3.5 shadow-[0_0_40px_rgba(217,70,239,0.2)]">
          <div className="flex items-center justify-between gap-2 flex-wrap">
            <div className="flex items-center gap-2">
              <span className="w-2.5 h-2.5 rounded-full bg-fuchsia-400 animate-ping" />
              <h3 className="text-sm sm:text-base font-black uppercase tracking-wider text-fuchsia-100">
                🔮 Prontas para Romper o Selo ({readyToReveal.length})
              </h3>
            </div>
            <span className="text-[11px] text-fuchsia-200/80">
              Filme já cadastrado — rompa o selo arcano e assista ao duelo valor a valor!
            </span>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
            {readyToReveal.map((cap) => {
              const pUrl = resolveBackendAssetUrl(cap.realSnapshot?.posterUrl || cap.posterUrl);
              return (
                <div
                  key={cap.id}
                  className="rounded-2xl border border-fuchsia-400/50 bg-black/65 p-3.5 flex items-center gap-3.5 shadow-lg"
                >
                  <SealedVaultLockVisual
                    posterUrl={pUrl}
                    title={cap.title}
                    size="sm"
                    sealState="ready"
                    hideBottomLabel
                  />

                  <div className="min-w-0 flex-1 flex flex-col gap-1.5">
                    <div className="flex items-center gap-1.5 flex-wrap">
                      <span className="text-sm font-black text-white truncate">{cap.title}</span>
                      {cap.isLab && (
                        <span className="px-1.5 py-0.2 rounded bg-cyan-500/20 border border-cyan-400/40 text-[9px] font-black text-cyan-200">
                          LAB
                        </span>
                      )}
                    </div>
                    <div className="text-[11px] text-zinc-400">
                      Selado há <strong className="text-zinc-200">{cap.daysInVault}</strong> dia(s) •{' '}
                      {cap.realSnapshot?.platform || 'Cadastrado'}
                    </div>
                    <div className="flex items-center gap-2 mt-1">
                      <button
                        type="button"
                        onClick={() => handleRevealCapsule(cap.id)}
                        className="flex-1 px-3 py-2 rounded-xl bg-gradient-to-r from-fuchsia-500 via-purple-500 to-amber-500 hover:brightness-110 text-white text-[11px] font-black uppercase tracking-wider inline-flex items-center justify-center gap-1.5 cursor-pointer shadow-[0_0_18px_rgba(217,70,239,0.45)]"
                      >
                        <Sparkles className="w-3.5 h-3.5" />
                        <span>Romper o Selo</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDeleteCapsule(cap.id)}
                        title="Excluir cápsula"
                        className="p-2 rounded-xl border border-zinc-800 text-zinc-500 hover:text-rose-300 hover:border-rose-500/40 cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </section>
      )}

      {/* SUB-ABAS DA CÁPSULA */}
      <div className="flex flex-wrap items-center gap-2 bg-zinc-900/70 p-1.5 rounded-2xl border border-white/10 self-start">
        <button
          type="button"
          onClick={() => setViewTab('vault')}
          className={`px-4 py-2 rounded-xl text-xs font-black uppercase tracking-wider transition cursor-pointer inline-flex items-center gap-2 ${
            viewTab === 'vault'
              ? 'bg-purple-500 text-white shadow-md shadow-purple-500/25'
              : 'text-zinc-400 hover:text-zinc-200'
          }`}
        >
          <Lock className="w-3.5 h-3.5" />
          <span>Cofre Lacrado ({sealed.length})</span>
        </button>
        <button
          type="button"
          onClick={() => setViewTab('archive')}
          className={`px-4 py-2 rounded-xl text-xs font-black uppercase tracking-wider transition cursor-pointer inline-flex items-center gap-2 ${
            viewTab === 'archive'
              ? 'bg-amber-500 text-slate-950 shadow-md shadow-amber-500/25'
              : 'text-zinc-400 hover:text-zinc-200'
          }`}
        >
          <Film className="w-3.5 h-3.5" />
          <span>Arquivos ({revealed.length})</span>
        </button>
        <button
          type="button"
          onClick={() => setViewTab('charts')}
          className={`px-4 py-2 rounded-xl text-xs font-black uppercase tracking-wider transition cursor-pointer inline-flex items-center gap-2 ${
            viewTab === 'charts'
              ? 'bg-cyan-400 text-slate-950 shadow-md shadow-cyan-400/25'
              : 'text-zinc-400 hover:text-zinc-200'
          }`}
        >
          <Activity className="w-3.5 h-3.5" />
          <span>Gráficos ({revealed.length})</span>
        </button>
      </div>

      {/* VISÃO 1: COFRE LACRADO (3 ALAS TEMPORAIS + 5 CARDS POR LINHA) */}
      {viewTab === 'vault' && (
        <section className="flex flex-col gap-4">
          {sealed.length === 0 ? (
            <div className="rounded-3xl border border-dashed border-zinc-800 bg-zinc-950/80 p-12 text-center flex flex-col items-center justify-center gap-3">
              <div className="text-4xl">🔮</div>
              <h3 className="text-lg font-black text-zinc-100">Nenhuma cápsula lacrada no cofre</h3>
              <p className="text-xs text-zinc-400 max-w-md">
                Adicione um filme futuro e faça sua aposta às cegas — depois que lacrar, não dá pra espiar até assistir e cadastrar o filme real!
              </p>
              <button
                type="button"
                onClick={() => setIsFormOpen(true)}
                className="mt-1 px-4 py-2 rounded-xl bg-fuchsia-500 hover:bg-fuchsia-400 text-white text-xs font-black uppercase tracking-wider cursor-pointer"
              >
                + Selar Primeira Cápsula
              </button>
            </div>
          ) : (
            <>
              {/* Barra Resumo das 3 Alas do Cofre */}
              <div className="flex flex-wrap items-center justify-between gap-2 px-1">
                <div className="flex flex-wrap items-center gap-2">
                  {vaultSections.map((sec) => (
                    <a
                      key={sec.id}
                      href={`#capsule-vault-${sec.id}`}
                      className={`px-3 py-1.5 rounded-xl border text-[11px] font-black inline-flex items-center gap-1.5 transition hover:brightness-110 ${sec.badgeCls}`}
                    >
                      <span>{sec.icon}</span>
                      <span>
                        {sec.id === 'past' ? 'Passado' : sec.id === 'present' ? 'Presente' : 'Futuro'}
                      </span>
                      <span className="font-mono opacity-85">({sec.items.length})</span>
                    </a>
                  ))}
                </div>
                <span className="text-[10.5px] font-mono text-zinc-500">
                  Classificação automática pela data de lançamento • 5 cofres por linha
                </span>
              </div>

              {vaultSections.map((sec) => (
                <div
                  key={sec.id}
                  id={`capsule-vault-${sec.id}`}
                  className={`rounded-3xl border p-3.5 sm:p-4 flex flex-col gap-3 shadow-xl scroll-mt-24 ${sec.wrapperCls}`}
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2.5 min-w-0">
                      <span className="text-xl shrink-0">{sec.icon}</span>
                      <div className="min-w-0">
                        <div className="flex items-center gap-2 flex-wrap">
                          <h3 className="text-sm sm:text-base font-black text-white tracking-tight">
                            {sec.title}
                          </h3>
                          <span
                            className={`px-2 py-0.5 rounded-full border text-[10px] font-mono font-black ${sec.badgeCls}`}
                          >
                            {sec.items.length}
                          </span>
                        </div>
                        <p className="text-[11px] text-zinc-400 leading-snug">{sec.desc}</p>
                      </div>
                    </div>

                    <span
                      className={`px-2.5 py-0.5 rounded-full border text-[9.5px] font-black uppercase tracking-widest shrink-0 ${sec.badgeCls}`}
                    >
                      {sec.kicker}
                    </span>
                  </div>

                  {sec.items.length === 0 ? (
                    <div className="rounded-xl border border-dashed border-white/10 bg-black/35 px-4 py-3 text-[11px] text-zinc-500 font-medium">
                      Nenhum filme nesta ala do cofre no momento.
                    </div>
                  ) : (
                    <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-5 gap-2.5">
                      {sec.items.map((cap) => {
                        const pUrl = resolveBackendAssetUrl(cap.posterUrl);
                        const relInfo = formatCapsuleReleaseDatePt(cap.releaseDate, cap.releaseYear);
                        const countdownText =
                          sec.id === 'future'
                            ? relInfo.hasExactDate
                              ? formatCapsuleFutureCountdown(cap.releaseDate)
                              : 'Aguardando data'
                            : 'Disponível p/ ver';
                        return (
                          <div
                            key={cap.id}
                            className={`rounded-2xl border p-2.5 flex items-stretch gap-2.5 shadow-lg transition-colors ${sec.cardCls}`}
                          >
                            <SealedVaultLockVisual
                              posterUrl={pUrl}
                              title={cap.title}
                              size="sm"
                              sealState="sealed"
                              hideBottomLabel
                            />

                            <div className="min-w-0 flex-1 flex flex-col justify-between gap-1">
                              <div>
                                <div className="flex items-center gap-1">
                                  <h4
                                    title={cap.title}
                                    className="text-[12px] font-black text-white leading-tight truncate"
                                  >
                                    {cap.title}
                                  </h4>
                                  {showLabTools && cap.isLab && (
                                    <span className="px-1 py-0.2 rounded bg-cyan-500/20 border border-cyan-400/40 text-[8px] font-black text-cyan-200 shrink-0">
                                      LAB
                                    </span>
                                  )}
                                </div>
                                <div className="text-[10px] font-mono leading-tight flex flex-col gap-0.5 mt-1">
                                  <span className={`inline-flex items-center gap-1 font-bold truncate ${sec.dateCls}`}>
                                    <Calendar className="w-2.5 h-2.5 shrink-0" />
                                    <span>{relInfo.label}</span>
                                  </span>
                                  <span className={`truncate text-[9.5px] ${sec.subCls}`}>
                                    {countdownText} • {cap.daysInVault}d cofre
                                  </span>
                                  {sec.id !== 'past' && cap.channelBadge && (
                                    <span
                                      title={
                                        Array.isArray(cap.watchProvidersBr) && cap.watchProvidersBr.length > 0
                                          ? `Disponível BR: ${cap.watchProvidersBr.join(', ')}`
                                          : cap.channelBadge
                                      }
                                      className={`truncate text-[9.5px] font-bold ${
                                        cap.channelBadge.startsWith('📺')
                                          ? 'text-sky-300'
                                          : 'text-amber-300'
                                      }`}
                                    >
                                      {cap.channelBadge}
                                    </span>
                                  )}
                                </div>
                              </div>

                              {/* Ações compactas (sem Espiar e sem Editar) */}
                              <div className="flex items-center justify-between gap-1 pt-1 border-t border-white/5">
                                {onOpenAddMovieFromCapsule ? (
                                  <button
                                    type="button"
                                    onClick={() => onOpenAddMovieFromCapsule(cap)}
                                    className="px-2 py-1 rounded-lg bg-amber-500 hover:bg-amber-400 text-slate-950 text-[9.5px] font-black uppercase tracking-wider cursor-pointer truncate"
                                  >
                                    🎬 Já Assisti
                                  </button>
                                ) : (
                                  <span className="text-[9.5px] text-zinc-500 truncate">Aguardando</span>
                                )}

                                <div className="flex items-center gap-1 shrink-0">
                                  {sec.id !== 'past' &&
                                    (cap.notifyOnDigital ||
                                      (cap.releaseChannel !== 'streaming' &&
                                        (!Array.isArray(cap.watchProvidersBr) ||
                                          cap.watchProvidersBr.length === 0))) && (
                                      <button
                                        type="button"
                                        onClick={() => handleToggleNotifyOnDigital(cap)}
                                        title={
                                          cap.notifyOnDigital
                                            ? 'Aviso de chegada no Streaming/Digital ATIVO — clique para desativar'
                                            : 'Avisar quando sair do cinema e chegar em Streaming / Digital'
                                        }
                                        className={`p-1 rounded-lg border cursor-pointer transition ${
                                          cap.notifyOnDigital
                                            ? 'border-sky-400/70 bg-sky-500/25 text-sky-200 shadow-[0_0_8px_rgba(56,189,248,0.3)]'
                                            : 'border-zinc-800 text-zinc-400 hover:text-sky-300 hover:border-sky-500/40'
                                        }`}
                                      >
                                        <Tv className="w-3 h-3" />
                                      </button>
                                    )}
                                  {!cap.tmdbId && (
                                    <button
                                      type="button"
                                      onClick={() => setLinkingCapsule(cap)}
                                      title="Vincular ficha no TMDB (Anti-Spoiler) caso tenha saído data/nome oficial"
                                      className="p-1 rounded-lg border border-purple-400/40 bg-purple-500/15 text-purple-200 hover:bg-purple-500/30 cursor-pointer"
                                    >
                                      <Link2 className="w-3 h-3" />
                                    </button>
                                  )}
                                  {showLabTools && (
                                    <button
                                      type="button"
                                      disabled={labBusy}
                                      onClick={() => handleLabSimulate('random', cap.id)}
                                      title="Simular match agora no Lab"
                                      className="p-1 rounded-lg border border-cyan-400/40 bg-cyan-500/15 text-cyan-200 hover:bg-cyan-500/25 cursor-pointer"
                                    >
                                      <FlaskConical className="w-3 h-3" />
                                    </button>
                                  )}
                                  <button
                                    type="button"
                                    onClick={() => handleDeleteCapsule(cap.id)}
                                    title="Remover cápsula"
                                    className="p-1 rounded-lg border border-zinc-800 text-zinc-400 hover:text-rose-300 hover:border-rose-500/40 cursor-pointer"
                                  >
                                    <Trash2 className="w-3 h-3" />
                                  </button>
                                </div>
                              </div>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>
              ))}
            </>
          )}
        </section>
      )}

      {/* VISÃO 2: ARQUIVOS — PÔSTERES COMPACTOS + ESTRELAS + NOTA PASSADO/REAL */}
      {viewTab === 'archive' && (
        <div className="flex flex-col gap-3.5">
          {/* Barra Superior: Filtros + Estrelas + Ordenação */}
          <div className="rounded-2xl border border-white/10 bg-zinc-950/75 p-3 flex flex-col gap-2.5">
            <div className="flex flex-wrap items-center justify-between gap-2.5">
              {/* Filtro por Estrelas (visual) */}
              <div className="flex flex-wrap items-center gap-1.5">
                {STAR_TIER_FILTERS.map((sf) => {
                  const active = archiveStarFilter === sf.id;
                  const count = starTierCounts[sf.id] ?? 0;
                  return (
                    <button
                      key={sf.id}
                      type="button"
                      title={sf.hint}
                      onClick={() => setArchiveStarFilter(sf.id)}
                      className={`h-8 px-2.5 rounded-full border text-[11px] font-bold transition cursor-pointer inline-flex items-center gap-1.5 ${
                        active
                          ? 'border-amber-300 bg-amber-500/20 text-amber-100 shadow-[0_0_12px_rgba(245,158,11,0.25)]'
                          : 'border-zinc-800 bg-zinc-900/70 text-zinc-400 hover:text-zinc-200 hover:border-zinc-700'
                      }`}
                    >
                      {sf.id === 'all' ? (
                        <span>Todas</span>
                      ) : sf.id === 'none' ? (
                        <span className="font-mono text-xs text-zinc-300">—</span>
                      ) : (
                        <CapsuleStarRating accuracy={sf.sampleAccuracy} size="sm" />
                      )}
                      <span className="font-mono text-[10px] opacity-80">({count})</span>
                    </button>
                  );
                })}
              </div>

              {/* Seletor de Ordenação (Padrão: Maior % e Estrela) */}
              <label className="inline-flex items-center gap-1.5 rounded-xl border border-white/15 bg-black/65 px-2.5 py-1.5 text-[11px] text-zinc-300">
                <ArrowUpDown className="w-3.5 h-3.5 text-amber-300 shrink-0" />
                <select
                  value={archiveSort}
                  onChange={(e) => setArchiveSort(e.target.value)}
                  aria-label="Ordenar arquivos"
                  className="bg-transparent text-[11px] font-bold text-white focus:outline-none cursor-pointer"
                >
                  {ARCHIVE_SORT_OPTIONS.map((opt) => (
                    <option key={opt.id} value={opt.id} className="bg-zinc-950 text-white">
                      {opt.label}
                    </option>
                  ))}
                </select>
              </label>
            </div>

            {/* Filtros de Atributo */}
            <div className="flex flex-wrap items-center gap-1.5 pt-2 border-t border-white/5">
              {ARCHIVE_FILTERS.map((f) => (
                <button
                  key={f.id}
                  type="button"
                  onClick={() => setArchiveFilter(f.id)}
                  className={`px-3 py-1 rounded-full border text-[10.5px] font-bold transition cursor-pointer ${
                    archiveFilter === f.id
                      ? 'border-cyan-300/70 bg-cyan-500/20 text-cyan-100'
                      : 'border-zinc-800 bg-zinc-900/60 text-zinc-400 hover:text-zinc-200'
                  }`}
                >
                  {f.label}
                </button>
              ))}
            </div>
          </div>

          {filteredRevealed.length === 0 ? (
            <div className="rounded-3xl border border-zinc-800 bg-zinc-950/80 p-10 text-center text-xs text-zinc-500">
              Nenhuma cápsula revelada corresponde a este filtro ainda.
            </div>
          ) : (
            <div className="grid grid-cols-3 sm:grid-cols-4 md:grid-cols-5 lg:grid-cols-6 xl:grid-cols-8 gap-3">
              {filteredRevealed.map((cap) => {
                const d = cap.duelResult;
                const pred = cap.predictions || {};
                const real = cap.realSnapshot || {};
                const pUrl = resolveBackendAssetUrl(real.posterUrl || cap.posterUrl);
                const pastNote = Number(d.userJudge?.predicted ?? pred.userRating ?? 0);
                const realNote = Number(d.userJudge?.real ?? real.userRating ?? 0);
                return (
                  <div
                    key={cap.id}
                    role="button"
                    tabIndex={0}
                    title={cap.title}
                    onClick={() => setSummaryCapsule(cap)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' || e.key === ' ') {
                        e.preventDefault();
                        setSummaryCapsule(cap);
                      }
                    }}
                    className="group relative rounded-xl border border-white/10 hover:border-amber-300/65 bg-zinc-950 overflow-hidden flex flex-col shadow-lg transition-all duration-300 hover:-translate-y-0.5 hover:shadow-[0_12px_28px_rgba(0,0,0,0.65)] cursor-pointer focus:outline-none focus:ring-2 focus:ring-amber-400/60"
                  >
                    {/* Ações discretas apenas no hover */}
                    <div className="opacity-0 group-hover:opacity-100 transition-opacity duration-200 absolute top-1.5 right-1.5 z-20 flex items-center gap-1">
                      {showLabTools && (
                        <button
                          type="button"
                          disabled={labBusy}
                          onClick={(e) => {
                            e.stopPropagation();
                            handleLabRewind(cap.id, 'ready_to_reveal');
                          }}
                          title="Rebobinar para 'Pronta para Revelar' (Lab)"
                          className="p-1 rounded-md border border-cyan-400/50 bg-black/80 text-cyan-200 hover:bg-cyan-500/30 cursor-pointer backdrop-blur-sm"
                        >
                          <RotateCcw className="w-3 h-3" />
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          handleDeleteCapsule(cap.id);
                        }}
                        title="Excluir registro"
                        className="p-1 rounded-md border border-white/15 bg-black/80 text-zinc-300 hover:text-rose-300 hover:border-rose-400/50 cursor-pointer backdrop-blur-sm"
                      >
                        <Trash2 className="w-3 h-3" />
                      </button>
                    </div>

                    {/* Pôster compacto */}
                    <div className="relative aspect-[2/3] w-full bg-zinc-900 overflow-hidden">
                      {pUrl ? (
                        <img
                          src={pUrl}
                          alt={cap.title}
                          className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
                        />
                      ) : (
                        <div className="w-full h-full flex items-center justify-center text-zinc-600">
                          <Film className="w-6 h-6" />
                        </div>
                      )}
                      <span className="absolute top-1.5 left-1.5 px-1.5 py-0.5 rounded-md border border-white/15 bg-black/80 backdrop-blur-sm text-[10px] font-mono font-black text-amber-300 shadow">
                        {d.accuracy}%
                      </span>
                    </div>

                    {/* Estrelas + Nota do Passado e Nota Real */}
                    <div className="px-1.5 py-1.5 border-t border-white/10 bg-black/85 flex flex-col items-center gap-1">
                      <div className="h-4 flex items-center justify-center">
                        <CapsuleStarRating accuracy={d.accuracy} size="sm" />
                      </div>
                      <div className="w-full flex items-center justify-between text-[10px] font-mono font-black px-0.5">
                        <span className="text-fuchsia-300" title="Nota do Eu do Passado">
                          🔮 {pastNote.toFixed(2)}
                        </span>
                        <span className="text-zinc-600">➔</span>
                        <span className="text-emerald-300" title="Nota Real">
                          🎬 {realNote.toFixed(2)}
                        </span>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* VISÃO 3: GRÁFICOS — SISMÓGRAFO DE PREVISÃO + HALL DOS 6 CINTURÕES ABAIXO */}
      {viewTab === 'charts' && (
        <div className="flex flex-col gap-5">
          {revealed.length === 0 ? (
            <div className="rounded-3xl border border-dashed border-zinc-800 bg-zinc-950/80 p-12 text-center flex flex-col items-center justify-center gap-2">
              <Activity className="w-7 h-7 text-cyan-400/70" />
              <h3 className="text-sm sm:text-base font-black text-zinc-200">
                Nenhuma cápsula revelada para gerar gráficos ainda
              </h3>
              <p className="text-xs text-zinc-400 max-w-md">
                Revele uma cápsula no Cofre Lacrado para acompanhar o Sismógrafo de Previsão e o Hall dos 6 Cinturões Vivos.
              </p>
            </div>
          ) : (
            <>
              {/* Sismógrafo de Previsão Aprimorado + Raio-X */}
              <section className="grid grid-cols-1 lg:grid-cols-12 gap-4">
                <FutureCapsuleSeismograph
                  revealed={revealed}
                  onOpenDuel={(cap) =>
                    setDuelModalState({
                      open: true,
                      capsule: cap,
                      newlyClaimedBelts: [],
                      playSealBreak: false,
                    })
                  }
                />

                <div className="lg:col-span-5 rounded-3xl border border-cyan-400/30 bg-zinc-950/90 p-4 sm:p-5 flex flex-col justify-between gap-3">
                  <div>
                    <h3 className="text-xs sm:text-sm font-black uppercase tracking-wider text-cyan-200">
                      🧭 Raio-X do Oráculo
                    </h3>
                    <p className="text-[11px] text-zinc-400 mt-1">
                      {biasStats.biasProfile?.icon} <strong>{biasStats.biasProfile?.label}:</strong>{' '}
                      {biasStats.biasProfile?.desc}
                    </p>
                  </div>

                  <div className="grid grid-cols-2 gap-2 text-xs">
                    <div className="rounded-xl border border-white/10 bg-black/50 p-2.5">
                      <div className="text-[9.5px] text-zinc-400 uppercase font-bold">Erro Médio Você</div>
                      <div className="text-sm font-mono font-black text-amber-300">
                        ±{biasStats.avgUserError ?? '—'} pts
                      </div>
                    </div>
                    <div className="rounded-xl border border-white/10 bg-black/50 p-2.5">
                      <div className="text-[9.5px] text-zinc-400 uppercase font-bold">Erro Média Crítica</div>
                      <div className="text-sm font-mono font-black text-sky-300">
                        ±{biasStats.avgCriticError ?? '—'}%
                      </div>
                    </div>
                    <div className="rounded-xl border border-white/10 bg-black/50 p-2.5 col-span-2">
                      <div className="text-[9.5px] text-zinc-400 uppercase font-bold">
                        Acerto na Faixa da Crítica (6 Categorias)
                      </div>
                      <div className="text-sm font-mono font-black text-emerald-300">
                        {biasStats.criticCategoryHitPct ?? '—'}% das revelações
                      </div>
                    </div>
                  </div>

                  <div className="grid grid-cols-3 gap-2 text-center text-[10.5px]">
                    <div className="rounded-xl bg-white/5 border border-white/10 py-1.5 px-2">
                      <div className="text-zinc-400">🎟️ Sessão</div>
                      <div className="font-mono font-black text-white">
                        {biasStats.cinemaAccuracyPct ?? '—'}%
                      </div>
                    </div>
                    <div className="rounded-xl bg-white/5 border border-white/10 py-1.5 px-2">
                      <div className="text-zinc-400">🏷️ Tags</div>
                      <div className="font-mono font-black text-white">
                        {biasStats.tagsAccuracyPct ?? '—'}%
                      </div>
                    </div>
                    <div className="rounded-xl bg-white/5 border border-white/10 py-1.5 px-2">
                      <div className="text-zinc-400">🏆 Marcos</div>
                      <div className="font-mono font-black text-white">
                        {biasStats.milestonesAccuracyPct ?? '—'}%
                      </div>
                    </div>
                  </div>
                </div>
              </section>

              {/* Hall dos 6 Cinturões Vivos (abaixo do Sismógrafo) */}
              <section className="rounded-3xl border border-amber-400/30 bg-gradient-to-br from-amber-950/15 via-zinc-950 to-zinc-950 p-4 sm:p-5 flex flex-col gap-3.5">
                <div className="flex items-center justify-between gap-2 flex-wrap">
                  <h3 className="text-sm font-black uppercase tracking-wider text-amber-300 flex items-center gap-2">
                    <Crown className="w-4 h-4" />
                    <span>Hall dos 6 Cinturões Vivos (High Scores da Cápsula)</span>
                  </h3>
                  <span className="text-[11px] text-zinc-400">
                    Vagas únicas — qualquer nova cápsula pode destronar o detentor atual!
                  </span>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                  {belts.map((b) => {
                    const holder = b.holder;
                    const holderCapsule = holder
                      ? revealed.find((c) => Number(c.id) === Number(holder.capsuleId))
                      : null;
                    const pUrl = holder ? resolveBackendAssetUrl(holder.posterUrl) : null;
                    return (
                      <button
                        key={b.key}
                        type="button"
                        disabled={!holderCapsule}
                        onClick={() =>
                          holderCapsule &&
                          setDuelModalState({
                            open: true,
                            capsule: holderCapsule,
                            newlyClaimedBelts: [],
                            playSealBreak: false,
                          })
                        }
                        className={`text-left rounded-2xl border p-3.5 flex items-center gap-3 transition ${
                          holder
                            ? 'border-amber-400/35 bg-black/60 hover:border-amber-300/75 cursor-pointer'
                            : 'border-zinc-800/80 bg-zinc-950/60 opacity-60 cursor-default'
                        }`}
                      >
                        {pUrl ? (
                          <img
                            src={pUrl}
                            alt={holder.title}
                            className="w-11 h-16 object-cover rounded-lg border border-amber-400/40 shrink-0"
                          />
                        ) : (
                          <div className="w-11 h-16 rounded-lg bg-zinc-900 border border-zinc-800 flex items-center justify-center text-lg shrink-0">
                            {b.icon}
                          </div>
                        )}
                        <div className="min-w-0 flex-1">
                          <div className="text-[10px] font-black uppercase tracking-wider text-amber-300">
                            {b.icon} {b.title}
                          </div>
                          {holder ? (
                            <>
                              <div className="text-xs font-black text-white truncate mt-0.5">{holder.title}</div>
                              <div className="text-[10.5px] font-mono text-zinc-300 truncate">{holder.metricLabel}</div>
                            </>
                          ) : (
                            <div className="text-[10.5px] text-zinc-500 mt-1">{b.desc}</div>
                          )}
                        </div>
                      </button>
                    );
                  })}
                </div>
              </section>
            </>
          )}
        </div>
      )}

      {/* Modal de Aposta Anti-Spoiler */}
      <FutureCapsuleFormModal
        isOpen={isFormOpen}
        allowLab={showLabTools}
        onClose={() => setIsFormOpen(false)}
        onSaved={(data) => {
          if (data?.dashboard) applyDashboardPayload(data.dashboard);
          else loadDashboard(true);
        }}
      />

      {/* Modal de Cadastro em Lote (Planilha Rápida + Conferência TMDB) */}
      <FutureCapsuleBatchModal
        isOpen={isBatchOpen}
        allowLab={showLabTools}
        onClose={() => setIsBatchOpen(false)}
        onSaved={(data) => {
          if (data?.dashboard) applyDashboardPayload(data.dashboard);
          else loadDashboard(true);
        }}
      />

      {/* Modal de Duelo de Proximidade */}
      <FutureCapsuleDuelModal
        isOpen={duelModalState.open}
        capsule={duelModalState.capsule}
        newlyClaimedBelts={duelModalState.newlyClaimedBelts}
        playSealBreak={duelModalState.playSealBreak}
        onCapsuleUpdated={(updatedCap, nextDash) => {
          if (updatedCap) {
            setDuelModalState((prev) => ({
              ...prev,
              capsule: updatedCap,
            }));
          }
          if (nextDash) {
            applyDashboardPayload(nextDash);
          } else {
            loadDashboard(true);
          }
        }}
        onClose={() =>
          setDuelModalState({
            open: false,
            capsule: null,
            newlyClaimedBelts: [],
            playSealBreak: false,
          })
        }
      />

      {/* Modal de Resumo Rápido (ao clicar no pôster em Arquivos) */}
      <FutureCapsuleSummaryModal
        isOpen={Boolean(summaryCapsule)}
        capsule={summaryCapsule}
        labOpen={showLabTools}
        labBusy={labBusy}
        onOpenDuel={(cap) => {
          setSummaryCapsule(null);
          setDuelModalState({
            open: true,
            capsule: cap,
            newlyClaimedBelts: [],
            playSealBreak: false,
          });
        }}
        onLabRewind={async (id, target) => {
          await handleLabRewind(id, target);
          setSummaryCapsule(null);
        }}
        onDelete={async (id) => {
          await handleDeleteCapsule(id);
          setSummaryCapsule(null);
        }}
        onCapsuleUpdated={(updatedCap, nextDash) => {
          if (updatedCap) setSummaryCapsule(updatedCap);
          if (nextDash) applyDashboardPayload(nextDash);
          else loadDashboard(true);
        }}
        onClose={() => setSummaryCapsule(null)}
      />

      {/* Mini Modal Anti-Spoiler para Vincular TMDB em Cápsulas Sem Ficha (ex: Michael 2 / Sketchbook) */}
      {linkingCapsule && (
        <div className="fixed inset-0 z-[80] bg-black/85 backdrop-blur-md flex items-center justify-center p-3">
          <div className="w-full max-w-xl rounded-3xl border border-purple-500/40 bg-gradient-to-b from-[#140920] via-zinc-950 to-zinc-950 p-5 flex flex-col gap-3.5 shadow-2xl">
            <div className="flex items-center justify-between gap-2">
              <div className="min-w-0">
                <h4 className="text-sm sm:text-base font-black text-white truncate">
                  🔗 Vincular ao TMDB: {linkingCapsule.title}
                </h4>
                <p className="text-[11px] text-zinc-400">
                  Busca anti-spoiler (sem sinopse ou notas) para atualizar pôster e data oficial de lançamento.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setLinkingCapsule(null)}
                className="p-1.5 rounded-xl text-zinc-400 hover:text-white hover:bg-zinc-800 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="relative">
              <Search className="w-4 h-4 text-purple-300 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={linkQuery}
                onChange={(e) => setLinkQuery(e.target.value)}
                placeholder="Digite o novo título oficial (ex: X-Men, Michael...)"
                className="w-full bg-zinc-950 border border-zinc-800 focus:border-purple-400 rounded-xl pl-9 pr-3 py-2 text-xs text-white outline-none"
              />
            </div>

            <div className="max-h-72 overflow-y-auto flex flex-col gap-2 pr-1">
              {linkSearching ? (
                <div className="py-6 text-center text-xs text-zinc-400 inline-flex items-center justify-center gap-2">
                  <RefreshCw className="w-3.5 h-3.5 animate-spin text-purple-300" />
                  <span>Buscando fichas no TMDB...</span>
                </div>
              ) : linkResults.length === 0 ? (
                <div className="py-6 text-center text-xs text-zinc-500">
                  Nenhum resultado encontrado para esta busca ainda.
                </div>
              ) : (
                linkResults.map((item) => {
                  const pThumb = resolveBackendAssetUrl(item.posterUrl);
                  return (
                    <button
                      key={item.tmdbId}
                      type="button"
                      disabled={linkSaving}
                      onClick={() => handleConfirmLinkTmdb(item)}
                      className="text-left rounded-xl border border-white/10 hover:border-purple-400/60 bg-zinc-900/70 hover:bg-purple-950/30 p-2.5 flex items-center gap-3 cursor-pointer transition"
                    >
                      {pThumb ? (
                        <img
                          src={pThumb}
                          alt={item.title}
                          className="w-10 h-15 rounded-lg object-cover border border-white/10 shrink-0"
                        />
                      ) : (
                        <div className="w-10 h-15 rounded-lg bg-zinc-950 border border-zinc-800 flex items-center justify-center text-zinc-600 shrink-0">
                          <Film className="w-4 h-4" />
                        </div>
                      )}
                      <div className="min-w-0 flex-1">
                        <div className="text-xs font-black text-white truncate">{item.title}</div>
                        {item.originalTitle && (
                          <div className="text-[10.5px] text-zinc-400 truncate">
                            {item.originalTitle}
                          </div>
                        )}
                        <div className="text-[10px] font-mono text-purple-300 mt-0.5">
                          {item.releaseDate || item.releaseYear || 'Sem data'}
                        </div>
                      </div>
                      <span className="px-2.5 py-1 rounded-lg bg-purple-500/20 border border-purple-400/45 text-[10px] font-black text-purple-100 shrink-0">
                        Vincular
                      </span>
                    </button>
                  );
                })
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
