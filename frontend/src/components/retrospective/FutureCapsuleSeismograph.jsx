import React, { useId, useMemo, useState } from 'react';
import {
  Area,
  AreaChart,
  CartesianGrid,
  ReferenceArea,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { Activity, Film } from 'lucide-react';
import { resolveBackendAssetUrl } from '../../utils/apiConfig';

function SeisTooltip({ active, payload, isCritic }) {
  if (!active || !payload?.length) return null;
  const pt = payload[0]?.payload;
  if (!pt) return null;

  const delta = pt.activeDelta;
  const abs = Math.abs(delta);
  const sweetRadius = isCritic ? 5 : 0.35;
  const isHit = abs <= sweetRadius;
  const badgeCls = isHit
    ? 'text-amber-300'
    : delta > 0
      ? 'text-emerald-300'
      : 'text-rose-300';

  return (
    <div className="rounded-2xl border border-purple-400/45 bg-zinc-950/95 backdrop-blur-md p-2.5 text-xs shadow-2xl flex items-center gap-2.5 max-w-[265px]">
      {pt.posterUrl ? (
        <img
          src={pt.posterUrl}
          alt={pt.title}
          className="w-10 h-[58px] rounded-lg object-cover border border-white/15 shrink-0"
        />
      ) : (
        <div className="w-10 h-[58px] rounded-lg bg-zinc-900 border border-white/10 flex items-center justify-center text-zinc-600 shrink-0">
          <Film className="w-4 h-4" />
        </div>
      )}
      <div className="min-w-0">
        <div className="font-black text-white truncate">
          {pt.title} {pt.releaseYear ? `(${pt.releaseYear})` : ''}
        </div>
        <div className="text-[10.5px] font-mono text-zinc-300 mt-0.5">
          Chute: <strong>{pt.predLabel}</strong> ➔ Real: <strong>{pt.realLabel}</strong>
        </div>
        <div className={`text-[11px] font-mono font-black mt-0.5 ${badgeCls}`}>
          Desvio: {delta >= 0 ? '+' : ''}
          {isCritic ? `${delta.toFixed(0)}%` : `${delta.toFixed(2)} pts`}
          {isHit ? ' 🎯' : ''}
        </div>
        <div className="text-[9.5px] text-zinc-400 mt-0.5">
          Sintonia: {pt.accuracy}% • Clique no ponto para abrir
        </div>
      </div>
    </div>
  );
}

/**
 * Sismógrafo de Previsão Aprimorado (Nota Real − Chute):
 * - Alterna entre ⭐ Minha Nota (Real − Chute em pts) e 🍅 Crítica (Real − Chute em %).
 * - Gradiente automático dividido exatamente no zero (Esmeralda acima = surpresa / Rosa abaixo = queda).
 * - Corredor alvo "Na Mosca" no centro, tooltip com pôster + clique direto nos pontos p/ abrir duelo.
 */
export default function FutureCapsuleSeismograph({
  revealed = [],
  onOpenDuel = null,
}) {
  const [metricAxis, setMetricAxis] = useState('user'); // 'user' | 'critic'
  const [filterMode, setFilterMode] = useState('all'); // 'all' | 'up' | 'spot' | 'down'
  const gradUid = useId().replace(/:/g, '_');

  const isCritic = metricAxis === 'critic';
  const sweetRadius = isCritic ? 5 : 0.35;

  const baseSeries = useMemo(() => {
    const chrono = [...revealed].reverse();
    const list = [];
    for (const cap of chrono) {
      const d = cap?.duelResult;
      if (!d) continue;
      const pred = cap.predictions || {};
      const real = cap.realSnapshot || {};
      const posterUrl = resolveBackendAssetUrl(real.posterUrl || cap.posterUrl);

      if (isCritic) {
        const predC = d.critics?.predictedAvg ?? pred.criticAvg ?? null;
        const realC = d.critics?.active ? d.critics?.realAvg : null;
        if (predC == null || realC == null) continue;
        const delta = Number((Number(realC) - Number(predC)).toFixed(1));
        list.push({
          id: cap.id,
          capsule: cap,
          title: cap.title,
          releaseYear: cap.releaseYear,
          posterUrl,
          accuracy: d.accuracy,
          activeDelta: delta,
          predLabel: `${predC}%`,
          realLabel: `${realC}%`,
        });
      } else {
        const predU = Number(d.userJudge?.predicted ?? pred.userRating ?? 0);
        const realU = Number(d.userJudge?.real ?? real.userRating ?? 0);
        const delta = Number((realU - predU).toFixed(2));
        list.push({
          id: cap.id,
          capsule: cap,
          title: cap.title,
          releaseYear: cap.releaseYear,
          posterUrl,
          accuracy: d.accuracy,
          activeDelta: delta,
          predLabel: predU.toFixed(2),
          realLabel: realU.toFixed(2),
        });
      }
    }
    return list.map((item, idx) => ({ ...item, index: idx + 1 }));
  }, [revealed, isCritic]);

  const counts = useMemo(() => {
    let up = 0;
    let spot = 0;
    let down = 0;
    for (const item of baseSeries) {
      if (Math.abs(item.activeDelta) <= sweetRadius) spot += 1;
      if (item.activeDelta > 0) up += 1;
      else if (item.activeDelta < 0) down += 1;
    }
    return { up, spot, down };
  }, [baseSeries, sweetRadius]);

  const filteredSeries = useMemo(() => {
    return baseSeries
      .filter((item) => {
        if (filterMode === 'up') return item.activeDelta > 0;
        if (filterMode === 'down') return item.activeDelta < 0;
        if (filterMode === 'spot') return Math.abs(item.activeDelta) <= sweetRadius;
        return true;
      })
      .map((item, idx) => ({ ...item, displayIndex: idx + 1 }));
  }, [baseSeries, filterMode, sweetRadius]);

  const extremes = useMemo(() => {
    if (baseSeries.length === 0) return { bestUp: null, closest: null, worstDown: null };
    let bestUp = null;
    let closest = baseSeries[0];
    let worstDown = null;

    for (const item of baseSeries) {
      if (item.activeDelta > 0 && (!bestUp || item.activeDelta > bestUp.activeDelta)) {
        bestUp = item;
      }
      if (Math.abs(item.activeDelta) < Math.abs(closest.activeDelta)) {
        closest = item;
      }
      if (item.activeDelta < 0 && (!worstDown || item.activeDelta < worstDown.activeDelta)) {
        worstDown = item;
      }
    }
    return { bestUp, closest, worstDown };
  }, [baseSeries]);

  // Escala dinâmica simétrica e offset exato da linha zero no gradiente SVG
  const { domainMin, domainMax, zeroOffsetPct } = useMemo(() => {
    const vals = filteredSeries.map((d) => d.activeDelta);
    const maxAbsRaw = vals.length > 0 ? Math.max(...vals.map((v) => Math.abs(v))) : 0;
    const minBound = isCritic ? 20 : 2;
    const step = isCritic ? 10 : 1;
    const bound = Math.min(isCritic ? 100 : 10, Math.max(minBound, Math.ceil((maxAbsRaw + (isCritic ? 4 : 0.4)) / step) * step));
    const min = -bound;
    const max = bound;
    const pct = max > min ? (max / (max - min)) * 100 : 50;
    return { domainMin: min, domainMax: max, zeroOffsetPct: `${pct.toFixed(2)}%` };
  }, [filteredSeries, isCritic]);

  const formatDeltaShort = (val) =>
    `${val >= 0 ? '+' : ''}${isCritic ? `${val.toFixed(0)}%` : `${val.toFixed(2)} pts`}`;

  const renderDot = (dotProps) => {
    const { cx, cy, payload } = dotProps;
    if (cx == null || cy == null || !payload) return null;
    const delta = payload.activeDelta;
    const isHit = Math.abs(delta) <= sweetRadius;
    const fill = isHit ? '#fbbf24' : delta > 0 ? '#34d399' : '#fb7185';
    return (
      <g
        key={`seis_dot_${payload.id}_${isCritic ? 'c' : 'u'}`}
        style={{ cursor: onOpenDuel ? 'pointer' : 'default' }}
        onClick={() => onOpenDuel?.(payload.capsule)}
      >
        <circle cx={cx} cy={cy} r={14} fill="transparent" />
        <circle cx={cx} cy={cy} r={4.5} fill={fill} stroke="#09090b" strokeWidth={1.6} />
      </g>
    );
  };

  const renderActiveDot = (dotProps) => {
    const { cx, cy, payload } = dotProps;
    if (cx == null || cy == null || !payload) return null;
    const delta = payload.activeDelta;
    const isHit = Math.abs(delta) <= sweetRadius;
    const fill = isHit ? '#fde68a' : delta > 0 ? '#6ee7b7' : '#fda4af';
    return (
      <g
        style={{ cursor: onOpenDuel ? 'pointer' : 'default' }}
        onClick={() => onOpenDuel?.(payload.capsule)}
      >
        <circle cx={cx} cy={cy} r={11} fill={fill} opacity={0.25} />
        <circle cx={cx} cy={cy} r={6.5} fill={fill} stroke="#ffffff" strokeWidth={2} />
      </g>
    );
  };

  return (
    <div className="lg:col-span-7 rounded-3xl border border-purple-400/30 bg-zinc-950/90 p-4 sm:p-5 flex flex-col justify-between gap-3.5 shadow-xl">
      {/* Cabeçalho + Chave Minha Nota / Crítica + Filtros */}
      <div className="flex flex-col gap-2.5">
        <div className="flex items-center justify-between gap-2 flex-wrap">
          <div className="flex items-center gap-2">
            <h3 className="text-xs sm:text-sm font-black uppercase tracking-wider text-purple-200 inline-flex items-center gap-1.5">
              <Activity className="w-4 h-4 text-fuchsia-300" />
              <span>Sismógrafo de Previsão (Real − Chute)</span>
            </h3>
          </div>

          {/* Toggle Minha Nota vs Crítica */}
          <div className="inline-flex rounded-xl border border-white/15 bg-black/70 p-0.5 text-[10.5px]">
            <button
              type="button"
              onClick={() => setMetricAxis('user')}
              className={`px-2.5 py-1 rounded-lg font-black transition cursor-pointer ${
                !isCritic
                  ? 'bg-fuchsia-500/25 text-fuchsia-100 border border-fuchsia-400/50'
                  : 'text-zinc-400 hover:text-white border border-transparent'
              }`}
            >
              ⭐ Minha Nota
            </button>
            <button
              type="button"
              onClick={() => setMetricAxis('critic')}
              className={`px-2.5 py-1 rounded-lg font-black transition cursor-pointer ${
                isCritic
                  ? 'bg-sky-500/25 text-sky-100 border border-sky-400/50'
                  : 'text-zinc-400 hover:text-white border border-transparent'
              }`}
            >
              🍅 Crítica
            </button>
          </div>
        </div>

        {/* Legenda + Filtros rápidos */}
        <div className="flex items-center justify-between gap-2 flex-wrap">
          <div className="flex items-center gap-3 text-[10px] font-bold">
            <span className="text-emerald-300 inline-flex items-center gap-1">
              <span className="w-2 h-2 rounded-full bg-emerald-400" /> Acima de 0 = Surpresa (+)
            </span>
            <span className="text-amber-300 inline-flex items-center gap-1">
              <span className="w-2 h-2 rounded-full bg-amber-400" /> ±{isCritic ? '5%' : '0.35'} = Na Mosca
            </span>
            <span className="text-rose-300 inline-flex items-center gap-1">
              <span className="w-2 h-2 rounded-full bg-rose-400" /> Abaixo de 0 = Queda (-)
            </span>
          </div>

          <div className="flex flex-wrap items-center gap-1 text-[10px]">
            {[
              { id: 'all', label: `Todas (${baseSeries.length})` },
              { id: 'up', label: `📈 + (${counts.up})` },
              { id: 'spot', label: `🎯 (${counts.spot})` },
              { id: 'down', label: `📉 - (${counts.down})` },
            ].map((f) => (
              <button
                key={f.id}
                type="button"
                onClick={() => setFilterMode(f.id)}
                className={`px-2 py-0.5 rounded-full border font-bold transition cursor-pointer ${
                  filterMode === f.id
                    ? 'border-purple-300 bg-purple-500/25 text-purple-100'
                    : 'border-zinc-800 bg-zinc-900/70 text-zinc-400 hover:text-zinc-200'
                }`}
              >
                {f.label}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Área do Gráfico */}
      {filteredSeries.length === 0 ? (
        <div className="h-56 w-full rounded-2xl border border-white/10 bg-black/50 flex items-center justify-center text-xs text-zinc-500">
          {isCritic
            ? 'Nenhuma cápsula com chute e nota da crítica neste filtro.'
            : 'Nenhuma cápsula corresponde a este filtro.'}
        </div>
      ) : (
        <div className="h-56 w-full rounded-2xl border border-white/10 bg-[#04060e] pt-2 pr-2 pb-1">
          <ResponsiveContainer width="100%" height="100%">
            <AreaChart data={filteredSeries} margin={{ top: 10, right: 12, left: -12, bottom: 0 }}>
              <defs>
                <linearGradient id={`seisFill_${gradUid}`} x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#10b981" stopOpacity={0.45} />
                  <stop offset={zeroOffsetPct} stopColor="#10b981" stopOpacity={0.08} />
                  <stop offset={zeroOffsetPct} stopColor="#f43f5e" stopOpacity={0.08} />
                  <stop offset="100%" stopColor="#f43f5e" stopOpacity={0.48} />
                </linearGradient>
                <linearGradient id={`seisStroke_${gradUid}`} x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#34d399" />
                  <stop offset={zeroOffsetPct} stopColor="#fbbf24" />
                  <stop offset="100%" stopColor="#fb7185" />
                </linearGradient>
              </defs>
              <CartesianGrid stroke="rgba(255,255,255,0.06)" strokeDasharray="3 3" />
              <XAxis
                dataKey="displayIndex"
                stroke="#71717a"
                fontSize={10}
                tickFormatter={(v) => `#${v}`}
              />
              <YAxis
                domain={[domainMin, domainMax]}
                stroke="#71717a"
                fontSize={10}
                tickFormatter={(v) =>
                  `${v > 0 ? '+' : ''}${isCritic ? `${v}%` : Number(v).toFixed(1)}`
                }
              />
              <ReferenceArea
                y1={-sweetRadius}
                y2={sweetRadius}
                fill="#fbbf24"
                fillOpacity={0.07}
              />
              <ReferenceLine y={0} stroke="#fbbf24" strokeDasharray="4 4" strokeWidth={1.5} />
              <Tooltip
                cursor={{ stroke: 'rgba(255,255,255,0.22)', strokeDasharray: '3 3' }}
                content={<SeisTooltip isCritic={isCritic} />}
              />
              <Area
                type="monotone"
                dataKey="activeDelta"
                stroke={`url(#seisStroke_${gradUid})`}
                strokeWidth={2.5}
                fill={`url(#seisFill_${gradUid})`}
                isAnimationActive={false}
                dot={renderDot}
                activeDot={renderActiveDot}
              />
            </AreaChart>
          </ResponsiveContainer>
        </div>
      )}

      {/* Faixa Inferior de Picos Sísmicos Clicáveis */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 text-[10.5px]">
        <button
          type="button"
          disabled={!extremes.bestUp}
          onClick={() => extremes.bestUp && onOpenDuel?.(extremes.bestUp.capsule)}
          className={`text-left rounded-xl border px-3 py-2 transition ${
            extremes.bestUp
              ? 'border-emerald-400/30 bg-emerald-950/20 hover:border-emerald-300/60 cursor-pointer'
              : 'border-zinc-800/80 bg-zinc-900/40 opacity-60 cursor-default'
          }`}
        >
          <div className="text-[9.5px] font-black uppercase tracking-wider text-emerald-300">
            🚀 Maior Surpresa
          </div>
          {extremes.bestUp ? (
            <div className="flex items-center justify-between gap-1.5 mt-0.5">
              <span className="font-bold text-white truncate">{extremes.bestUp.title}</span>
              <span className="font-mono font-black text-emerald-300 shrink-0">
                {formatDeltaShort(extremes.bestUp.activeDelta)}
              </span>
            </div>
          ) : (
            <div className="text-zinc-500 mt-0.5">Sem surpresas (+)</div>
          )}
        </button>

        <button
          type="button"
          disabled={!extremes.closest}
          onClick={() => extremes.closest && onOpenDuel?.(extremes.closest.capsule)}
          className={`text-left rounded-xl border px-3 py-2 transition ${
            extremes.closest
              ? 'border-amber-400/30 bg-amber-950/20 hover:border-amber-300/60 cursor-pointer'
              : 'border-zinc-800/80 bg-zinc-900/40 opacity-60 cursor-default'
          }`}
        >
          <div className="text-[9.5px] font-black uppercase tracking-wider text-amber-300">
            🎯 Mais Certeiro
          </div>
          {extremes.closest ? (
            <div className="flex items-center justify-between gap-1.5 mt-0.5">
              <span className="font-bold text-white truncate">{extremes.closest.title}</span>
              <span className="font-mono font-black text-amber-200 shrink-0">
                {formatDeltaShort(extremes.closest.activeDelta)}
              </span>
            </div>
          ) : (
            <div className="text-zinc-500 mt-0.5">—</div>
          )}
        </button>

        <button
          type="button"
          disabled={!extremes.worstDown}
          onClick={() => extremes.worstDown && onOpenDuel?.(extremes.worstDown.capsule)}
          className={`text-left rounded-xl border px-3 py-2 transition ${
            extremes.worstDown
              ? 'border-rose-400/30 bg-rose-950/20 hover:border-rose-300/60 cursor-pointer'
              : 'border-zinc-800/80 bg-zinc-900/40 opacity-60 cursor-default'
          }`}
        >
          <div className="text-[9.5px] font-black uppercase tracking-wider text-rose-300">
            💥 Maior Queda
          </div>
          {extremes.worstDown ? (
            <div className="flex items-center justify-between gap-1.5 mt-0.5">
              <span className="font-bold text-white truncate">{extremes.worstDown.title}</span>
              <span className="font-mono font-black text-rose-300 shrink-0">
                {formatDeltaShort(extremes.worstDown.activeDelta)}
              </span>
            </div>
          ) : (
            <div className="text-zinc-500 mt-0.5">Sem quedas (-)</div>
          )}
        </button>
      </div>
    </div>
  );
}
