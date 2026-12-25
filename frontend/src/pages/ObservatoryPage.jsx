import React, { useState, useEffect, useCallback, useMemo, useRef } from 'react';
import axios from 'axios';
import {
  Sparkles,
  RefreshCw,
  Plus,
  Trash2,
  CheckCircle2,
  Film,
  AlertTriangle,
  X,
  Compass,
  Crosshair,
  Maximize2,
  Eye,
  FlaskConical,
  Lock,
  Crown,
  RotateCcw,
  BookOpen,
  History,
} from 'lucide-react';
import { API_BASE_URL } from '../utils/apiConfig';
import { dispatchXpStatusUpdate, triggerXPGainToast } from '../utils/xpSystem';
import { dispatchHarlequinProfileSync } from '../utils/harlequinEvents';
import {
  playObservatoryExplosionSound,
  playObservatoryStarIgniteSound,
  playObservatoryGalaxyOpenSound,
  playObservatoryConstellationCompleteSound,
} from '../utils/trophyAudio';

const SKY_W = 2500;
const SKY_H = 1540;
const CONSTELLATION_SPAN = 3.2;

// Campo expandido determinístico de 380 estrelas distantes para pan/zoom sem bordas vazias
const BACKGROUND_STARS = Array.from({ length: 380 }, (_, idx) => {
  const s1 = Math.sin(idx * 12.9898 + 4.1414) * 43758.5453;
  const s2 = Math.sin(idx * 78.233 + 1.732) * 28461.1923;
  const s3 = Math.sin(idx * 45.164 + 9.211) * 19384.712;
  const rx = s1 - Math.floor(s1);
  const ry = s2 - Math.floor(s2);
  const rt = s3 - Math.floor(s3);
  const colors = ['#ffffff', '#bae6fd', '#fef08a', '#e0e7ff', '#fbcfe8', '#e0f2fe'];
  return {
    id: idx,
    x: Math.round(-700 + rx * (SKY_W + 1400)),
    y: Math.round(-500 + ry * (SKY_H + 1000)),
    r: idx % 17 === 0 ? 2.5 : idx % 5 === 0 ? 1.5 : 0.9,
    opacity: Number((0.2 + rt * 0.72).toFixed(2)),
    delay: `${(rt * 5.2).toFixed(2)}s`,
    duration: `${(2.4 + rt * 3.8).toFixed(2)}s`,
    color: colors[idx % colors.length],
    hasCross: idx % 29 === 0,
  };
});

function computeSkyFitDims(vw, vh) {
  const baseW = SKY_W + 300;
  const baseH = SKY_H + 260;
  const vpAspect = Math.max(0.45, (vw || 1120) / Math.max(240, vh || 620));
  const skyAspect = baseW / baseH;
  if (vpAspect > skyAspect) {
    return { fitW: baseH * vpAspect, fitH: baseH };
  }
  return { fitW: baseW, fitH: baseW / vpAspect };
}

function computeSkyViewBox(cam, vw, vh) {
  const { fitW, fitH } = computeSkyFitDims(vw, vh);
  const safeScale = Math.max(0.75, Math.min(2.8, Number(cam?.scale || 1)));
  const vbW = fitW / safeScale;
  const vbH = fitH / safeScale;
  const vbX = Number(cam?.focusX ?? SKY_W / 2) - vbW / 2;
  const vbY = Number(cam?.focusY ?? SKY_H / 2) - vbH / 2;
  return `${vbX.toFixed(2)} ${vbY.toFixed(2)} ${vbW.toFixed(2)} ${vbH.toFixed(2)}`;
}

const WORLD_SKY_PRESETS = {
  armillary: {
    bgGradient:
      'radial-gradient(ellipse 80% 55% at 22% 28%, rgba(56,189,248,0.22), transparent 62%), radial-gradient(ellipse 70% 55% at 80% 72%, rgba(99,102,241,0.24), transparent 64%), radial-gradient(ellipse 95% 40% at 50% 50%, rgba(14,165,233,0.10), transparent 70%), linear-gradient(155deg, #020514 0%, #061436 52%, #02081b 100%)',
    borderGlow: 'rgba(56,189,248,0.38)',
    wire: '#38bdf8',
    wireCore: '#e0f2fe',
    starRay: '#7dd3fc',
    starFill: '#f0f9ff',
    haloInner: '#7dd3fc',
    haloOuter: '#0ea5e9',
    silhouette: '#38bdf8',
    dustColor: '#bae6fd',
  },
  spiral: {
    bgGradient:
      'radial-gradient(ellipse 85% 50% at 20% 24%, rgba(52,211,153,0.22), transparent 60%), radial-gradient(ellipse 75% 55% at 78% 72%, rgba(6,182,212,0.22), transparent 64%), radial-gradient(ellipse 90% 38% at 50% 45%, rgba(45,212,191,0.11), transparent 68%), linear-gradient(155deg, #010d0c 0%, #042420 50%, #021117 100%)',
    borderGlow: 'rgba(52,211,153,0.40)',
    wire: '#34d399',
    wireCore: '#d1fae5',
    starRay: '#5eead4',
    starFill: '#ecfdf5',
    haloInner: '#5eead4',
    haloOuter: '#10b981',
    silhouette: '#34d399',
    dustColor: '#99f6e4',
  },
  supernova: {
    bgGradient:
      'radial-gradient(ellipse 78% 55% at 74% 30%, rgba(251,113,133,0.25), transparent 60%), radial-gradient(ellipse 72% 55% at 24% 72%, rgba(249,115,22,0.20), transparent 62%), radial-gradient(ellipse 90% 40% at 50% 50%, rgba(244,63,94,0.11), transparent 70%), linear-gradient(155deg, #120208 0%, #2b0715 52%, #0c030c 100%)',
    borderGlow: 'rgba(251,113,133,0.42)',
    wire: '#fb7185',
    wireCore: '#ffe4e6',
    starRay: '#fda4af',
    starFill: '#fff1f2',
    haloInner: '#fda4af',
    haloOuter: '#f43f5e',
    silhouette: '#fb7185',
    dustColor: '#fdba74',
  },
  abyss: {
    bgGradient:
      'radial-gradient(ellipse 78% 54% at 72% 28%, rgba(192,132,252,0.26), transparent 62%), radial-gradient(ellipse 72% 55% at 26% 74%, rgba(236,72,153,0.22), transparent 64%), radial-gradient(ellipse 95% 42% at 50% 50%, rgba(139,92,246,0.12), transparent 70%), linear-gradient(155deg, #090216 0%, #1e073a 52%, #0c031b 100%)',
    borderGlow: 'rgba(192,132,252,0.42)',
    wire: '#c084fc',
    wireCore: '#fae8ff',
    starRay: '#e879f9',
    starFill: '#fdf4ff',
    haloInner: '#e879f9',
    haloOuter: '#a855f7',
    silhouette: '#c084fc',
    dustColor: '#f5d0fe',
  },
  crown: {
    bgGradient:
      'radial-gradient(ellipse 82% 56% at 50% 35%, rgba(251,191,36,0.22), transparent 64%), radial-gradient(ellipse 72% 50% at 20% 75%, rgba(249,115,22,0.18), transparent 62%), radial-gradient(ellipse 70% 45% at 84% 26%, rgba(234,179,8,0.18), transparent 64%), linear-gradient(155deg, #0d0801 0%, #221604 52%, #0a0602 100%)',
    borderGlow: 'rgba(251,191,36,0.45)',
    wire: '#93c5fd',
    wireCore: '#eff6ff',
    starRay: '#bfdbfe',
    starFill: '#f8fafc',
    haloInner: '#93c5fd',
    haloOuter: '#3b82f6',
    silhouette: '#93c5fd',
    dustColor: '#fde68a',
  },
};

function getWorldSkyPreset(backdropType) {
  return WORLD_SKY_PRESETS[backdropType] || WORLD_SKY_PRESETS.armillary;
}

const SKY_METEORS = [
  { id: 0, x: 160, y: 120, dx: 540, dy: 215, len: 125, dur: '7.6s', delay: '0s', width: 2.2 },
  { id: 1, x: 920, y: 70, dx: 500, dy: 245, len: 105, dur: '9.8s', delay: '2.0s', width: 1.9 },
  { id: 2, x: 1680, y: 140, dx: 560, dy: 225, len: 138, dur: '7.2s', delay: '4.1s', width: 2.5 },
  { id: 3, x: 340, y: 690, dx: 480, dy: 200, len: 98, dur: '10.8s', delay: '5.5s', width: 1.8 },
  { id: 4, x: 1480, y: 810, dx: 530, dy: 220, len: 112, dur: '8.7s', delay: '1.3s', width: 2.1 },
  { id: 5, x: 2040, y: 520, dx: 450, dy: 190, len: 94, dur: '8.4s', delay: '6.2s', width: 1.9 },
  { id: 6, x: 740, y: 1030, dx: 580, dy: 240, len: 128, dur: '9.1s', delay: '3.2s', width: 2.3 },
];

const SKY_DUST_MOTES = Array.from({ length: 30 }, (_, idx) => {
  const s1 = Math.sin(idx * 21.37 + 3.1) * 43758.5453;
  const s2 = Math.sin(idx * 53.91 + 7.4) * 28461.1923;
  const rx = s1 - Math.floor(s1);
  const ry = s2 - Math.floor(s2);
  return {
    id: idx,
    x: Math.round(140 + rx * (SKY_W - 280)),
    y: Math.round(160 + ry * (SKY_H - 300)),
    r: idx % 4 === 0 ? 2.8 : 1.7,
    dur: `${(7 + (idx % 5) * 1.9).toFixed(1)}s`,
    delay: `${((idx % 7) * 0.85).toFixed(2)}s`,
  };
});

function renderWorldBackdropSvg(backdropType, accent, secondary) {
  const cx = SKY_W / 2;
  const cy = SKY_H / 2;
  const preset = getWorldSkyPreset(backdropType);
  const meteorCount =
    backdropType === 'crown' ? 7 : backdropType === 'abyss' || backdropType === 'supernova' ? 6 : 5;
  const activeMeteors = SKY_METEORS.slice(0, meteorCount);

  return (
    <g>
      {/* Nebulosas orgânicas suaves em gradiente radial respirando (zero círculos chapados!) */}
      <g className="obs-nebula-breathe">
        <ellipse cx={640} cy={430} rx={720} ry={420} fill="url(#obsWorldMistA)" />
        <ellipse cx={1860} cy={1090} rx={760} ry={440} fill="url(#obsWorldMistB)" />
      </g>

      {/* Partículas de poeira cósmica / brasas subindo pelo espaço */}
      {SKY_DUST_MOTES.map((mote) => (
        <circle
          key={mote.id}
          cx={mote.x}
          cy={mote.y}
          r={mote.r}
          fill={preset.dustColor}
          className="obs-dust-drift"
          style={{
            animationDuration: mote.dur,
            animationDelay: mote.delay,
          }}
        />
      ))}

      {/* Ornamentos atmosféricos translúcidos exclusivos por Galáxia */}
      {backdropType === 'spiral' ? (
        <g>
          {/* Cortinas de Aurora Boreal ondulantes */}
          <path
            d={`M -160 280 Q 600 60 ${cx} 300 T ${SKY_W + 160} 200`}
            fill="none"
            stroke={accent}
            strokeWidth={150}
            strokeLinecap="round"
            className="obs-aurora-sway"
            filter="url(#nebulaBlur)"
          />
          <path
            d={`M -140 1240 Q 720 960 ${cx} 1180 T ${SKY_W + 160} 1040`}
            fill="none"
            stroke={secondary}
            strokeWidth={130}
            strokeLinecap="round"
            className="obs-aurora-sway"
            style={{ animationDelay: '3s' }}
            filter="url(#nebulaBlur)"
          />
          <g className="obs-spin-reverse" style={{ animationDuration: '140s' }}>
            <ellipse cx={cx} cy={cy} rx={960} ry={340} transform={`rotate(24 ${cx} ${cy})`} fill="none" stroke={accent} strokeWidth={1.2} strokeDasharray="10 16" opacity={0.18} />
            <ellipse cx={cx} cy={cy} rx={650} ry={225} transform={`rotate(-26 ${cx} ${cy})`} fill="none" stroke={secondary} strokeWidth={1.1} strokeDasharray="6 12" opacity={0.16} />
          </g>
        </g>
      ) : backdropType === 'supernova' ? (
        <g>
          {/* Forja Carmesim sem sol chapado: ondas de energia rubra + arcos de plasma */}
          <path
            d={`M -120 1120 Q 640 760 ${cx} 820 T ${SKY_W + 140} 380`}
            fill="none"
            stroke={accent}
            strokeWidth={165}
            strokeLinecap="round"
            className="obs-aurora-sway"
            filter="url(#nebulaBlur)"
          />
          <circle cx={cx} cy={cy} r={340} fill="none" stroke={accent} strokeWidth={1.4} opacity={0.18} className="obs-wave-expand" />
          <circle cx={cx} cy={cy} r={520} fill="none" stroke={accent} strokeWidth={1.3} strokeDasharray="14 10" opacity={0.16} />
          <circle cx={cx} cy={cy} r={820} fill="none" stroke={secondary} strokeWidth={1.1} strokeDasharray="6 14" opacity={0.14} />
          <g className="obs-spin-reverse" style={{ animationDuration: '125s' }}>
            {[0, 30, 60, 90, 120, 150].map((deg) => (
              <line
                key={deg}
                x1={cx - 1150}
                y1={cy}
                x2={cx + 1150}
                y2={cy}
                stroke={secondary}
                strokeWidth={1.1}
                opacity={0.07}
                transform={`rotate(${deg} ${cx} ${cy})`}
              />
            ))}
          </g>
        </g>
      ) : backdropType === 'abyss' ? (
        <g>
          {/* Véu Ametista: ondas púrpura suaves + singularidade em degradê radial real (zero borda sólida) */}
          <path
            d={`M -200 360 Q 650 160 ${cx} 400 T ${SKY_W + 200} 320`}
            fill="none"
            stroke={accent}
            strokeWidth={140}
            className="obs-aurora-sway"
            filter="url(#nebulaBlur)"
          />
          <path
            d={`M -200 ${SKY_H - 340} Q 650 ${SKY_H - 150} ${cx} ${SKY_H - 390} T ${SKY_W + 200} ${SKY_H - 300}`}
            fill="none"
            stroke={secondary}
            strokeWidth={130}
            className="obs-aurora-sway"
            style={{ animationDelay: '2.5s' }}
            filter="url(#nebulaBlur)"
          />
          <polygon points={`${cx},170 ${cx + 820},${cy} ${cx},${SKY_H - 170} ${cx - 820},${cy}`} fill="none" stroke={accent} strokeWidth={1.2} strokeDasharray="8 14" opacity={0.15} />
          {/* Buraco Negro Arcano sutil em gradiente radial puro no canto superior direito */}
          <g transform="translate(2160, 275)">
            <circle cx={0} cy={0} r={155} fill="url(#obsBlackHoleAura)" />
            <g className="obs-star-spin" style={{ animationDuration: '24s' }}>
              <ellipse cx={0} cy={0} rx={124} ry={34} fill="none" stroke={secondary} strokeWidth={2.2} strokeDasharray="24 12" opacity={0.48} />
              <ellipse cx={0} cy={0} rx={94} ry={24} fill="none" stroke="#f5d0fe" strokeWidth={1.3} strokeDasharray="14 8" opacity={0.62} />
            </g>
            <circle cx={0} cy={0} r={42} fill="#04010a" opacity={0.95} />
          </g>
        </g>
      ) : backdropType === 'crown' ? (
        <g>
          {/* Coroa Áurea: mandala real dourada girando + véus de poeira de ouro + ondas */}
          <circle cx={cx} cy={cy} r={620} fill="none" stroke={accent} strokeWidth={1.5} strokeDasharray="16 10" opacity={0.18} />
          <circle cx={cx} cy={cy} r={920} fill="none" stroke={secondary} strokeWidth={1.2} strokeDasharray="8 14" opacity={0.14} />
          <circle cx={cx} cy={cy} r={340} fill="none" stroke={accent} strokeWidth={1.3} opacity={0.16} className="obs-wave-expand" />
          <g className="obs-star-spin" style={{ animationDuration: '110s' }}>
            {[0, 30, 60, 90, 120, 150, 180, 210, 240, 270, 300, 330].map((deg) => (
              <line
                key={deg}
                x1={cx}
                y1={cy - 180}
                x2={cx}
                y2={cy - 950}
                stroke={accent}
                strokeWidth={1.1}
                opacity={0.1}
                transform={`rotate(${deg} ${cx} ${cy})`}
              />
            ))}
          </g>
        </g>
      ) : (
        /* Mundo 1 • Nebulosa de Safira */
        <g>
          <ellipse
            cx={cx}
            cy={cy}
            rx={1160}
            ry={270}
            transform={`rotate(-16 ${cx} ${cy})`}
            fill={secondary}
            opacity={0.065}
            filter="url(#nebulaBlur)"
          />
          <g className="obs-spin-reverse" style={{ animationDuration: '145s' }}>
            <circle cx={cx} cy={cy} r={400} fill="none" stroke={accent} strokeWidth={1.1} strokeDasharray="6 12" opacity={0.15} />
            <circle cx={cx} cy={cy} r={710} fill="none" stroke={secondary} strokeWidth={1.1} strokeDasharray="6 14" opacity={0.13} />
            <circle cx={cx} cy={cy} r={1010} fill="none" stroke={accent} strokeWidth={1} strokeDasharray="4 16" opacity={0.1} />
          </g>
        </g>
      )}

      {/* Chuva Animada de Meteoros com Cauda em Degradê Linear Real */}
      {activeMeteors.map((m) => {
        const angleDeg = (Math.atan2(m.dy, m.dx) * 180) / Math.PI;
        return (
          <g key={m.id} transform={`translate(${m.x}, ${m.y})`}>
            <g
              className="obs-meteor-fly"
              style={{
                '--mdx': `${m.dx}px`,
                '--mdy': `${m.dy}px`,
                animationDuration: m.dur,
                animationDelay: m.delay,
              }}
            >
              <g transform={`rotate(${angleDeg})`}>
                <rect
                  x={-m.len}
                  y={-m.width}
                  width={m.len}
                  height={m.width * 2}
                  rx={m.width}
                  fill="url(#obsMeteorTailGrad)"
                  opacity={0.45}
                />
                <rect
                  x={-m.len * 0.72}
                  y={-m.width * 0.45}
                  width={m.len * 0.72}
                  height={m.width * 0.9}
                  rx={m.width * 0.5}
                  fill="url(#obsMeteorCoreGrad)"
                  opacity={0.95}
                />
                <circle cx={0} cy={0} r={m.width * 1.45} fill="#ffffff" />
              </g>
            </g>
          </g>
        );
      })}
    </g>
  );
}

// Desenha cada Galáxia no Mapa Estrelado do Universo ("Ver Tudo") — Espirais luminosas + luas cintilantes
function renderSpiralGalaxyVisualSvg(world) {
  const accent = world?.theme?.accentColor || '#38bdf8';
  const secondary = world?.theme?.secondaryColor || '#6366f1';
  const type = world?.theme?.backdropType || 'armillary';
  const unlocked = Boolean(world?.unlocked);
  const canOpen = Boolean(world?.canOpenFromMap);
  const spinDur = type === 'supernova' ? '28s' : type === 'crown' ? '36s' : '48s';
  const tiltDeg =
    type === 'spiral' ? -22 : type === 'supernova' ? 12 : type === 'abyss' ? -18 : type === 'crown' ? 6 : -14;

  return (
    <g transform={`rotate(${tiltDeg})`} opacity={unlocked ? 1 : canOpen ? 0.92 : 0.48}>
      <ellipse
        cx={0}
        cy={0}
        rx={type === 'abyss' ? 136 : type === 'crown' ? 128 : 114}
        ry={type === 'abyss' ? 46 : type === 'crown' ? 72 : 58}
        fill={secondary}
        opacity={type === 'crown' ? 0.22 : 0.16}
      />
      <ellipse
        cx={0}
        cy={0}
        rx={type === 'abyss' ? 100 : 86}
        ry={type === 'abyss' ? 30 : 46}
        fill={accent}
        opacity={0.2}
      />

      {/* Braços espirais girando lentamente */}
      <g className="obs-star-spin" style={{ animationDuration: spinDur }}>
        {type === 'supernova' ? (
          [0, 120, 240].map((deg) => (
            <g key={deg} transform={`rotate(${deg})`}>
              <path
                d="M 0 0 C 26 -24, 62 -18, 96 24 C 66 0, 34 4, 8 10 Z"
                fill={accent}
                opacity={0.48}
              />
              <path
                d="M 0 0 Q 48 -30 100 20"
                fill="none"
                stroke="#fde68a"
                strokeWidth={2.4}
                opacity={0.68}
                strokeLinecap="round"
              />
              <circle cx={68} cy={-8} r={2.5} fill="#ffffff" />
              <circle cx={90} cy={14} r={2.1} fill="#fb923c" />
            </g>
          ))
        ) : type === 'crown' ? (
          [0, 90, 180, 270].map((deg) => (
            <g key={deg} transform={`rotate(${deg})`}>
              <path
                d="M 0 0 C 32 -36, 78 -28, 108 22 C 74 -2, 38 -2, 10 10 Z"
                fill={accent}
                opacity={0.48}
              />
              <path
                d="M 0 0 Q 54 -34 104 16"
                fill="none"
                stroke="#fef08a"
                strokeWidth={2.4}
                opacity={0.78}
                strokeLinecap="round"
              />
              <circle cx={74} cy={-11} r={2.8} fill="#ffffff" />
              <circle cx={96} cy={8} r={2} fill="#fde047" />
            </g>
          ))
        ) : type === 'abyss' ? (
          <>
            <ellipse cx={0} cy={0} rx={122} ry={36} fill="none" stroke={accent} strokeWidth={3.2} opacity={0.6} />
            <ellipse cx={0} cy={0} rx={96} ry={25} fill="none" stroke={secondary} strokeWidth={2} opacity={0.65} strokeDasharray="10 8" />
            {[0, 180].map((deg) => (
              <g key={deg} transform={`rotate(${deg})`}>
                <path d="M 8 0 Q 58 -22 108 10" fill="none" stroke="#f5d0fe" strokeWidth={2.2} opacity={0.72} strokeLinecap="round" />
                <circle cx={80} cy={-6} r={2.4} fill="#ffffff" />
              </g>
            ))}
          </>
        ) : (
          [0, 180].map((deg) => (
            <g key={deg} transform={`rotate(${deg})`}>
              <path
                d="M 0 0 C 32 -34, 82 -26, 112 24 C 76 -4, 40 -2, 12 10 Z"
                fill={accent}
                opacity={0.42}
              />
              <path
                d="M 0 0 C 42 -26, 78 -14, 104 20"
                fill="none"
                stroke={secondary}
                strokeWidth={3.6}
                opacity={0.5}
                strokeLinecap="round"
              />
              <path
                d="M 0 0 C 36 -28, 76 -16, 108 22"
                fill="none"
                stroke="#ffffff"
                strokeWidth={1.4}
                opacity={0.82}
                strokeLinecap="round"
              />
              <circle cx={58} cy={-14} r={2.2} fill="#ffffff" />
              <circle cx={88} cy={4} r={1.8} fill="#bae6fd" />
              <circle cx={38} cy={-16} r={1.6} fill="#fde047" />
            </g>
          ))
        )}
      </g>

      {/* Anéis finos e satélites luminosos orbitando */}
      {type === 'armillary' && (
        <ellipse cx={0} cy={0} rx={124} ry={46} fill="none" stroke={accent} strokeWidth={1.2} strokeDasharray="6 6" opacity={0.58} />
      )}
      {type === 'spiral' && (
        <ellipse cx={0} cy={0} rx={124} ry={54} fill="none" stroke={accent} strokeWidth={1.2} strokeDasharray="10 8" opacity={0.6} />
      )}
      {type === 'supernova' && (
        <circle cx={0} cy={0} r={120} fill="none" stroke="#fb923c" strokeWidth={1.2} strokeDasharray="4 10" opacity={0.68} />
      )}
      {type === 'crown' && (
        <ellipse cx={0} cy={0} rx={128} ry={58} fill="none" stroke="#fde047" strokeWidth={1.5} strokeDasharray="12 5" opacity={0.78} />
      )}
    </g>
  );
}

// Partículas da explosão astral
const EXPLOSION_SPARKS = Array.from({ length: 34 }, (_, idx) => {
  const angle = (idx / 34) * Math.PI * 2 + (idx % 3) * 0.06;
  const dist = 165 + (idx % 6) * 42;
  return {
    id: idx,
    dx: Math.round(Math.cos(angle) * dist),
    dy: Math.round(Math.sin(angle) * dist),
    size: idx % 3 === 0 ? 4.2 : 2.5,
    color: idx % 2 === 0 ? '#fde68a' : '#7dd3fc',
  };
});

// Raios e poeira estelar para o espetáculo de Conclusão 100%
const CELEBRATION_RAYS = Array.from({ length: 24 }, (_, idx) => {
  const angle = (idx / 24) * Math.PI * 2;
  const inner = idx % 2 === 0 ? 28 : 42;
  const outer = idx % 2 === 0 ? 310 : 215;
  return {
    id: idx,
    x1: Math.round(Math.cos(angle) * inner),
    y1: Math.round(Math.sin(angle) * inner),
    x2: Math.round(Math.cos(angle) * outer),
    y2: Math.round(Math.sin(angle) * outer),
    major: idx % 2 === 0,
  };
});

const CELEBRATION_STARDUST = Array.from({ length: 46 }, (_, idx) => {
  const angle = (idx / 46) * Math.PI * 2 + (idx % 5) * 0.08;
  const dist = 130 + (idx % 7) * 52;
  const palette = ['#fde047', '#ffffff', '#38bdf8', '#c084fc', '#34d399', '#fbbf24'];
  return {
    id: idx,
    dx: Math.round(Math.cos(angle) * dist),
    dy: Math.round(Math.sin(angle) * dist),
    size: idx % 4 === 0 ? 5 : idx % 2 === 0 ? 3.4 : 2.2,
    delayMs: (idx % 8) * 45,
    color: palette[idx % palette.length],
  };
});

function ConstellationPowerBanner({
  constellation,
  variant = 'panel',
  onInspectConstellation = null,
}) {
  if (!constellation?.power) return null;
  const { power, powerState } = constellation;
  const isCompletion = power.kind === 'completion';
  const rewardGranted = Boolean(powerState?.completionRewardGranted && powerState?.completionRewardLabel);

  if (variant === 'hud') {
    return (
      <div
        data-sky-interactive="true"
        style={{ borderColor: `${constellation.accentColor || '#38bdf8'}66` }}
        className="pointer-events-auto max-w-xs sm:max-w-sm rounded-2xl border bg-zinc-950/88 backdrop-blur-xl px-3 py-2.5 shadow-[0_8px_30px_rgba(0,0,0,0.65)] flex flex-col gap-1.5"
      >
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-1.5 min-w-0">
            <span className="text-sm">{constellation.symbol}</span>
            <span className="text-[11px] font-black text-white truncate">{constellation.name}</span>
            <span className="text-[10px] font-mono font-bold text-amber-300 shrink-0">
              {constellation.litStarsCount}/{constellation.movieStarsCount}★
            </span>
          </div>
          <span
            className={`px-1.5 py-0.5 rounded-full text-[9px] font-black uppercase shrink-0 ${
              isCompletion
                ? 'bg-amber-400/20 border border-amber-300/45 text-amber-200'
                : 'bg-cyan-400/20 border border-cyan-300/45 text-cyan-200'
            }`}
          >
            {isCompletion ? 'Conclusão 100%' : 'Ativo Interno'}
          </span>
        </div>

        <div className="flex items-start gap-2">
          <span className="text-base leading-none mt-0.5">{power.icon}</span>
          <div className="min-w-0 flex-1">
            <div className="text-[11px] font-black text-amber-200 leading-tight">{power.title}</div>
            <p className="text-[10.5px] text-zinc-300 leading-snug mt-0.5">{power.description}</p>
          </div>
        </div>

        <div className="flex items-center justify-between gap-2 pt-0.5 border-t border-zinc-800/80">
          {rewardGranted ? (
            <span className="text-[10px] font-black text-emerald-300 truncate">
              ✓ {powerState.completionRewardLabel}
            </span>
          ) : (
            <span className="text-[10px] text-zinc-400 truncate">
              {constellation.universeIcon} {constellation.universeTitle}
            </span>
          )}
          {onInspectConstellation && (
            <button
              type="button"
              onClick={onInspectConstellation}
              className="text-[10px] font-black text-cyan-300 hover:text-cyan-200 shrink-0 cursor-pointer"
            >
              Ver estrelas →
            </button>
          )}
        </div>
      </div>
    );
  }

  return (
    <div
      style={{ borderColor: `${constellation.accentColor || '#6366f1'}55` }}
      className="rounded-2xl border bg-gradient-to-r from-indigo-950/55 via-zinc-950/90 to-slate-950/90 p-3.5 shadow-[0_0_24px_rgba(99,102,241,0.14)] flex flex-col sm:flex-row sm:items-center justify-between gap-3"
    >
      <div className="flex items-start gap-3 min-w-0">
        <div
          style={{
            borderColor: `${constellation.accentColor || '#38bdf8'}66`,
            background: `${constellation.accentColor || '#38bdf8'}18`,
          }}
          className="w-11 h-11 rounded-xl border flex flex-col items-center justify-center shrink-0"
        >
          <span className="text-lg leading-none">{power.icon}</span>
        </div>

        <div className="min-w-0 flex flex-col gap-1">
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-xs font-black text-white">
              {constellation.symbol} {constellation.name}
            </span>
            <span className="text-xs font-black text-amber-300">• {power.title}</span>
            <span
              className={`px-2 py-0.5 rounded-full text-[10px] font-black uppercase ${
                isCompletion
                  ? 'bg-amber-400/20 border border-amber-300/45 text-amber-200'
                  : 'bg-cyan-400/20 border border-cyan-300/45 text-cyan-200'
              }`}
            >
              {isCompletion ? 'Efeito de Conclusão 100%' : 'Poder Ativo Interno'}
            </span>
            <span className="text-[11px] font-bold text-indigo-300">
              {constellation.universeIcon} {constellation.universeTitle}
            </span>
          </div>
          <p className="text-xs text-zinc-200 leading-relaxed">{power.description}</p>
          {rewardGranted && (
            <div className="inline-flex items-center gap-1.5 w-fit px-2.5 py-0.5 rounded-full bg-emerald-500/15 border border-emerald-400/45 text-emerald-200 text-[10px] font-black mt-0.5">
              ✓ {powerState.completionRewardLabel}
            </div>
          )}
        </div>
      </div>

      {onInspectConstellation && (
        <button
          type="button"
          onClick={onInspectConstellation}
          className="px-3.5 py-2 rounded-xl bg-indigo-500/20 hover:bg-indigo-500/30 border border-indigo-400/45 text-indigo-200 text-xs font-black shrink-0 cursor-pointer transition"
        >
          Inspecionar Constelação →
        </button>
      )}
    </div>
  );
}

function CelestialStarGlyph({ state = 'empty', size = 'md' }) {
  const dim =
    size === 'sm' ? 'w-3.5 h-3.5' : size === 'lg' ? 'w-7 h-7' : 'w-5 h-5';
  const isLit = state === 'lit';
  const isPreview = state === 'free_preview';
  return (
    <svg
      viewBox="0 0 24 24"
      className={`${dim} shrink-0 ${
        isLit
          ? 'drop-shadow-[0_0_8px_rgba(250,204,21,0.8)]'
          : isPreview
            ? 'drop-shadow-[0_0_6px_rgba(56,189,248,0.65)]'
            : ''
      }`}
    >
      <polygon
        points="12 2.4 14.95 8.38 21.55 9.34 16.77 14 17.9 20.57 12 17.46 6.1 20.57 7.23 14 2.45 9.34 9.05 8.38"
        fill={
          isLit
            ? '#fde047'
            : isPreview
              ? 'rgba(56,189,248,0.28)'
              : 'rgba(24,24,27,0.85)'
        }
        stroke={isLit ? '#f59e0b' : isPreview ? '#67e8f9' : '#52525b'}
        strokeWidth={isLit ? 1.5 : 1.7}
        strokeLinejoin="round"
        strokeDasharray={isPreview ? '3 2' : undefined}
      />
    </svg>
  );
}

function GalaxyDrawCockpit({
  activeGalaxyNumber,
  progression,
  astralWallet,
  universeOptionsCount,
  busyAction,
  onGenerate,
  onUseFreeStar,
  onSelectNextGalaxy,
  onOpenNextGalaxy,
}) {
  const freeStarsRemaining = Math.max(0, Number(astralWallet?.freeStarsRemaining ?? 0));
  const maxFreeStarsBank = Math.max(1, Number(astralWallet?.maxFreeStarsBank ?? 4));
  const isGalaxyFull = Boolean(progression?.isGalaxyFull);
  const canStepUnlock = Boolean(progression?.canGenerateNext);
  const hasFreeStar = freeStarsRemaining >= 1;
  const canDrawNormal = !isGalaxyFull && canStepUnlock && universeOptionsCount > 0 && !busyAction;
  const canUseFreeStar = !isGalaxyFull && !canStepUnlock && hasFreeStar && !busyAction;

  const constellationsCount = Number(progression?.constellationsCount || 0);
  const maxConstellations = Number(progression?.maxConstellations || 10);
  const nextSlotNum = Math.min(maxConstellations, constellationsCount + 1);
  const reqCum = Number(progression?.requiredCumulativeForNext || 0);
  const litMovies = Number(progression?.litPendingMovies || 0);
  const bonusStars = Number(progression?.bonusUnlockStars || 0);
  const effectiveStars = Number(progression?.effectiveUnlockStars ?? litMovies);
  const remStars = Number(progression?.moviesRemainingForNext || 0);
  const stepTotal = Number(progression?.stepStarsTotal ?? progression?.incrementForNext ?? 0);
  const stepCollected = Number(progression?.stepStarsCollected ?? 0);

  let overallStatusPill = {
    label: 'Liberada para Gerar!',
    cls: 'bg-emerald-500/20 border-emerald-400/60 text-emerald-200 shadow-[0_0_16px_rgba(16,185,129,0.22)]',
    showBadgeOne: true,
  };
  let buttonLabel = `✨ Gerar Constelação (#${nextSlotNum}/${maxConstellations})`;

  if (busyAction === 'generate') {
    buttonLabel = 'Explodindo no Céu...';
  } else if (isGalaxyFull) {
    overallStatusPill = {
      label: `✦ Céu Completo (${maxConstellations}/${maxConstellations})`,
      cls: 'bg-cyan-500/20 border-cyan-400/50 text-cyan-200',
      showBadgeOne: false,
    };
    buttonLabel = `✦ Galáxia Completa (${maxConstellations}/${maxConstellations})`;
  } else if (!canStepUnlock) {
    overallStatusPill = {
      label:
        remStars === 1
          ? '🔒 Falta coletar 1 estrela'
          : `🔒 Faltam coletar ${remStars} estrelas`,
      cls: 'bg-amber-500/15 border-amber-400/50 text-amber-200',
      showBadgeOne: false,
    };
    buttonLabel =
      remStars === 1 ? '🔒 Colete +1 ★ na Galáxia' : `🔒 Colete +${remStars} ★ na Galáxia`;
  }

  return (
    <div id="observatory-draw-hub" className="grid grid-cols-1 lg:grid-cols-12 gap-3">
      {/* Central por Estrelas Coletáveis (zero Carta Astral, zero barra) */}
      <div className="lg:col-span-8 relative overflow-hidden rounded-2xl border border-cyan-500/35 bg-gradient-to-br from-[#040d21]/95 via-zinc-950/95 to-indigo-950/65 p-4 sm:p-5 flex flex-col justify-between gap-4 shadow-[0_0_28px_rgba(34,211,238,0.1)]">
        <div className="flex flex-wrap items-start justify-between gap-2.5">
          <div className="flex items-start gap-3 min-w-0">
            <span className="w-10 h-10 rounded-xl bg-amber-500/15 border border-amber-400/45 flex items-center justify-center shrink-0 shadow-inner">
              <CelestialStarGlyph state={canStepUnlock || isGalaxyFull ? 'lit' : 'free_preview'} size="md" />
            </span>
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <h3 className="text-xs sm:text-sm font-black uppercase tracking-wider text-white">
                  {isGalaxyFull
                    ? `Galáxia ${activeGalaxyNumber} • ${maxConstellations}/${maxConstellations} Constelações`
                    : `Estrelas p/ Liberar Constelação #${nextSlotNum}/${maxConstellations}`}
                </h3>
                {!isGalaxyFull && progression?.nextPendingRange && (
                  <span className="px-2 py-0.5 rounded-full bg-indigo-500/15 border border-indigo-400/40 text-indigo-200 text-[10px] font-black">
                    {progression.nextPendingRange.min}–{progression.nextPendingRange.max} filmes
                  </span>
                )}
              </div>
              <p className="text-[11px] text-zinc-400 mt-0.5 leading-snug">
                {isGalaxyFull
                  ? `Todas as ${maxConstellations} constelações desta Galáxia estão no céu. Complete os selos do Portal ao lado!`
                  : 'Quanto mais constelações você tem no céu, mais estrelas precisa coletar — colha filmes da Galáxia ou use sua 🌟 Estrela Gratuita (dias 1 e 15).'}
              </p>
            </div>
          </div>

          <span
            className={`px-2.5 py-1 rounded-full border text-[10.5px] font-black shrink-0 inline-flex items-center gap-1.5 ${overallStatusPill.cls}`}
          >
            {overallStatusPill.showBadgeOne && (
              <span className="w-4 h-4 rounded-full bg-amber-300 text-slate-950 text-[10px] font-black flex items-center justify-center">
                1
              </span>
            )}
            <span>{overallStatusPill.label}</span>
          </span>
        </div>

        {/* Coletor Visual de Estrelas */}
        {isGalaxyFull ? (
          <div className="rounded-2xl border border-cyan-400/35 bg-cyan-950/20 px-4 py-3 flex flex-wrap items-center justify-between gap-2 text-xs">
            <span className="font-bold text-cyan-100">
              ✦ Céu completo! Ilumine {progression.portalTargetIlluminated || 5}/10 constelações em 100% ou{' '}
              {progression.portalMoviesPctTarget || 50}% dos filmes para abrir o Portal.
            </span>
            <span className="font-mono font-black text-amber-300">
              {progression.illuminatedCount}/{maxConstellations} ✦ ({progression.galaxyMoviesPct}%)
            </span>
          </div>
        ) : (
          <div
            className={`rounded-2xl border p-3.5 flex flex-col gap-3 transition ${
              canStepUnlock
                ? 'border-emerald-400/60 bg-gradient-to-r from-emerald-950/35 via-zinc-900/80 to-cyan-950/30 shadow-[0_0_24px_rgba(16,185,129,0.12)]'
                : 'border-amber-400/40 bg-zinc-900/75'
            }`}
          >
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="text-[11px] font-black uppercase tracking-wider text-zinc-100 flex items-center gap-1.5">
                {canStepUnlock ? (
                  <CheckCircle2 className="w-4 h-4 text-emerald-300 shrink-0" />
                ) : (
                  <Lock className="w-4 h-4 text-amber-300 shrink-0" />
                )}
                <span>
                  {canStepUnlock
                    ? `Estrelas da Constelação #${nextSlotNum} Completas!`
                    : `Colete ${stepTotal} Estrela(s) para Liberar #${nextSlotNum}`}
                </span>
              </span>
              <span className="text-[11px] font-mono font-black text-amber-200">
                Total na Galáxia: ★ {effectiveStars}/{reqCum}
                {bonusStars > 0 ? ` (${litMovies}🎬 + ${bonusStars}🌟)` : ''}
              </span>
            </div>

            {stepTotal === 0 ? (
              <div className="rounded-xl border border-emerald-400/50 bg-emerald-500/10 px-3.5 py-2.5 flex items-center gap-2.5">
                <CelestialStarGlyph state="lit" size="md" />
                <span className="text-xs font-black text-emerald-200">
                  A 1ª constelação de toda Galáxia já nasce liberada gratuitamente!
                </span>
              </div>
            ) : (
              <div className="flex flex-wrap items-center gap-2">
                {Array.from({ length: stepTotal }, (_, idx) => {
                  const isLit = idx < stepCollected;
                  const isNextFillable = !isLit && idx === stepCollected && canUseFreeStar;
                  if (isNextFillable) {
                    return (
                      <button
                        key={idx}
                        type="button"
                        onClick={onUseFreeStar}
                        title={`Clique para inserir 1 🌟 Estrela Gratuita aqui (${freeStarsRemaining} disponível(is))`}
                        className="group min-w-[74px] flex-1 max-w-[120px] rounded-xl border border-dashed border-cyan-300/80 bg-gradient-to-b from-cyan-950/60 to-indigo-950/50 px-2.5 py-2 flex flex-col items-center gap-1 cursor-pointer hover:scale-[1.03] hover:border-amber-300 transition shadow-[0_0_14px_rgba(34,211,238,0.18)]"
                      >
                        <CelestialStarGlyph state="free_preview" size="lg" />
                        <span className="text-[9.5px] font-black text-cyan-200 group-hover:text-amber-200 whitespace-nowrap">
                          +1 🌟 Gratuita
                        </span>
                      </button>
                    );
                  }
                  return (
                    <div
                      key={idx}
                      title={
                        isLit
                          ? `Estrela ${idx + 1}/${stepTotal} coletada!`
                          : 'Assista 1 filme das constelações da Galáxia ou use 1 🌟 Estrela Gratuita'
                      }
                      className={`min-w-[64px] flex-1 max-w-[120px] rounded-xl border px-2.5 py-2 flex flex-col items-center gap-1 transition ${
                        isLit
                          ? 'border-amber-300/75 bg-gradient-to-b from-amber-500/20 to-amber-950/35 shadow-[0_0_14px_rgba(251,191,36,0.2)]'
                          : 'border-zinc-800 bg-zinc-950/80 opacity-85'
                      }`}
                    >
                      <CelestialStarGlyph state={isLit ? 'lit' : 'empty'} size="lg" />
                      <span
                        className={`text-[9.5px] font-black whitespace-nowrap ${
                          isLit ? 'text-amber-200' : 'text-zinc-500'
                        }`}
                      >
                        {isLit ? 'Coletada' : `Falta #${idx + 1}`}
                      </span>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        )}

        {/* Área de Ação: Estrela Gratuita (dias 1 e 15) + Botão Gerar Constelação com Notificação 1 */}
        <div className="flex flex-col gap-2.5 pt-1 border-t border-zinc-800/80">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
            <div
              title={`Você recebe +1 🌟 Estrela Gratuita nos dias 1 e 15 de cada mês (máx. ${maxFreeStarsBank}). Próxima: ${astralWallet?.nextResetLabel}`}
              className={`flex-1 rounded-xl border px-3 py-2 flex flex-wrap items-center justify-between gap-2 ${
                canUseFreeStar
                  ? 'border-amber-400/50 bg-gradient-to-r from-amber-950/30 to-cyan-950/25'
                  : 'border-zinc-800 bg-zinc-900/65'
              }`}
            >
              <div className="flex items-center gap-2 min-w-0">
                <span className="text-base shrink-0">🌟</span>
                <div className="min-w-0">
                  <div className="text-[11px] font-black text-amber-200 flex items-center gap-1.5 flex-wrap">
                    <span>Estrela Gratuita (Dias 1 e 15)</span>
                    <span className="inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded-full bg-amber-500/15 border border-amber-400/40 text-amber-100 text-[10px] font-mono">
                      {freeStarsRemaining}/{maxFreeStarsBank}
                    </span>
                  </div>
                  <div className="text-[10px] text-zinc-400 truncate">
                    Próxima gratuita: {astralWallet?.nextResetLabel || 'Dia 1 ou 15'}
                  </div>
                </div>
              </div>

              {canUseFreeStar && (
                <button
                  type="button"
                  onClick={onUseFreeStar}
                  className="px-3 py-1.5 rounded-lg bg-gradient-to-r from-amber-400 to-yellow-300 hover:brightness-110 text-slate-950 font-black text-[10.5px] uppercase tracking-wider cursor-pointer shadow-md shadow-amber-500/20 shrink-0 transition"
                >
                  {busyAction === 'use_free_star' ? 'Coletando...' : '🌟 Coletar +1 Estrela'}
                </button>
              )}
            </div>

            <button
              type="button"
              disabled={!canDrawNormal}
              onClick={onGenerate}
              className={`relative w-full sm:w-auto sm:min-w-[245px] py-3 px-5 rounded-xl font-black text-xs uppercase tracking-wider flex items-center justify-center gap-2 transition shrink-0 ${
                canDrawNormal
                  ? 'bg-gradient-to-r from-cyan-400 via-sky-400 to-emerald-400 hover:brightness-110 text-slate-950 cursor-pointer shadow-lg shadow-cyan-500/25'
                  : 'bg-zinc-900 border border-zinc-800 text-zinc-400 opacity-65 cursor-not-allowed'
              }`}
            >
              {canStepUnlock && !isGalaxyFull && (
                <span className="absolute -top-2 -right-2 min-w-[22px] h-[22px] px-1 rounded-full bg-amber-300 border-2 border-zinc-950 text-slate-950 text-[11px] font-black flex items-center justify-center shadow-lg animate-bounce">
                  1
                </span>
              )}
              <Sparkles className="w-4 h-4 shrink-0" />
              <span>{buttonLabel}</span>
            </button>
          </div>

          <div className="flex flex-wrap items-center gap-1.5 text-[10px]">
            <span className="text-zinc-500 font-black uppercase tracking-wider mr-0.5">
              Ajustes pós-geração:
            </span>
            <span
              title={`Usada dentro de constelações já abertas (0 estrelas colhidas) para re-sortear forma e universo. Recarrega +1 todo dia 1º (${astralWallet?.prismNextResetLabel}).`}
              className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-lg border font-bold ${
                Number(astralWallet?.constellationPrismsRemaining ?? 0) > 0
                  ? 'bg-fuchsia-500/15 border-fuchsia-400/45 text-fuchsia-200'
                  : 'bg-zinc-900 border-zinc-800 text-zinc-400'
              }`}
            >
              <span>🧭 Prisma:</span>
              <span className="font-mono font-black">
                {astralWallet?.constellationPrismsRemaining ?? 0}/{astralWallet?.maxPrismsBank ?? 2}
              </span>
              <span className="opacity-70">(dia 1º)</span>
            </span>

            <span
              title={`Usada para trocar 1 estrela pendente por outro nó disponível do mesmo universo. Recarrega +1 nos dias 1 e 15 (${astralWallet?.nextResetLabel}).`}
              className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-lg border font-bold ${
                Number(astralWallet?.starSwapTokensRemaining ?? 0) > 0
                  ? 'bg-violet-500/15 border-violet-400/45 text-violet-200'
                  : 'bg-zinc-900 border-zinc-800 text-zinc-400'
              }`}
            >
              <span>✨ Centelha:</span>
              <span className="font-mono font-black">
                {astralWallet?.starSwapTokensRemaining ?? 0}/{astralWallet?.maxStarSwapsBank ?? 4}
              </span>
              <span className="opacity-70">(dias 1/15)</span>
            </span>
          </div>
        </div>
      </div>

      {/* Portal Intergaláctico com Notificação 1 quando pronto */}
      <div
        className={`relative lg:col-span-4 rounded-2xl border p-4 flex flex-col justify-between gap-3 transition ${
          progression.canOpenNextGalaxy
            ? 'border-amber-400/75 bg-gradient-to-br from-amber-950/45 via-zinc-950 to-emerald-950/40 shadow-[0_0_25px_rgba(251,191,36,0.2)]'
            : 'border-zinc-800/90 bg-zinc-950/80'
        }`}
      >
        <div className="flex items-center justify-between gap-2">
          <span className="text-[11px] font-black uppercase tracking-wider text-amber-300">
            🌌 Portal da Galáxia {activeGalaxyNumber + 1}
          </span>
          {progression.nextGalaxyExists ? (
            <button
              type="button"
              onClick={onSelectNextGalaxy}
              className="px-2.5 py-1 rounded-lg bg-cyan-500/20 hover:bg-cyan-500/30 border border-cyan-400/50 text-cyan-200 text-[10px] font-black cursor-pointer"
            >
              Ir p/ G{activeGalaxyNumber + 1} ›
            </button>
          ) : progression.canOpenNextGalaxy ? (
            <button
              type="button"
              disabled={Boolean(busyAction)}
              onClick={onOpenNextGalaxy}
              className="relative px-3 py-1 rounded-lg bg-gradient-to-r from-amber-400 to-yellow-300 hover:brightness-110 text-zinc-950 text-[10.5px] font-black cursor-pointer shadow-lg shadow-amber-500/30"
            >
              <span className="absolute -top-2 -right-2 min-w-[18px] h-[18px] px-1 rounded-full bg-rose-500 border border-zinc-950 text-white text-[9.5px] font-black flex items-center justify-center animate-bounce">
                1
              </span>
              🚀 Abrir Galáxia {activeGalaxyNumber + 1}
            </button>
          ) : (
            <span className="text-[10px] font-bold text-zinc-500">🔒 Portal Selado</span>
          )}
        </div>

        <p className="text-[11px] text-zinc-400 leading-snug">
          Complete as 10 constelações no céu e ilumine {progression.portalTargetIlluminated || 5}/10 em 100% ou{' '}
          {progression.portalMoviesPctTarget || 50}% dos filmes para expandir o mapa.
        </p>

        <div className="grid grid-cols-2 gap-2 text-[10.5px]">
          <div
            className={`rounded-xl border px-2.5 py-2 flex flex-col gap-0.5 ${
              progression.isGalaxyFull
                ? 'border-emerald-400/50 bg-emerald-500/10 text-emerald-200'
                : 'border-zinc-800 bg-zinc-900/70 text-zinc-300'
            }`}
          >
            <span className="text-[9.5px] font-black uppercase opacity-75">1. Constelações</span>
            <span className="font-mono font-black text-xs">
              {constellationsCount}/{maxConstellations} {progression.isGalaxyFull ? '✓' : ''}
            </span>
          </div>
          <div
            className={`rounded-xl border px-2.5 py-2 flex flex-col gap-0.5 ${
              progression.portalReadyByConstellations || progression.portalReadyByMovies
                ? 'border-amber-400/55 bg-amber-500/15 text-amber-200'
                : 'border-zinc-800 bg-zinc-900/70 text-zinc-300'
            }`}
          >
            <span className="text-[9.5px] font-black uppercase opacity-75">
              2. 100% ou {progression.portalMoviesPctTarget || 50}%
            </span>
            <span className="font-mono font-black text-xs">
              {progression.illuminatedCount}/{progression.portalTargetIlluminated || 5} ✦ • {progression.galaxyMoviesPct}%
            </span>
          </div>
        </div>
      </div>
    </div>
  );
}

function GalaxyConstellationSlotCard({
  step,
  constellations,
  constellationsCount,
  litPendingMovies,
  selectedConstellationId,
  onFocusConstellation,
  onScrollToDrawHub,
}) {
  if (step.isCreated) {
    const matched =
      constellations.find((c) => Number(c.id) === Number(step.constellationId)) ||
      constellations[step.slotNumber - 1] ||
      null;
    const isLit = Boolean(step.isIlluminated || matched?.status === 'illuminated');
    const active = matched && Number(selectedConstellationId) === Number(matched.id);
    const litCount = Number(matched?.litStarsCount ?? step.litStarsCount ?? 0);
    const totalCount = Math.max(1, Number(matched?.movieStarsCount ?? step.movieStarsCount ?? 1));
    const readyCount = Number(matched?.readyStarsCount ?? step.readyStarsCount ?? 0);
    const pct = Number(
      matched?.progressPct ?? step.constellationProgressPct ?? Math.round((litCount / totalCount) * 100)
    );
    const conName = matched?.name || step.constellationName || `Slot #${step.slotNumber}`;
    const conSymbol = matched?.symbol || step.constellationSymbol || '✨';
    const universeTitle = matched?.universeTitle || step.universeTitle || 'Universo';

    return (
      <button
        type="button"
        onClick={() => matched && onFocusConstellation?.(matched)}
        title={`${conSymbol} ${conName} (${universeTitle}) • ${litCount}/${totalCount} estrelas iluminadas`}
        className={`rounded-2xl border p-2.5 text-left flex flex-col justify-between gap-1.5 cursor-pointer transition ${
          active
            ? isLit
              ? 'border-amber-300 bg-amber-500/20 shadow-[0_0_18px_rgba(251,191,36,0.22)]'
              : 'border-cyan-300 bg-cyan-500/20 shadow-[0_0_18px_rgba(34,211,238,0.2)]'
            : isLit
              ? 'border-amber-400/50 bg-amber-950/20 hover:border-amber-300'
              : readyCount > 0
                ? 'border-emerald-400/60 bg-emerald-950/20 hover:border-emerald-300'
                : 'border-zinc-800 bg-zinc-900/75 hover:border-cyan-400/50'
        }`}
      >
        <div className="flex items-center justify-between gap-1">
          <span className="text-[10px] font-mono font-black text-zinc-400">#{step.slotNumber}</span>
          {isLit ? (
            <span className="px-1.5 py-0.5 rounded-full bg-amber-400 text-zinc-950 text-[9px] font-black">
              ✦ 100%
            </span>
          ) : readyCount > 0 ? (
            <span className="px-1.5 py-0.5 rounded-full bg-emerald-400/25 border border-emerald-300/60 text-emerald-200 text-[9px] font-black animate-pulse">
              ✨ {readyCount} pronta!
            </span>
          ) : (
            <span className="text-[10px] font-mono font-bold text-cyan-300">
              {litCount}/{totalCount}★
            </span>
          )}
        </div>

        <div className="min-w-0">
          <div className="text-xs font-black text-white truncate">
            {conSymbol} {conName}
          </div>
          <div className="text-[10px] text-zinc-400 truncate">{universeTitle}</div>
        </div>

        <div className="h-1.5 rounded-full bg-zinc-950 border border-zinc-800/90 overflow-hidden">
          <div
            style={{ width: `${Math.min(100, Math.max(0, pct))}%` }}
            className={`h-full rounded-full transition-all duration-500 ${
              isLit
                ? 'bg-gradient-to-r from-amber-400 to-yellow-200'
                : readyCount > 0
                  ? 'bg-gradient-to-r from-emerald-400 to-cyan-300'
                  : 'bg-gradient-to-r from-cyan-400 to-indigo-400'
            }`}
          />
        </div>
      </button>
    );
  }

  if (step.isUnlockedNow) {
    return (
      <button
        type="button"
        onClick={onScrollToDrawHub}
        title={`Slot #${step.slotNumber} liberado (${step.minMovies}–${step.maxMovies} filmes)! Clique para gerar acima.`}
        className="relative rounded-2xl border border-emerald-400/75 bg-gradient-to-br from-emerald-950/45 via-zinc-900/90 to-cyan-950/40 p-2.5 text-left flex flex-col justify-between gap-1.5 cursor-pointer shadow-[0_0_20px_rgba(16,185,129,0.2)] hover:brightness-110 transition"
      >
        <span className="absolute -top-2 -right-1.5 min-w-[20px] h-5 px-1 rounded-full bg-amber-300 border-2 border-zinc-950 text-slate-950 text-[10px] font-black flex items-center justify-center shadow animate-bounce">
          1
        </span>
        <div className="flex items-center justify-between gap-1">
          <span className="text-[10px] font-mono font-black text-emerald-300">#{step.slotNumber}</span>
          <span className="px-1.5 py-0.5 rounded-full bg-emerald-400 text-zinc-950 text-[9px] font-black">
            🔓 Liberada!
          </span>
        </div>

        <div className="min-w-0">
          <div className="text-xs font-black text-emerald-100 truncate">Pronta p/ Gerar</div>
          <div className="text-[10px] text-emerald-200/80 truncate">
            {step.minMovies}–{step.maxMovies} filmes
          </div>
        </div>

        <div className="flex items-center justify-between gap-1 pt-0.5">
          <div className="flex items-center gap-0.5">
            {Number(step.stepStarsTotal || step.incrementRequired || 0) === 0 ? (
              <CelestialStarGlyph state="lit" size="sm" />
            ) : (
              Array.from({ length: Number(step.stepStarsTotal || step.incrementRequired) }, (_, sIdx) => (
                <CelestialStarGlyph key={sIdx} state="lit" size="sm" />
              ))
            )}
          </div>
          <span className="text-[9.5px] font-black text-emerald-300">Gerar →</span>
        </div>
      </button>
    );
  }

  // Constelação bloqueada: exibe Estrelas Coletáveis individuais em vez de barra
  const cumReq = Math.max(0, Number(step.cumulativeRequired || 0));
  const remaining = Math.max(0, Number(step.remainingMovies ?? Math.max(0, cumReq - litPendingMovies)));
  const totalStepStars = Math.max(0, Number(step.stepStarsTotal ?? step.incrementRequired ?? 0));
  const collectedStepStars = Math.max(0, Math.min(totalStepStars, Number(step.stepStarsCollected ?? 0)));
  const waitingPrevSlot = remaining === 0;
  const isNextLocked = Boolean(step.isCurrentTarget) && !waitingPrevSlot;

  return (
    <div
      title={
        waitingPrevSlot
          ? `Constelação #${step.slotNumber} (${step.minMovies}–${step.maxMovies} filmes): estrelas completas! Gere a #${constellationsCount + 1} antes.`
          : `Constelação #${step.slotNumber} (${step.minMovies}–${step.maxMovies} filmes): ${litPendingMovies} de ${cumReq} estrelas na Galáxia. Falta(m) ${remaining} estrela(s) para liberar!`
      }
      className={`rounded-2xl border p-2.5 flex flex-col justify-between gap-1.5 transition ${
        waitingPrevSlot
          ? 'border-indigo-400/50 bg-indigo-950/20'
          : isNextLocked
            ? 'border-amber-400/55 bg-gradient-to-br from-amber-950/25 via-zinc-900/90 to-zinc-950 shadow-[0_0_16px_rgba(251,191,36,0.1)]'
            : 'border-zinc-800/90 bg-zinc-950/75 opacity-90'
      }`}
    >
      <div className="flex items-center justify-between gap-1">
        <span className="text-[10px] font-mono font-black text-zinc-400">#{step.slotNumber}</span>
        {waitingPrevSlot ? (
          <span className="px-1.5 py-0.5 rounded-full bg-indigo-500/20 border border-indigo-400/45 text-indigo-200 text-[9px] font-black">
            ⏳ Após #{constellationsCount + 1}
          </span>
        ) : isNextLocked ? (
          <span className="px-1.5 py-0.5 rounded-full bg-amber-500/20 border border-amber-400/55 text-amber-200 text-[9px] font-black">
            🎯 {remaining === 1 ? 'Falta 1★' : `Faltam ${remaining}★`}
          </span>
        ) : (
          <span className="px-1.5 py-0.5 rounded-full bg-zinc-900 border border-zinc-700/80 text-zinc-300 text-[9px] font-black inline-flex items-center gap-1">
            <Lock className="w-2.5 h-2.5 text-zinc-400" />
            {remaining === 1 ? '1★' : `${remaining}★`}
          </span>
        )}
      </div>

      <div className="min-w-0">
        <div
          className={`text-[11.5px] font-black truncate ${
            isNextLocked ? 'text-amber-100' : waitingPrevSlot ? 'text-indigo-200' : 'text-zinc-300'
          }`}
        >
          {waitingPrevSlot
            ? 'Estrelas OK'
            : isNextLocked
              ? 'Próxima a Liberar'
              : 'Constelação Bloqueada'}
        </div>
        <div className="text-[9.5px] text-zinc-400 truncate">
          {step.minMovies}–{step.maxMovies} filmes • {totalStepStars}★ neste degrau
        </div>
      </div>

      <div className="flex flex-col gap-1">
        <div className="flex flex-wrap items-center gap-0.5">
          {Array.from({ length: totalStepStars }, (_, sIdx) => (
            <CelestialStarGlyph
              key={sIdx}
              state={waitingPrevSlot || sIdx < collectedStepStars ? 'lit' : 'empty'}
              size="sm"
            />
          ))}
        </div>
        <div className="flex items-center justify-between text-[9.5px] font-mono font-bold">
          <span className={isNextLocked ? 'text-amber-200' : 'text-zinc-400'}>
            ★ {litPendingMovies}/{cumReq}
          </span>
          <span className={isNextLocked ? 'text-amber-300' : 'text-zinc-500'}>
            {collectedStepStars}/{totalStepStars}★
          </span>
        </div>
      </div>
    </div>
  );
}

function LockedWorldTelemetry({ world, highestGalaxyNumber }) {
  const up = world?.unlockProgress || {};
  const isFrontier = Boolean(up.isFrontierNext ?? world?.isFrontierNext);
  const prereqNum = Number(up.prerequisiteGalaxyNumber || Math.max(1, (world?.galaxyNumber || 2) - 1));
  const cCur = Number(up.constellationsCurrent || 0);
  const cTarget = Number(up.constellationsTarget || 10);
  const cMiss = Number(up.constellationsMissing ?? Math.max(0, cTarget - cCur));
  const cPct = Number(up.constellationsPct || 0);
  const iCur = Number(up.illuminatedCurrent || 0);
  const iTarget = Number(up.illuminatedTarget || 5);
  const iMiss = Number(up.illuminatedMissing ?? Math.max(0, iTarget - iCur));
  const iPct = Number(up.illuminatedPct || 0);
  const mCur = Number(up.moviesPctCurrent || 0);
  const mTarget = Number(up.moviesPctTarget || 50);
  const mRelPct = Number(up.moviesRelPct || 0);
  const mMiss = Math.max(0, mTarget - mCur);
  const overallPct = Number(up.overallPct || 0);
  const hopsAway = Math.max(1, Number(world?.galaxyNumber || 2) - Number(highestGalaxyNumber || 1));

  return (
    <div className="flex flex-col gap-3.5">
      <div className="grid grid-cols-1 md:grid-cols-3 gap-3.5">
        {isFrontier ? (
          <>
            {/* Requisito 1: Constelações no Mundo Anterior */}
            <div className="rounded-2xl border border-cyan-500/35 bg-zinc-900/70 p-4 flex flex-col justify-between gap-2.5">
              <div className="flex items-center justify-between text-xs gap-2">
                <span className="font-black text-cyan-200">
                  1. Constelações na G{prereqNum}
                </span>
                <span
                  className={`px-2 py-0.5 rounded-full text-[10px] font-mono font-black ${
                    cMiss === 0
                      ? 'bg-emerald-400/20 border border-emerald-400/50 text-emerald-200'
                      : 'bg-zinc-950 border border-zinc-700 text-cyan-200'
                  }`}
                >
                  {cCur}/{cTarget} {cMiss === 0 ? '✓' : `(${cPct}%)`}
                </span>
              </div>

              <div className="grid grid-cols-10 gap-1">
                {Array.from({ length: cTarget }, (_, idx) => {
                  const filled = idx < cCur;
                  return (
                    <div
                      key={idx}
                      className={`h-3.5 rounded border transition ${
                        filled
                          ? 'bg-cyan-400/80 border-cyan-200 shadow-[0_0_8px_rgba(34,211,238,0.4)]'
                          : 'bg-zinc-950 border-zinc-800'
                      }`}
                    />
                  );
                })}
              </div>

              <div className="text-[10.5px] font-bold">
                {cMiss === 0 ? (
                  <span className="text-emerald-300">✓ Todas as 10 constelações sorteadas!</span>
                ) : (
                  <span className="text-amber-200">
                    🔒 Falta criar +{cMiss} constelação(ões) na Galáxia {prereqNum}
                  </span>
                )}
              </div>
            </div>

            {/* Requisito 2: Maestria (100% ou % Filmes) */}
            <div className="rounded-2xl border border-amber-500/35 bg-zinc-900/70 p-4 flex flex-col justify-between gap-2.5">
              <div className="flex items-center justify-between text-xs gap-2">
                <span className="font-black text-amber-200">
                  2. Maestria na G{prereqNum} (1 deles)
                </span>
                <span className="font-mono font-black text-amber-300 text-[10.5px]">
                  {Math.max(iPct, mRelPct)}%
                </span>
              </div>

              <div className="flex flex-col gap-2">
                <div>
                  <div className="flex items-center justify-between text-[10px] font-bold mb-1">
                    <span className="text-zinc-300">Constelações 100%</span>
                    <span className="font-mono text-amber-300">
                      {iCur}/{iTarget} ✦
                    </span>
                  </div>
                  <div className="h-2 rounded-full bg-zinc-950 border border-zinc-800 overflow-hidden">
                    <div
                      style={{ width: `${iPct}%` }}
                      className="h-full rounded-full bg-gradient-to-r from-amber-400 to-yellow-300 transition-all duration-500"
                    />
                  </div>
                </div>

                <div>
                  <div className="flex items-center justify-between text-[10px] font-bold mb-1">
                    <span className="text-zinc-300">Filmes da Galáxia</span>
                    <span className="font-mono text-cyan-300">
                      {mCur}%/{mTarget}%
                    </span>
                  </div>
                  <div className="h-2 rounded-full bg-zinc-950 border border-zinc-800 overflow-hidden">
                    <div
                      style={{ width: `${mRelPct}%` }}
                      className="h-full rounded-full bg-gradient-to-r from-cyan-400 to-indigo-400 transition-all duration-500"
                    />
                  </div>
                </div>
              </div>

              <div className="text-[10.5px] font-bold text-zinc-300">
                {iMiss === 0 || mMiss === 0 ? (
                  <span className="text-emerald-300">✓ Requisito de maestria cumprido!</span>
                ) : (
                  <span className="text-amber-200">
                    🔒 Faltam +{iMiss} ✦ 100% ou +{mMiss}% filmes
                  </span>
                )}
              </div>
            </div>
          </>
        ) : (
          <>
            {/* Cadeia Cósmica de Desbloqueio */}
            <div className="rounded-2xl border border-zinc-800 bg-zinc-900/70 p-4 flex flex-col justify-between gap-2.5">
              <div className="flex items-center justify-between text-xs gap-2">
                <span className="font-black text-indigo-200">⛓️ Rota até este Nível</span>
                <span className="px-2 py-0.5 rounded-full bg-zinc-950 border border-zinc-700 text-[10px] font-mono font-black text-amber-200">
                  Faltam {hopsAway} portais
                </span>
              </div>

              <div className="flex flex-wrap items-center gap-1.5">
                {Array.from({ length: world.galaxyNumber }, (_, idx) => {
                  const g = idx + 1;
                  const isOpen = g <= highestGalaxyNumber;
                  const isNext = g === highestGalaxyNumber + 1;
                  const isTarget = g === world.galaxyNumber;
                  return (
                    <React.Fragment key={g}>
                      <span
                        className={`px-2 py-1 rounded-lg border text-[10px] font-black font-mono ${
                          isOpen
                            ? 'border-emerald-400/50 bg-emerald-500/15 text-emerald-200'
                            : isNext
                              ? 'border-amber-400/60 bg-amber-500/15 text-amber-200'
                              : isTarget
                                ? 'border-indigo-400/65 bg-indigo-500/20 text-white'
                                : 'border-zinc-800 bg-zinc-950 text-zinc-400'
                        }`}
                      >
                        {isOpen ? '✓' : '🔒'} G{g}
                      </span>
                      {g < world.galaxyNumber && (
                        <span className="text-zinc-600 text-[10px] font-black">→</span>
                      )}
                    </React.Fragment>
                  );
                })}
              </div>

              <div className="text-[10.5px] text-zinc-400 font-semibold">
                Abra o Portal da Galáxia {prereqNum} primeiro para liberar o acesso a {world.title}.
              </div>
            </div>

            {/* Metas da Galáxia Anterior */}
            <div className="rounded-2xl border border-zinc-800 bg-zinc-900/70 p-4 flex flex-col justify-between gap-2.5">
              <div className="flex items-center justify-between text-xs gap-2">
                <span className="font-black text-zinc-200">📜 Selos da Galáxia {prereqNum}</span>
                <span className="text-[10px] font-mono font-bold text-zinc-400">Etapa Prévia</span>
              </div>
              <div className="flex flex-col gap-1.5 text-[11px] text-zinc-300">
                <div className="rounded-lg bg-zinc-950/90 border border-zinc-800 px-2.5 py-1.5 flex items-center justify-between">
                  <span>Sortear constelações na G{prereqNum}</span>
                  <span className="font-mono font-black text-cyan-300">0/{cTarget}</span>
                </div>
                <div className="rounded-lg bg-zinc-950/90 border border-zinc-800 px-2.5 py-1.5 flex items-center justify-between">
                  <span>Maestria do Portal na G{prereqNum}</span>
                  <span className="font-mono font-black text-amber-300">
                    0/{iTarget} ✦ ou {mTarget}%
                  </span>
                </div>
              </div>
              <div className="text-[10px] text-zinc-400">
                Cada Galáxia traz formas mais raras e bônus local acumulado maior.
              </div>
            </div>
          </>
        )}

        {/* Cofre & Passiva ao Desbloquear */}
        <div className="rounded-2xl border border-amber-400/35 bg-gradient-to-br from-amber-950/30 via-zinc-900/75 to-zinc-950 p-4 flex flex-col justify-between gap-2.5">
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-black text-amber-300">🏆 Cofre &amp; Bônus do Nível</span>
            <span className="px-2 py-0.5 rounded-full bg-amber-400/15 border border-amber-400/40 text-amber-200 text-[9px] font-black uppercase">
              {Number(world.theme?.passiveXpPct || 0) > 0
                ? `+${world.theme.passiveXpPct}% XP e 🪙 local`
                : 'Mundo Base'}
            </span>
          </div>

          <div className="grid grid-cols-2 gap-2">
            <div className="rounded-xl bg-zinc-950/85 border border-indigo-400/30 px-2.5 py-1.5 flex items-center justify-between">
              <span className="text-[10px] font-bold text-indigo-200">✨ XP</span>
              <span className="text-xs font-black font-mono text-indigo-300">
                +{world.futureRewards?.xpEstimate || 200}
              </span>
            </div>
            <div className="rounded-xl bg-zinc-950/85 border border-amber-400/35 px-2.5 py-1.5 flex items-center justify-between">
              <span className="text-[10px] font-bold text-amber-200">🪙 Ouro</span>
              <span className="text-xs font-black font-mono text-amber-300">
                +{world.futureRewards?.goldEstimate || 100}
              </span>
            </div>
          </div>

          <div className="flex flex-col gap-1">
            <div className="flex items-center justify-between text-[10px] font-bold">
              <span className="text-zinc-400">
                {isFrontier ? 'Progresso total p/ abertura' : `Nível ${world.galaxyNumber} selado`}
              </span>
              <span className="font-mono text-cyan-300">{isFrontier ? `${overallPct}%` : '0%'}</span>
            </div>
            <div className="h-2 rounded-full bg-zinc-950 border border-zinc-800 overflow-hidden">
              <div
                style={{ width: `${isFrontier ? overallPct : 0}%` }}
                className="h-full rounded-full bg-gradient-to-r from-amber-400 via-cyan-400 to-emerald-400 transition-all duration-500"
              />
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

// Silhuetas artísticas translúcidas por trás das 14 constelações (0..100)
const CONSTELLATION_ARTWORK = {
  pisces: [
    'M 6 18 C 14 4, 34 8, 36 28 C 36 44, 18 52, 8 46 C 2 40, 2 24, 6 18 Z',
    'M 4 28 L -4 18 L 2 32 L -3 42 Z',
    'M 76 34 C 72 18, 80 8, 92 14 C 98 22, 92 38, 76 34 Z',
    'M 75 36 L 67 42 L 73 46 L 80 39 Z',
    'M 18 48 Q 34 72 50 90 Q 68 68 78 36',
  ],
  orion: [
    'M 22 20 Q 48 12 72 24 L 64 50 L 72 86 Q 50 78 28 84 L 36 52 Z',
    'M 74 12 Q 98 38 78 72',
  ],
  ursa_major: [
    'M 6 34 Q 18 14 46 26 Q 74 14 96 28 Q 76 36 58 46 L 56 82 L 42 58 L 22 56 L 14 78 Z',
  ],
  cassiopeia: [
    'M 8 30 L 28 68 L 49 28 L 70 68 L 92 24',
    'M 12 24 Q 49 2 88 20',
  ],
  scorpius: [
    'M 82 6 Q 68 18 56 32 Q 36 46 24 68 Q 22 92 52 92 Q 72 88 70 76',
    'M 74 24 Q 88 30 94 48',
  ],
  leo: [
    'M 8 36 Q 12 8 34 16 Q 48 26 42 40 L 74 34 L 94 46 L 70 68 L 32 72 Q 16 62 20 52 Z',
  ],
  cygnus: [
    'M 50 8 Q 48 44 50 92',
    'M 4 62 Q 26 30 50 42 Q 74 28 96 58',
  ],
  taurus: [
    'M 88 16 Q 56 30 40 44 L 26 58 L 42 68 L 54 60 Q 70 54 88 52',
    'M 12 18 Q 28 24 38 42',
  ],
  crux: [
    'M 44 14 L 66 42 L 44 84 L 18 42 Z',
    'M 44 10 L 44 88 M 14 42 L 70 42',
    'M 74 64 L 86 80',
  ],
  gemini: [
    'M 32 14 Q 46 26 68 16',
    'M 10 48 L 34 44 L 60 46 L 88 46',
    'M 32 14 L 34 44 L 24 78 M 68 16 L 60 46 L 62 82',
  ],
  aquarius: [
    'M 10 26 L 26 36 L 52 26 L 76 34 L 66 60 Q 78 72 86 86',
    'M 26 36 L 42 62 L 56 78 L 24 74',
  ],
  sagittarius: [
    'M 46 18 L 64 24 L 84 38 L 82 66 L 54 58 L 26 54 L 30 32 Z',
    'M 10 40 Q 28 24 64 24',
  ],
  draco: [
    'M 18 24 L 10 40 L 30 38 L 38 20 Z',
    'M 38 20 Q 62 20 74 40 Q 58 60 44 74 Q 26 84 26 82',
    'M 62 58 Q 78 78 92 66',
  ],
  pegasus: [
    'M 32 34 L 66 32 L 68 66 L 34 68 Z',
    'M 32 34 L 10 24 L 16 52 L 34 68',
    'M 66 32 L 88 22 M 68 66 L 88 56 M 34 68 L 24 86 L 54 88',
  ],
};

function computeSkyNodePoint(constellation, node) {
  const localX = (Number(node.x) - 50) * CONSTELLATION_SPAN;
  const localY = (Number(node.y) - 50) * CONSTELLATION_SPAN;
  const rad = ((Number(constellation.rotationDeg) || 0) * Math.PI) / 180;
  const sc = Number(constellation.scale || 1);
  const rx = (localX * Math.cos(rad) - localY * Math.sin(rad)) * sc;
  const ry = (localX * Math.sin(rad) + localY * Math.cos(rad)) * sc;
  return {
    x: Number(constellation.posX || SKY_W / 2) + rx,
    y: Number(constellation.posY || SKY_H / 2) + ry,
  };
}

function getArtworkTransform(constellation) {
  const sc = Number(constellation.scale || 1) * CONSTELLATION_SPAN;
  return `translate(${constellation.posX}, ${constellation.posY}) rotate(${constellation.rotationDeg || 0}) scale(${sc}) translate(-50, -50)`;
}

function dispatchObservatorySync() {
  if (typeof window !== 'undefined') {
    window.dispatchEvent(
      new CustomEvent('cine-observatory-sync', { detail: { source: 'observatory-page' } })
    );
  }
}

export default function ObservatoryPage({
  onStatusLoaded,
  onOpenAddMovieForObservatory,
  onXpStatusChange,
  onRefreshGuildCounts,
}) {
  const [statusData, setStatusData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [busyAction, setBusyAction] = useState('');
  const [errorMsg, setErrorMsg] = useState('');
  const [labBanner, setLabBanner] = useState('');

  const [requestedGalaxy, setRequestedGalaxy] = useState(null);
  const requestedGalaxyRef = useRef(null);

  const [mainView, setMainView] = useState('sky'); // 'sky' | 'worlds'
  const [selectedTemplateId, setSelectedTemplateId] = useState('random');
  const [selectedUniverseId, setSelectedUniverseId] = useState('random');
  const [selectedConstellationId, setSelectedConstellationId] = useState(null);
  const [selectedNodeIndex, setSelectedNodeIndex] = useState(null);

  // Abas de inspeção abaixo do céu + filtro da lista de pendentes
  const [lowerTab, setLowerTab] = useState('missing'); // 'missing' | 'constellation'
  const [missingFilterConId, setMissingFilterConId] = useState('all');

  // Laboratório oculto por padrão (ativado exclusivamente via atalho Alt+L)
  const [showLab, setShowLab] = useState(() => {
    try {
      return window.localStorage.getItem('observatory_show_lab') === '1';
    } catch {
      return false;
    }
  });
  const toggleLab = useCallback((forcedNext) => {
    setShowLab((prev) => {
      const next = typeof forcedNext === 'boolean' ? forcedNext : !prev;
      try {
        window.localStorage.setItem('observatory_show_lab', next ? '1' : '0');
      } catch {
        // ignore storage errors
      }
      if (!next) {
        setConfirmClearMode(null);
      }
      return next;
    });
  }, []);
  const [confirmClearMode, setConfirmClearMode] = useState(null); // null | 'galaxy' | 'all'
  const [rerollConfirmCon, setRerollConfirmCon] = useState(null);
  const [starSwapModalData, setStarSwapModalData] = useState(null); // { constellation, star }
  const [atlasOpen, setAtlasOpen] = useState(false);
  const [atlasTab, setAtlasTab] = useState('constellations'); // 'constellations' | 'rules'
  const [constellationVictoryBanner, setConstellationVictoryBanner] = useState(null);
  const [celebratingConstellationId, setCelebratingConstellationId] = useState(null);
  const [celebrationPhase, setCelebrationPhase] = useState('idle'); // 'idle' | 'cascade' | 'supernova' | 'triumph'
  const [celebrationCascadeStep, setCelebrationCascadeStep] = useState(0);
  const celebrateTimersRef = useRef([]);

  // Popover flutuante no mouse/clique (Pôster 2:3 + Nome direto na estrela)
  const [hoverStar, setHoverStar] = useState(null); // { constellationId, nodeIndex }
  const [pinnedStar, setPinnedStar] = useState(null); // { constellationId, nodeIndex }
  const [cursorLocalPos, setCursorLocalPos] = useState({ x: 0, y: 0 });
  const [pinnedLocalPos, setPinnedLocalPos] = useState(null);

  // Estados do Mapa Cósmico Estrelado ("Ver Tudo")
  const [hoverWorldNum, setHoverWorldNum] = useState(null);
  const [selectedMapWorldNum, setSelectedMapWorldNum] = useState(null);
  const [mapCursorPos, setMapCursorPos] = useState({ x: 0, y: 0 });
  const [warpingWorldNum, setWarpingWorldNum] = useState(null);
  const mapViewportRef = useRef(null);
  const mapSvgRef = useRef(null);
  const mapWarpRafRef = useRef(null);
  const warpTimerRef = useRef(null);

  const [camera, setCamera] = useState({ scale: 1, focusX: SKY_W / 2, focusY: SKY_H / 2 });
  const [isDragging, setIsDragging] = useState(false);
  const dragRef = useRef({ active: false, startX: 0, startY: 0, startFx: SKY_W / 2, startFy: SKY_H / 2 });
  const viewportRef = useRef(null);
  const svgRef = useRef(null);
  const skySectionRef = useRef(null);
  const viewportSizeRef = useRef({ w: 1120, h: 620 });
  const camCurrentRef = useRef({ scale: 1, focusX: SKY_W / 2, focusY: SKY_H / 2 });
  const camAnimRafRef = useRef(null);

  const [birthAnim, setBirthAnim] = useState(null);
  const birthTimersRef = useRef([]);

  const stopCameraAnim = useCallback(() => {
    if (camAnimRafRef.current) {
      cancelAnimationFrame(camAnimRafRef.current);
      camAnimRafRef.current = null;
    }
  }, []);

  const applyCameraImmediate = useCallback(
    (nextCam) => {
      stopCameraAnim();
      camCurrentRef.current = nextCam;
      setCamera(nextCam);
      if (svgRef.current) {
        const { w, h } = viewportSizeRef.current;
        svgRef.current.setAttribute('viewBox', computeSkyViewBox(nextCam, w, h));
      }
    },
    [stopCameraAnim]
  );

  const animateCameraTo = useCallback(
    (targetCam, durationMs = 560) => {
      stopCameraAnim();
      const start = { ...camCurrentRef.current };
      const goal = {
        scale: Math.max(0.75, Math.min(2.6, Number(targetCam.scale || 1))),
        focusX: Number(targetCam.focusX ?? SKY_W / 2),
        focusY: Number(targetCam.focusY ?? SKY_H / 2),
      };
      setCamera(goal);

      const t0 = performance.now();
      const step = (now) => {
        const p = Math.min(1, (now - t0) / Math.max(120, durationMs));
        const eased = 1 - Math.pow(1 - p, 3);
        const cur = {
          scale: start.scale + (goal.scale - start.scale) * eased,
          focusX: start.focusX + (goal.focusX - start.focusX) * eased,
          focusY: start.focusY + (goal.focusY - start.focusY) * eased,
        };
        camCurrentRef.current = cur;
        if (svgRef.current) {
          const { w, h } = viewportSizeRef.current;
          svgRef.current.setAttribute('viewBox', computeSkyViewBox(cur, w, h));
        }
        if (p < 1) {
          camAnimRafRef.current = requestAnimationFrame(step);
        } else {
          camAnimRafRef.current = null;
          camCurrentRef.current = goal;
        }
      };
      camAnimRafRef.current = requestAnimationFrame(step);
    },
    [stopCameraAnim]
  );

  useEffect(() => {
    const el = viewportRef.current;
    if (!el || mainView !== 'sky') return undefined;

    const syncViewportMeasure = () => {
      const rect = el.getBoundingClientRect();
      if (rect.width > 0 && rect.height > 0) {
        viewportSizeRef.current = { w: rect.width, h: rect.height };
        if (svgRef.current) {
          svgRef.current.setAttribute(
            'viewBox',
            computeSkyViewBox(camCurrentRef.current, rect.width, rect.height)
          );
        }
      }
    };

    syncViewportMeasure();
    if (typeof ResizeObserver !== 'undefined') {
      const obs = new ResizeObserver(syncViewportMeasure);
      obs.observe(el);
      return () => obs.disconnect();
    }
    window.addEventListener('resize', syncViewportMeasure);
    return () => window.removeEventListener('resize', syncViewportMeasure);
  }, [mainView, loading]);

  const clearBirthTimers = useCallback(() => {
    birthTimersRef.current.forEach((t) => clearTimeout(t));
    birthTimersRef.current = [];
  }, []);

  const clearCelebrateTimers = useCallback(() => {
    celebrateTimersRef.current.forEach((t) => clearTimeout(t));
    celebrateTimersRef.current = [];
  }, []);

  useEffect(() => {
    return () => {
      clearBirthTimers();
      clearCelebrateTimers();
      stopCameraAnim();
      if (warpTimerRef.current) clearTimeout(warpTimerRef.current);
      if (mapWarpRafRef.current) cancelAnimationFrame(mapWarpRafRef.current);
    };
  }, [clearBirthTimers, clearCelebrateTimers, stopCameraAnim]);

  // Atalho Alt+L consistente com os demais modos da Guilda
  useEffect(() => {
    const onKeyDown = (e) => {
      if (e.altKey && (e.key === 'l' || e.key === 'L')) {
        e.preventDefault();
        toggleLab();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [toggleLab]);

  const applyStatusPayload = useCallback(
    (payload) => {
      if (!payload) return;
      setStatusData(payload);
      onStatusLoaded?.(payload);
      if (payload.activeGalaxyNumber) {
        requestedGalaxyRef.current = payload.activeGalaxyNumber;
        setRequestedGalaxy(payload.activeGalaxyNumber);
      }
      setSelectedConstellationId((prev) => {
        const list = payload.constellations || [];
        if (prev && list.some((c) => c.id === prev)) return prev;
        return list.length > 0 ? list[list.length - 1].id : null;
      });
    },
    [onStatusLoaded]
  );

  const fetchStatus = useCallback(
    async ({ silent = false, galaxyNumber = requestedGalaxyRef.current } = {}) => {
      if (!silent) setLoading(true);
      try {
        const url =
          galaxyNumber != null
            ? `${API_BASE_URL}/observatory/status?galaxy=${galaxyNumber}`
            : `${API_BASE_URL}/observatory/status`;
        const res = await axios.get(url);
        if (res.data?.success && res.data?.data) {
          applyStatusPayload(res.data.data);
          setErrorMsg('');
        }
      } catch (err) {
        setErrorMsg(
          err?.response?.data?.error || 'Não foi possível carregar o céu do Observatório Astral.'
        );
      } finally {
        if (!silent) setLoading(false);
      }
    },
    [applyStatusPayload]
  );

  useEffect(() => {
    fetchStatus();
  }, [fetchStatus]);

  useEffect(() => {
    const onExternalSync = (e) => {
      if (e?.detail?.source === 'observatory-page') return;
      fetchStatus({ silent: true });
    };
    window.addEventListener('cine-observatory-sync', onExternalSync);
    return () => window.removeEventListener('cine-observatory-sync', onExternalSync);
  }, [fetchStatus]);

  const constellations = useMemo(
    () => (Array.isArray(statusData?.constellations) ? statusData.constellations : []),
    [statusData?.constellations]
  );

  const selectedConstellation = useMemo(
    () => constellations.find((c) => c.id === selectedConstellationId) || constellations[0] || null,
    [constellations, selectedConstellationId]
  );

  const selectedStar = useMemo(() => {
    if (!selectedConstellation || selectedNodeIndex == null) return null;
    return selectedConstellation.stars.find((s) => s.nodeIndex === selectedNodeIndex) || null;
  }, [selectedConstellation, selectedNodeIndex]);

  const resetCameraFitAll = useCallback(() => {
    setPinnedStar(null);
    setHoverStar(null);
    setMissingFilterConId('all');
    animateCameraTo({ scale: 1, focusX: SKY_W / 2, focusY: SKY_H / 2 }, 520);
  }, [animateCameraTo]);

  const focusConstellation = useCallback(
    (constellation, targetScale = 1.65) => {
      if (!constellation) {
        setMissingFilterConId('all');
        animateCameraTo({ scale: 1, focusX: SKY_W / 2, focusY: SKY_H / 2 }, 520);
        return;
      }
      setMainView('sky');
      setPinnedStar(null);
      setHoverStar(null);
      setSelectedConstellationId(constellation.id);
      setMissingFilterConId(String(constellation.id));
      animateCameraTo(
        {
          scale: targetScale,
          focusX: Number(constellation.posX || SKY_W / 2),
          focusY: Number(constellation.posY || SKY_H / 2),
        },
        560
      );
    },
    [animateCameraTo]
  );

  const triggerBirthSequence = useCallback(
    (created) => {
      if (!created) return;
      clearBirthTimers();
      setMainView('sky');
      setPinnedStar(null);
      setHoverStar(null);
      setSelectedConstellationId(created.id);
      setMissingFilterConId(String(created.id));

      const firstMovieStar =
        created.stars?.find((s) => s.role === 'movie') ||
        created.stars?.find((s) => s.role === 'ancestral') ||
        created.stars?.[0];
      setSelectedNodeIndex(firstMovieStar ? firstMovieStar.nodeIndex : null);

      const starWorld = firstMovieStar
        ? computeSkyNodePoint(created, firstMovieStar)
        : { x: Number(created.posX), y: Number(created.posY) };
      const midFocusX = Number(created.posX) * 0.55 + starWorld.x * 0.45;
      const midFocusY = Number(created.posY) * 0.55 + starWorld.y * 0.45;

      setBirthAnim({
        id: created.id,
        posX: created.posX,
        posY: created.posY,
        accentColor: created.accentColor || '#38bdf8',
        phase: 'implode',
      });

      // Garante que o céu esteja visível na tela e move a câmera diretamente até a estrela gerada
      setTimeout(() => {
        skySectionRef.current?.scrollIntoView({ behavior: 'smooth', block: 'center' });
        animateCameraTo(
          {
            scale: 2.08,
            focusX: starWorld.x,
            focusY: starWorld.y,
          },
          520
        );
      }, 40);

      const t1 = setTimeout(() => {
        playObservatoryExplosionSound();
        setBirthAnim((prev) => (prev ? { ...prev, phase: 'explode' } : null));
        animateCameraTo(
          {
            scale: 1.9,
            focusX: midFocusX,
            focusY: midFocusY,
          },
          480
        );
      }, 540);

      const t2 = setTimeout(() => {
        setBirthAnim((prev) => (prev ? { ...prev, phase: 'connect' } : null));
        animateCameraTo(
          {
            scale: 1.6,
            focusX: Number(created.posX),
            focusY: Number(created.posY) + 18,
          },
          620
        );
      }, 1240);

      const t3 = setTimeout(() => {
        setBirthAnim(null);
      }, 2480);

      birthTimersRef.current = [t1, t2, t3];
    },
    [clearBirthTimers, animateCameraTo]
  );

  const handleSelectGalaxy = async (gNum, { openSky = false, diveArrive = false } = {}) => {
    if (!gNum) return;
    if (openSky) setMainView('sky');
    if (gNum === requestedGalaxyRef.current) {
      if (openSky) {
        if (diveArrive) {
          applyCameraImmediate({ scale: 1.9, focusX: SKY_W / 2, focusY: SKY_H / 2 });
          setTimeout(() => {
            animateCameraTo({ scale: 1, focusX: SKY_W / 2, focusY: SKY_H / 2 }, 700);
          }, 50);
        } else {
          resetCameraFitAll();
        }
      }
      return;
    }
    clearBirthTimers();
    setBirthAnim(null);
    setMissingFilterConId('all');
    setSelectedConstellationId(null);
    setSelectedNodeIndex(null);
    if (diveArrive) {
      applyCameraImmediate({ scale: 1.9, focusX: SKY_W / 2, focusY: SKY_H / 2 });
    } else {
      applyCameraImmediate({ scale: 1, focusX: SKY_W / 2, focusY: SKY_H / 2 });
    }
    requestedGalaxyRef.current = gNum;
    setRequestedGalaxy(gNum);
    await fetchStatus({ galaxyNumber: gNum });
    if (diveArrive) {
      setTimeout(() => {
        animateCameraTo({ scale: 1, focusX: SKY_W / 2, focusY: SKY_H / 2 }, 700);
      }, 60);
    }
  };

  const enterGalaxyWithWarp = (worldTarget) => {
    const gNum = typeof worldTarget === 'object' ? worldTarget?.galaxyNumber : Number(worldTarget);
    if (!gNum || warpingWorldNum) return;

    const wx = typeof worldTarget === 'object' && worldTarget?.wx ? worldTarget.wx : 960;
    const wy = typeof worldTarget === 'object' && worldTarget?.wy ? worldTarget.wy : 430;
    const mW = typeof worldTarget === 'object' && worldTarget?.mapW ? worldTarget.mapW : 1920;
    const mH = typeof worldTarget === 'object' && worldTarget?.mapH ? worldTarget.mapH : 860;

    setWarpingWorldNum(gNum);
    setHoverWorldNum(null);
    playObservatoryGalaxyOpenSound();

    if (warpTimerRef.current) clearTimeout(warpTimerRef.current);
    if (mapWarpRafRef.current) cancelAnimationFrame(mapWarpRafRef.current);

    // Anima o viewBox do mapa mergulhando direto no núcleo da Galáxia escolhida
    const t0 = performance.now();
    const duration = 640;
    const startCx = mW / 2;
    const startCy = mH / 2;

    const stepWarp = (now) => {
      const p = Math.min(1, (now - t0) / duration);
      // ease-in-out cúbica acelerando rumo ao núcleo
      const eased = p < 0.5 ? 4 * p * p * p : 1 - Math.pow(-2 * p + 2, 3) / 2;
      const zoomFactor = 1 + eased * 6.8;
      const curW = mW / zoomFactor;
      const curH = mH / zoomFactor;
      const curCx = startCx + (wx - startCx) * Math.min(1, eased * 1.25);
      const curCy = startCy + (wy - startCy) * Math.min(1, eased * 1.25);
      if (mapSvgRef.current) {
        mapSvgRef.current.setAttribute(
          'viewBox',
          `${(curCx - curW / 2).toFixed(2)} ${(curCy - curH / 2).toFixed(2)} ${curW.toFixed(2)} ${curH.toFixed(2)}`
        );
      }
      if (p < 1) {
        mapWarpRafRef.current = requestAnimationFrame(stepWarp);
      } else {
        mapWarpRafRef.current = null;
      }
    };

    if (mainView === 'worlds' && mapSvgRef.current) {
      mapViewportRef.current?.scrollIntoView({ behavior: 'smooth', block: 'center' });
      mapWarpRafRef.current = requestAnimationFrame(stepWarp);
    }

    warpTimerRef.current = setTimeout(async () => {
      setWarpingWorldNum(null);
      await handleSelectGalaxy(gNum, { openSky: true, diveArrive: true });
    }, mainView === 'worlds' ? 660 : 120);
  };

  const triggerConstellationCelebration = useCallback(
    (
      constellation,
      rewardLabel = null,
      bonusXp = 0,
      { isPreview = false, playClimaxSound = false } = {}
    ) => {
      if (!constellation) return;
      clearCelebrateTimers();

      focusConstellation(constellation, 1.56);
      if (skySectionRef.current?.scrollIntoView) {
        skySectionRef.current.scrollIntoView({ behavior: 'smooth', block: 'center' });
      }

      const totalFilmStars = Math.max(
        1,
        constellation.stars?.filter((s) => s.role === 'movie' || s.role === 'ancestral').length || 5
      );
      const stepMs = 175;
      const cascadeEndMs = totalFilmStars * stepMs + 220;

      setConstellationVictoryBanner(null);
      setCelebratingConstellationId(constellation.id);
      setCelebrationPhase('cascade');
      setCelebrationCascadeStep(0);

      for (let stepIdx = 1; stepIdx <= totalFilmStars; stepIdx += 1) {
        const tid = setTimeout(() => {
          setCelebrationCascadeStep(stepIdx);
          if (isPreview) {
            playObservatoryStarIgniteSound(false);
          }
        }, stepIdx * stepMs);
        celebrateTimersRef.current.push(tid);
      }

      const supernovaTimer = setTimeout(() => {
        setCelebrationPhase('supernova');
        if (playClimaxSound || isPreview) {
          playObservatoryConstellationCompleteSound();
        }
      }, cascadeEndMs);

      const bannerTimer = setTimeout(() => {
        setConstellationVictoryBanner({
          id: constellation.id,
          name: constellation.name,
          latinName: constellation.latinName || '',
          symbol: constellation.symbol,
          universeTitle: constellation.universeTitle,
          accentColor: constellation.accentColor || '#fbbf24',
          rewardLabel:
            rewardLabel ||
            `${constellation.power?.icon || '✨'} ${constellation.power?.title || '100% Iluminada!'}`,
          bonusXp: Number(bonusXp || 0),
          isPreview,
          sourceConstellation: constellation,
        });
      }, cascadeEndMs + 360);

      const triumphTimer = setTimeout(() => {
        setCelebrationPhase('triumph');
      }, cascadeEndMs + 1650);

      const endTimer = setTimeout(() => {
        setCelebratingConstellationId(null);
        setCelebrationPhase('idle');
        setCelebrationCascadeStep(0);
      }, cascadeEndMs + 6400);

      celebrateTimersRef.current.push(supernovaTimer, bannerTimer, triumphTimer, endTimer);
    },
    [clearCelebrateTimers, focusConstellation]
  );

  const syncXpFeedback = useCallback(
    (resPayload) => {
      if (resPayload?.xpStatus) {
        dispatchXpStatusUpdate(resPayload.xpStatus);
        onXpStatusChange?.(resPayload.xpStatus);
      }
      if (resPayload?.xpGain) {
        triggerXPGainToast(resPayload.xpGain, resPayload.xpStatus || null);
      }
      onRefreshGuildCounts?.();
      axios
        .get(`${API_BASE_URL}/guild-bazaar/status`)
        .then((r) => {
          if (r.data?.data) dispatchHarlequinProfileSync(r.data.data);
        })
        .catch(() => {});
    },
    [onXpStatusChange, onRefreshGuildCounts]
  );

  const handleGenerateConstellation = async ({
    forceTemplateId = null,
    bypassLock = false,
    randomOnly = false,
  } = {}) => {
    setErrorMsg('');
    setLabBanner('');
    setBusyAction(bypassLock ? 'lab_generate' : 'generate');
    try {
      const tpl = randomOnly ? 'random' : forceTemplateId || selectedTemplateId;
      const uni = randomOnly ? 'random' : selectedUniverseId;
      const res = await axios.post(`${API_BASE_URL}/observatory/generate`, {
        galaxyNumber: statusData?.activeGalaxyNumber || requestedGalaxy,
        templateId: tpl === 'random' ? null : tpl,
        universeId: uni === 'random' ? null : uni,
        bypassLock,
      });
      if (res.data?.data) {
        applyStatusPayload(res.data.data);
      }
      if (res.data?.created) {
        triggerBirthSequence(res.data.created);
        if (bypassLock) {
          setLabBanner(
            `⚡ Constelação ${res.data.created.symbol} ${res.data.created.name} explodida na Galáxia ${res.data.created.galaxyNumber} ignorando trava!`
          );
        }
      }
      onRefreshGuildCounts?.();
      dispatchObservatorySync();
    } catch (err) {
      setErrorMsg(err?.response?.data?.error || 'Erro ao gerar constelação no céu.');
    } finally {
      setBusyAction('');
    }
  };

  const handleUseFreeStar = async () => {
    setErrorMsg('');
    setLabBanner('');
    setBusyAction('use_free_star');
    try {
      const res = await axios.post(`${API_BASE_URL}/observatory/use-free-star`, {
        galaxyNumber: statusData?.activeGalaxyNumber || requestedGalaxy,
      });
      if (res.data?.data) {
        applyStatusPayload(res.data.data);
      }
      playObservatoryStarIgniteSound(false);
      onRefreshGuildCounts?.();
      dispatchObservatorySync();
    } catch (err) {
      setErrorMsg(err?.response?.data?.error || 'Erro ao inserir estrela gratuita.');
    } finally {
      setBusyAction('');
    }
  };

  const handleHarvestStar = async (constellationId, nodeIndex) => {
    setErrorMsg('');
    setBusyAction(`harvest_${constellationId}_${nodeIndex}`);
    try {
      const res = await axios.post(`${API_BASE_URL}/observatory/harvest-star`, {
        constellationId,
        nodeIndex,
        galaxyNumber: statusData?.activeGalaxyNumber || requestedGalaxy,
      });
      if (res.data?.data) {
        applyStatusPayload(res.data.data);
      }
      syncXpFeedback(res.data);
      const hv = res.data?.harvest;
      if (hv?.completedConstellation && hv?.updatedConstellation) {
        playObservatoryStarIgniteSound(true);
        triggerConstellationCelebration(
          hv.updatedConstellation,
          hv.constellationRewardLabel,
          hv.constellationBonusXp,
          { playClimaxSound: true }
        );
      } else {
        playObservatoryStarIgniteSound(false);
        if (hv?.mirrorLitStarTitle) {
          setLabBanner(`♊ Espelho de Castor & Pólux também iluminou "${hv.mirrorLitStarTitle}"!`);
        }
      }
      dispatchObservatorySync();
    } catch (err) {
      setErrorMsg(err?.response?.data?.error || 'Erro ao colher estrela no Observatório.');
    } finally {
      setBusyAction('');
    }
  };

  const handleHarvestAllReady = async () => {
    setErrorMsg('');
    setBusyAction('harvest_all');
    try {
      const res = await axios.post(`${API_BASE_URL}/observatory/harvest-all`, {
        galaxyNumber: statusData?.activeGalaxyNumber || requestedGalaxy,
      });
      if (res.data?.data) {
        applyStatusPayload(res.data.data);
      }
      syncXpFeedback(res.data);
      const sm = res.data?.summary;
      if (Array.isArray(sm?.completedConstellations) && sm.completedConstellations.length > 0) {
        playObservatoryStarIgniteSound(true);
        const firstDone = sm.completedConstellations[0];
        triggerConstellationCelebration(firstDone, firstDone.rewardLabel, firstDone.bonusXp, {
          playClimaxSound: true,
        });
      } else {
        playObservatoryStarIgniteSound(true);
      }
      dispatchObservatorySync();
    } catch (err) {
      setErrorMsg(err?.response?.data?.error || 'Erro ao colher estrelas prontas.');
    } finally {
      setBusyAction('');
    }
  };

  const handleUseConstellationPower = async (constellationId, action, nodeIndex) => {
    setErrorMsg('');
    setBusyAction(`power_${constellationId}_${action}_${nodeIndex}`);
    try {
      const res = await axios.post(`${API_BASE_URL}/observatory/power`, {
        constellationId,
        action,
        nodeIndex,
        galaxyNumber: statusData?.activeGalaxyNumber || requestedGalaxy,
      });
      if (res.data?.data) {
        applyStatusPayload(res.data.data);
      }
      syncXpFeedback(res.data);
      const pr = res.data?.powerResult;
      if (pr?.completedConstellation && pr?.updatedConstellation) {
        playObservatoryStarIgniteSound(true);
        triggerConstellationCelebration(
          pr.updatedConstellation,
          pr.constellationRewardLabel,
          pr.constellationBonusXp,
          { playClimaxSound: true }
        );
      } else {
        playObservatoryStarIgniteSound(false);
      }
      if (pr?.message) {
        setLabBanner(pr.message);
      }
      dispatchObservatorySync();
    } catch (err) {
      setErrorMsg(err?.response?.data?.error || 'Erro ao ativar poder da constelação.');
    } finally {
      setBusyAction('');
    }
  };

  const handleLabGrantChart = async (tokenType = 'free_star') => {
    setErrorMsg('');
    setBusyAction(`lab_grant_${tokenType}`);
    try {
      const res = await axios.post(`${API_BASE_URL}/observatory/lab/grant-chart`, {
        tokenType,
        amount: 1,
        galaxyNumber: statusData?.activeGalaxyNumber || requestedGalaxy,
      });
      if (res.data?.data) applyStatusPayload(res.data.data);
      const labelMap = {
        free_star: '🌟 +1 Estrela Gratuita adicionada pelo Laboratório!',
        prism: '🧭 +1 Prisma Astral (Mensal) adicionado pelo Laboratório!',
        star_swap: '✨ +1 Centelha Estelar (15 dias) adicionada pelo Laboratório!',
      };
      setLabBanner(labelMap[tokenType] || labelMap.free_star);
      onRefreshGuildCounts?.();
      dispatchObservatorySync();
    } catch (err) {
      setErrorMsg(err?.response?.data?.error || 'Erro ao conceder ficha no Laboratório.');
    } finally {
      setBusyAction('');
    }
  };

  const handleRerollWholeConstellation = async (constellationId) => {
    if (!constellationId) return;
    setErrorMsg('');
    setBusyAction(`reroll_con_${constellationId}`);
    try {
      const res = await axios.post(`${API_BASE_URL}/observatory/constellation/${constellationId}/reroll`, {
        galaxyNumber: statusData?.activeGalaxyNumber || requestedGalaxy,
      });
      setRerollConfirmCon(null);
      if (res.data?.data) {
        applyStatusPayload(res.data.data);
      }
      const updatedCon = res.data?.reroll?.updatedConstellation;
      if (updatedCon) {
        triggerBirthSequence(updatedCon);
      }
      if (res.data?.reroll?.message) {
        setLabBanner(res.data.reroll.message);
      }
      dispatchObservatorySync();
    } catch (err) {
      setErrorMsg(err?.response?.data?.error || 'Erro ao re-sortear constelação com Prisma Astral.');
    } finally {
      setBusyAction('');
    }
  };

  const handleSwapStarFromUniverse = async (constellationId, nodeIndex, targetSagaId = null) => {
    if (!constellationId) return;
    setErrorMsg('');
    setBusyAction(`swap_star_${constellationId}_${nodeIndex}`);
    try {
      const res = await axios.post(`${API_BASE_URL}/observatory/constellation/${constellationId}/swap-star`, {
        nodeIndex,
        targetSagaId,
        galaxyNumber: statusData?.activeGalaxyNumber || requestedGalaxy,
      });
      setStarSwapModalData(null);
      if (res.data?.data) {
        applyStatusPayload(res.data.data);
      }
      playObservatoryStarIgniteSound(false);
      if (res.data?.swap?.message) {
        setLabBanner(res.data.swap.message);
      }
      dispatchObservatorySync();
    } catch (err) {
      setErrorMsg(err?.response?.data?.error || 'Erro ao trocar nó com Centelha Estelar.');
    } finally {
      setBusyAction('');
    }
  };

  const handleLabMarkRandomReady = async () => {
    const missing = (Array.isArray(statusData?.missingMoviesInGalaxy) ? statusData.missingMoviesInGalaxy : []).filter(
      (m) => !m.readyToClaim
    );
    if (missing.length === 0) {
      setErrorMsg('Não há estrelas pendentes elegíveis para simular notificação nesta Galáxia!');
      return;
    }
    const pick = missing[Math.floor(Math.random() * missing.length)];
    setBusyAction('lab_mark_ready');
    try {
      const res = await axios.post(`${API_BASE_URL}/observatory/lab/mark-ready`, {
        constellationId: pick.constellationId,
        nodeIndex: pick.nodeIndex,
        galaxyNumber: statusData?.activeGalaxyNumber || requestedGalaxy,
      });
      if (res.data?.data) applyStatusPayload(res.data.data);
      playObservatoryStarIgniteSound(false);
      setLabBanner(`✨ Notificação ¹ simulada em "${pick.title}" — clique para colher!`);
      dispatchObservatorySync();
    } catch (err) {
      setErrorMsg(err?.response?.data?.error || 'Erro ao simular estrela pronta.');
    } finally {
      setBusyAction('');
    }
  };

  const handleTestLightStar = async (constellationId, nodeIndex = null) => {
    setErrorMsg('');
    setBusyAction(`light_${constellationId}_${nodeIndex ?? 'next'}`);
    try {
      const res = await axios.post(`${API_BASE_URL}/observatory/test/light-star`, {
        constellationId,
        nodeIndex,
        galaxyNumber: statusData?.activeGalaxyNumber || requestedGalaxy,
      });
      if (res.data?.data) {
        applyStatusPayload(res.data.data);
      }
      const isComplete = res.data?.updated?.status === 'illuminated';
      playObservatoryStarIgniteSound(isComplete);
      onRefreshGuildCounts?.();
      dispatchObservatorySync();
    } catch (err) {
      setErrorMsg(err?.response?.data?.error || 'Erro ao acender estrela de teste.');
    } finally {
      setBusyAction('');
    }
  };

  const handleLabLightRandomStar = async () => {
    const missing = Array.isArray(statusData?.missingMoviesInGalaxy)
      ? statusData.missingMoviesInGalaxy
      : [];
    if (missing.length === 0) {
      setErrorMsg('Não há mais estrelas pendentes apagadas nesta Galáxia!');
      return;
    }
    const pick = missing[Math.floor(Math.random() * missing.length)];
    await handleTestLightStar(pick.constellationId, pick.nodeIndex);
    setLabBanner(
      `🌟 Estrela "${pick.title}" acesa em ${pick.constellationSymbol} ${pick.constellationName}!`
    );
  };

  const handleLabIlluminateSelected = async () => {
    if (!selectedConstellation) return;
    setErrorMsg('');
    setBusyAction('lab_illuminate');
    try {
      const targetId = selectedConstellation.id;
      const res = await axios.post(`${API_BASE_URL}/observatory/lab/illuminate-constellation`, {
        constellationId: targetId,
      });
      const nextPayload = res.data?.data;
      if (nextPayload) {
        applyStatusPayload(nextPayload);
      }
      const updatedCon =
        nextPayload?.constellations?.find((c) => c.id === targetId) || selectedConstellation;
      triggerConstellationCelebration(
        updatedCon,
        updatedCon?.powerState?.completionRewardLabel ||
          `${updatedCon?.power?.icon || '✨'} ${updatedCon?.power?.title || '100% Iluminada!'}`,
        0,
        { playClimaxSound: true }
      );
      setLabBanner(`✨ ${updatedCon.symbol} ${updatedCon.name} 100% iluminada — espetáculo iniciado!`);
      dispatchObservatorySync();
    } catch (err) {
      setErrorMsg(err?.response?.data?.error || 'Erro ao iluminar constelação.');
    } finally {
      setBusyAction('');
    }
  };

  const handleLabSpectacleTest = (overrideCon = null) => {
    const targetCon = overrideCon || selectedConstellation || constellations[0];
    if (!targetCon) return;
    setErrorMsg('');
    const rewardPreview =
      targetCon.powerState?.completionRewardLabel ||
      `${targetCon.power?.icon || '👑'} ${targetCon.power?.title || 'Relicário 35mm'} — ${
        targetCon.power?.description || 'Efeito de conclusão 100%'
      }`;
    setLabBanner(
      `🎆 Prévia Cinematográfica 100% em ${targetCon.symbol} ${targetCon.name} (visualização segura sem alterar saldo real)`
    );
    triggerConstellationCelebration(targetCon, rewardPreview, 0, {
      isPreview: true,
      playClimaxSound: true,
    });
  };

  const handleLabPreparePortal = async () => {
    const gNum = statusData?.activeGalaxyNumber || 1;
    setErrorMsg('');
    setBusyAction('lab_prepare_portal');
    try {
      const res = await axios.post(`${API_BASE_URL}/observatory/lab/prepare-portal`, {
        galaxyNumber: gNum,
      });
      if (res.data?.data) {
        applyStatusPayload(res.data.data);
      }
      playObservatoryStarIgniteSound(true);
      resetCameraFitAll();
      const s = res.data?.summary;
      setLabBanner(
        `🛸 Portal preparado na Galáxia ${gNum}: +${s?.generatedCount || 0} constelações geradas e ${s?.illuminatedCount || 5}/10 iluminadas!`
      );
      dispatchObservatorySync();
    } catch (err) {
      setErrorMsg(err?.response?.data?.error || 'Erro ao preparar Portal Intergaláctico.');
    } finally {
      setBusyAction('');
    }
  };

  const handleOpenNextGalaxy = async (forceLab = false) => {
    setErrorMsg('');
    setBusyAction('open_galaxy');
    try {
      const res = await axios.post(`${API_BASE_URL}/observatory/galaxy/open-next`, {
        forceLab,
      });
      if (res.data?.data) {
        applyStatusPayload(res.data.data);
      }
      syncXpFeedback(res.data);
      playObservatoryGalaxyOpenSound();
      setMissingFilterConId('all');
      setSelectedNodeIndex(null);
      resetCameraFitAll();
      setLabBanner(
        `🌌 Bem-vindo à Galáxia ${res.data?.openedGalaxyNumber}! Um novo setor estrelado está aberto.`
      );
      dispatchObservatorySync();
    } catch (err) {
      setErrorMsg(err?.response?.data?.error || 'Portal Intergaláctico ainda selado.');
    } finally {
      setBusyAction('');
    }
  };

  const handleDeleteConstellation = async (id) => {
    setErrorMsg('');
    setBusyAction(`del_${id}`);
    try {
      const gNum = statusData?.activeGalaxyNumber || requestedGalaxy || 1;
      const res = await axios.delete(
        `${API_BASE_URL}/observatory/constellation/${id}?galaxy=${gNum}`
      );
      if (res.data?.data) {
        applyStatusPayload(res.data.data);
        const remaining = res.data.data.constellations || [];
        if (selectedConstellationId === id) {
          setSelectedConstellationId(remaining[0]?.id || null);
          setSelectedNodeIndex(null);
          setPinnedStar(null);
          resetCameraFitAll();
        }
      }
      dispatchObservatorySync();
    } catch (err) {
      setErrorMsg(err?.response?.data?.error || 'Erro ao remover constelação.');
    } finally {
      setBusyAction('');
    }
  };

  const handleClearSky = async (allGalaxies = false) => {
    setErrorMsg('');
    setBusyAction('clear_sky');
    try {
      const res = await axios.post(`${API_BASE_URL}/observatory/clear`, {
        galaxyNumber: allGalaxies ? null : statusData?.activeGalaxyNumber || 1,
        all: allGalaxies,
      });
      if (res.data?.data) {
        applyStatusPayload(res.data.data);
      }
      setSelectedConstellationId(null);
      setSelectedNodeIndex(null);
      setPinnedStar(null);
      setHoverStar(null);
      setConfirmClearMode(null);
      setMissingFilterConId('all');
      resetCameraFitAll();
      setLabBanner(
        allGalaxies
          ? '🗑️ Todas as Galáxias e Constelações foram resetadas para Galáxia 1.'
          : '🧹 Galáxia atual limpa!'
      );
      dispatchObservatorySync();
    } catch (err) {
      setErrorMsg(err?.response?.data?.error || 'Erro ao limpar o céu estrelado.');
    } finally {
      setBusyAction('');
    }
  };

  const updateLocalCursorFromEvent = (clientX, clientY) => {
    if (!viewportRef.current) return null;
    const rect = viewportRef.current.getBoundingClientRect();
    const pos = {
      x: clientX - rect.left,
      y: clientY - rect.top,
      width: rect.width,
      height: rect.height,
    };
    setCursorLocalPos(pos);
    return pos;
  };

  const handleSkyPointerDown = (e) => {
    if (e.button !== 0) return;
    if (e.target.closest('[data-sky-interactive="true"]')) return;
    stopCameraAnim();
    setPinnedStar(null);
    setIsDragging(true);
    dragRef.current = {
      active: true,
      startX: e.clientX,
      startY: e.clientY,
      startFx: camCurrentRef.current.focusX,
      startFy: camCurrentRef.current.focusY,
    };
  };

  const handleSkyPointerMove = (e) => {
    updateLocalCursorFromEvent(e.clientX, e.clientY);
    if (!dragRef.current.active || !viewportRef.current) return;
    const rect = viewportRef.current.getBoundingClientRect();
    if (!rect.width || !rect.height) return;
    const curScale = Math.max(0.75, camCurrentRef.current.scale || 1);
    const { fitW, fitH } = computeSkyFitDims(rect.width, rect.height);
    const vbW = fitW / curScale;
    const vbH = fitH / curScale;
    const dx = e.clientX - dragRef.current.startX;
    const dy = e.clientY - dragRef.current.startY;
    const moveWorldX = (dx / rect.width) * vbW;
    const moveWorldY = (dy / rect.height) * vbH;
    const nextFx = Math.max(100, Math.min(SKY_W - 100, dragRef.current.startFx - moveWorldX));
    const nextFy = Math.max(80, Math.min(SKY_H - 80, dragRef.current.startFy - moveWorldY));
    applyCameraImmediate({
      scale: curScale,
      focusX: nextFx,
      focusY: nextFy,
    });
  };

  const handleSkyPointerUp = () => {
    if (!dragRef.current.active) return;
    dragRef.current.active = false;
    setIsDragging(false);
  };

  const initialViewBox = computeSkyViewBox(
    camera,
    viewportSizeRef.current.w,
    viewportSizeRef.current.h
  );

  // Popover do pôster 2:3 ao passar o mouse ou clicar (aceita pending 'movie' e 'ancestral' dourada!)
  const activePopoverTarget = hoverStar || pinnedStar;
  const activePopoverData = useMemo(() => {
    if (!activePopoverTarget || birthAnim) return null;
    const con = constellations.find((c) => c.id === activePopoverTarget.constellationId);
    const star = con?.stars?.find((s) => s.nodeIndex === activePopoverTarget.nodeIndex);
    if (!con || !star || (star.role !== 'movie' && star.role !== 'ancestral')) return null;

    const pos = hoverStar ? cursorLocalPos : pinnedLocalPos || cursorLocalPos;
    const vw = viewportRef.current?.clientWidth || 900;
    const vh = viewportRef.current?.clientHeight || 580;
    const cardWidth = 148;
    const cardHeight = 290;

    let left = pos.x + 16;
    if (left + cardWidth > vw - 12) {
      left = Math.max(12, pos.x - cardWidth - 16);
    }
    let top = pos.y - 48;
    if (top + cardHeight > vh - 12) {
      top = Math.max(12, vh - cardHeight - 12);
    }
    if (top < 12) top = 12;

    return {
      constellation: con,
      star,
      isPinned: Boolean(!hoverStar && pinnedStar),
      left,
      top,
    };
  }, [activePopoverTarget, hoverStar, pinnedStar, cursorLocalPos, pinnedLocalPos, constellations, birthAnim]);

  const missingMoviesInGalaxy = useMemo(
    () => (Array.isArray(statusData?.missingMoviesInGalaxy) ? statusData.missingMoviesInGalaxy : []),
    [statusData?.missingMoviesInGalaxy]
  );

  const filteredMissingMovies = useMemo(() => {
    if (missingFilterConId === 'all') return missingMoviesInGalaxy;
    return missingMoviesInGalaxy.filter((m) => String(m.constellationId) === String(missingFilterConId));
  }, [missingMoviesInGalaxy, missingFilterConId]);

  const filteredMissingConstellation = useMemo(() => {
    if (missingFilterConId === 'all') return null;
    return constellations.find((c) => String(c.id) === String(missingFilterConId)) || null;
  }, [constellations, missingFilterConId]);

  if (loading && !statusData) {
    return (
      <div className="min-h-[45vh] flex flex-col items-center justify-center gap-3">
        <RefreshCw className="w-8 h-8 text-cyan-400 animate-spin" />
        <span className="text-xs font-black uppercase tracking-widest text-zinc-400">
          Abrindo cúpula do Observatório Astral...
        </span>
      </div>
    );
  }

  const activeGalaxyNumber = Number(statusData?.activeGalaxyNumber || 1);
  const highestGalaxyNumber = Number(statusData?.highestGalaxyNumber || 1);
  const galaxiesList = Array.isArray(statusData?.galaxies) ? statusData.galaxies : [];
  const worldMap = Array.isArray(statusData?.worldMap) ? statusData.worldMap : [];
  const progression = statusData?.progression || {
    galaxyNumber: 1,
    theme: {
      id: 'sapphire_veil',
      titleSuffix: 'Nebulosa de Safira',
      subtitle: 'Mundo 1 • Órbita Armilar de Ciano & Índigo',
      perkSummary: 'Escada Clássica • Constelações 3–5 a 4–7 • Portal 5/10 ou 50%',
      backdropType: 'armillary',
      accentColor: '#38bdf8',
      secondaryColor: '#6366f1',
      badgeEmoji: '🌌',
    },
    title: 'Galáxia 1 • Nebulosa de Safira',
    constellationsCount: 0,
    maxConstellations: 10,
    illuminatedCount: 0,
    portalTargetIlluminated: 5,
    portalMoviesPctTarget: 50,
    totalPendingMovies: 0,
    litPendingMovies: 0,
    galaxyMoviesPct: 0,
    isGalaxyFull: false,
    canGenerateNext: true,
    incrementForNext: 0,
    requiredCumulativeForNext: 0,
    moviesRemainingForNext: 0,
    nextPendingRange: { min: 3, max: 5 },
    portalReadyByConstellations: false,
    portalReadyByMovies: false,
    canOpenNextGalaxy: false,
    nextGalaxyExists: false,
    ladder: [],
  };
  const globalStats = statusData?.globalStats || {
    totalConstellations: 0,
    totalIlluminated: 0,
    totalMovieStars: 0,
    totalLitStars: 0,
  };
  const templates = Array.isArray(statusData?.templates) ? statusData.templates : [];
  const universeOptions = Array.isArray(statusData?.universeOptions)
    ? statusData.universeOptions
    : [];
  const astralWallet = statusData?.astralWallet || {
    cycleKey: '',
    nextResetLabel: '',
    freeStarsRemaining: 1,
    maxFreeStarsBank: 4,
    freeStarsPerCycle: 1,
    prismMonthKey: '',
    prismNextResetLabel: 'Dia 1º do mês',
    constellationPrismsRemaining: 1,
    maxPrismsBank: 2,
    prismsPerMonth: 1,
    starSwapTokensRemaining: 1,
    maxStarSwapsBank: 4,
    starSwapsPerCycle: 1,
    earnedFromMoviesTotal: 0,
    spentTotal: 0,
    legacyCodexXp: 0,
  };

  const openStarSwapModal = (con, nodeIndex) => {
    if (!con) return;
    const star = con.stars?.find((s) => Number(s.nodeIndex) === Number(nodeIndex));
    if (!star) return;
    setPinnedStar(null);
    setStarSwapModalData({ constellation: con, star });
  };

  const renderWholeRerollButton = (con, compact = false) => {
    if (!con || con.status === 'illuminated') return null;
    const hasPrism = Number(astralWallet.constellationPrismsRemaining ?? 0) > 0;
    const hasLit = Number(con.litStarsCount || 0) > 0;
    const poolCount = Number(con.rerollPoolCount ?? 0);
    const canUse = hasPrism && !hasLit && poolCount > 0 && !busyAction;
    let tooltip = `Usar 1 🧭 Prisma Astral para re-sortear toda a constelação (${poolCount} opções de universo disponíveis)`;
    if (hasLit) {
      tooltip =
        'Já possui estrela(s) colhida(s). Use a ✨ Centelha Estelar para trocar estrelas individuais.';
    } else if (poolCount === 0) {
      tooltip = 'Não há outro universo ou subconjunto disponível para re-sortear esta constelação.';
    } else if (!hasPrism) {
      tooltip = `Sem 🧭 Prisma Astral (0/${astralWallet.maxPrismsBank ?? 2}). Recarrega dia 1º (${astralWallet.prismNextResetLabel}).`;
    }
    return (
      <button
        type="button"
        disabled={!canUse}
        onClick={(e) => {
          e.stopPropagation();
          setRerollConfirmCon(con);
        }}
        title={tooltip}
        className={`${
          compact ? 'px-2.5 py-1.5 text-[11px]' : 'px-3 py-2 text-xs'
        } rounded-xl bg-fuchsia-500/20 hover:bg-fuchsia-500/30 disabled:opacity-40 border border-fuchsia-400/50 text-fuchsia-200 font-black flex items-center gap-1.5 cursor-pointer transition shrink-0`}
      >
        <span>🧭</span>
        <span>Re-sortear ({astralWallet.constellationPrismsRemaining ?? 0})</span>
      </button>
    );
  };

  const renderStarSwapNodeButton = (con, nodeIndex, { readyToClaim = false, compact = false } = {}) => {
    if (!con || con.status === 'illuminated' || readyToClaim) return null;
    const availableCount = Array.isArray(con.availableSwapNodes) ? con.availableSwapNodes.length : 0;
    const tokensLeft = Number(astralWallet.starSwapTokensRemaining ?? 0);
    const disabledByEmptyPool = availableCount === 0;
    const tooltip = disabledByEmptyPool
      ? `Não há mais nós disponíveis em ${con.universeTitle} para trocar.`
      : tokensLeft > 0
        ? `Usar 1 ✨ Centelha Estelar: ver ${availableCount} nó(s) disponíveis em ${con.universeTitle}`
        : `Ver ${availableCount} nó(s) disponíveis em ${con.universeTitle} (0/${astralWallet.maxStarSwapsBank ?? 4} ✨ • recarrega dias 1 e 15)`;

    return (
      <button
        type="button"
        disabled={disabledByEmptyPool || Boolean(busyAction)}
        onClick={(e) => {
          e.stopPropagation();
          openStarSwapModal(con, nodeIndex);
        }}
        title={tooltip}
        className={`${
          compact
            ? 'py-1 px-1.5 rounded-md text-[9.5px]'
            : 'py-1.5 px-2 rounded-lg text-[10px]'
        } bg-violet-500/20 hover:bg-violet-500/30 disabled:opacity-40 border border-violet-400/45 text-violet-200 font-bold flex items-center justify-center gap-1 cursor-pointer transition`}
      >
        <span>✨</span>
        <span>
          {disabledByEmptyPool
            ? compact
              ? '0 nó'
              : 'Sem nós'
            : compact
              ? `Nó (${availableCount})`
              : `Trocar Nó (${availableCount})`}
        </span>
      </button>
    );
  };
  const obsXpSummary = statusData?.xpSummary || {
    totalXp: 0,
    observatoryEarnedXp: 0,
    legacyCodexXp: 0,
    starsXp: 0,
    constellationsXp: 0,
    portalsXp: 0,
    totalGold: 0,
    starsHarvestedCount: 0,
    completedConstellationsCount: 0,
    portalsOpenedCount: 0,
  };
  const readyToHarvestStars = Array.isArray(statusData?.readyToHarvestStars)
    ? statusData.readyToHarvestStars
    : [];
  const readyToClaimCount = Number(statusData?.readyToClaimCount || readyToHarvestStars.length || 0);
  const recentRewardEvents = Array.isArray(statusData?.recentRewardEvents)
    ? statusData.recentRewardEvents
    : [];
  const hasGoldenLoupe = Boolean(statusData?.hasGoldenLoupe);

  const themeAccent = progression.theme?.accentColor || '#38bdf8';
  const themeSecondary = progression.theme?.secondaryColor || '#6366f1';
  const skyPreset = getWorldSkyPreset(progression.theme?.backdropType);

  return (
    <div className="flex flex-col gap-5 pb-16">
      <style>{`
        @keyframes obsTwinkle {
          0%, 100% { opacity: 0.2; transform: scale(0.85); }
          50% { opacity: 0.98; transform: scale(1.25); }
        }
        @keyframes obsStarSpin {
          0% { transform: rotate(0deg); }
          100% { transform: rotate(360deg); }
        }
        @keyframes obsStarPulse {
          0%, 100% { transform: scale(0.8); opacity: 0.78; }
          50% { transform: scale(1.32); opacity: 1; }
        }
        @keyframes obsWireShimmer {
          0% { stroke-dashoffset: 64; }
          100% { stroke-dashoffset: 0; }
        }
        @keyframes obsCorePulse {
          0% { transform: scale(0.4) rotate(0deg); opacity: 0.7; }
          60% { transform: scale(1.4) rotate(180deg); opacity: 1; }
          100% { transform: scale(0.95) rotate(360deg); opacity: 0.9; }
        }
        @keyframes obsShockwave {
          0% { r: 8; stroke-width: 11; opacity: 0.95; }
          100% { r: 320; stroke-width: 1; opacity: 0; }
        }
        @keyframes obsSparkFly {
          0% { transform: translate(0px, 0px) scale(1.3); opacity: 1; }
          80% { opacity: 0.9; }
          100% { transform: translate(var(--tx), var(--ty)) scale(0.15); opacity: 0; }
        }
        @keyframes obsLineDraw {
          from { stroke-dashoffset: 480; opacity: 0.15; }
          to { stroke-dashoffset: 0; opacity: 0.95; }
        }
        @keyframes obsShootingStar {
          0% { transform: translate(0px, 0px); opacity: 0; }
          8% { opacity: 0.85; }
          22% { transform: translate(340px, 145px); opacity: 0; }
          100% { transform: translate(340px, 145px); opacity: 0; }
        }
        .obs-twinkle {
          animation-name: obsTwinkle;
          animation-iteration-count: infinite;
          animation-timing-function: ease-in-out;
          transform-box: fill-box;
          transform-origin: center;
        }
        .obs-star-spin {
          animation: obsStarSpin 10s linear infinite;
          transform-box: fill-box;
          transform-origin: center;
        }
        .obs-star-pulse {
          animation-name: obsStarPulse;
          animation-iteration-count: infinite;
          animation-timing-function: ease-in-out;
          transform-box: fill-box;
          transform-origin: center;
        }
        .obs-wire-shimmer {
          stroke-dasharray: 14 18;
          animation: obsWireShimmer 2.4s linear infinite;
        }
        .obs-core-pulse {
          animation: obsCorePulse 0.55s ease-in-out infinite;
          transform-box: fill-box;
          transform-origin: center;
        }
        .obs-shockwave {
          animation: obsShockwave 0.82s cubic-bezier(0.16, 1, 0.3, 1) forwards;
        }
        .obs-spark {
          animation: obsSparkFly 0.9s cubic-bezier(0.16, 1, 0.3, 1) forwards;
        }
        .obs-line-draw {
          stroke-dasharray: 480;
          animation: obsLineDraw 0.82s ease-out forwards;
        }
        .obs-shooting-star {
          animation: obsShootingStar 11s linear infinite;
        }
        @keyframes obsMeteorFly {
          0% { transform: translate(0px, 0px) scale(0.7); opacity: 0; }
          10% { opacity: 0.95; }
          36% { transform: translate(var(--mdx), var(--mdy)) scale(1); opacity: 0; }
          100% { transform: translate(var(--mdx), var(--mdy)) scale(1); opacity: 0; }
        }
        @keyframes obsFloatSlow {
          0%, 100% { transform: translateY(0px); }
          50% { transform: translateY(-10px); }
        }
        @keyframes obsAuroraSway {
          0%, 100% { opacity: 0.055; }
          50% { opacity: 0.11; }
        }
        .obs-meteor-fly {
          animation-name: obsMeteorFly;
          animation-iteration-count: infinite;
          animation-timing-function: cubic-bezier(0.22, 0.61, 0.36, 1);
          opacity: 0;
        }
        .obs-float-slow {
          animation: obsFloatSlow 9s ease-in-out infinite;
          transform-box: fill-box;
          transform-origin: center;
        }
        .obs-aurora-sway {
          animation: obsAuroraSway 7s ease-in-out infinite;
        }
        @keyframes obsNebulaBreathe {
          0%, 100% { transform: scale(0.97); opacity: 0.78; }
          50% { transform: scale(1.05); opacity: 1; }
        }
        @keyframes obsDustDrift {
          0%, 100% { transform: translate(0px, 0px); opacity: 0.2; }
          50% { transform: translate(12px, -22px); opacity: 0.72; }
        }
        @keyframes obsWaveExpand {
          0% { transform: scale(0.65); opacity: 0.22; }
          100% { transform: scale(1.85); opacity: 0; }
        }
        .obs-nebula-breathe {
          animation: obsNebulaBreathe 11s ease-in-out infinite;
          transform-origin: center;
        }
        .obs-dust-drift {
          animation-name: obsDustDrift;
          animation-iteration-count: infinite;
          animation-timing-function: ease-in-out;
        }
        .obs-spin-reverse {
          animation: obsStarSpin 120s linear infinite reverse;
          transform-box: fill-box;
          transform-origin: center;
        }
        .obs-wave-expand {
          animation: obsWaveExpand 6.8s ease-out infinite;
          transform-box: fill-box;
          transform-origin: center;
        }
        @keyframes obsReadyBeacon {
          0%, 100% { transform: scale(0.92); opacity: 0.92; }
          50% { transform: scale(1.24); opacity: 0.35; }
        }
        .obs-ready-beacon {
          animation: obsReadyBeacon 1.45s ease-in-out infinite;
          transform-box: fill-box;
          transform-origin: center;
        }
        @keyframes obsConstellationCompleteWave {
          0% { r: 16; stroke-width: 14; opacity: 1; }
          100% { r: 440; stroke-width: 1.2; opacity: 0; }
        }
        .obs-complete-wave {
          animation: obsConstellationCompleteWave 1.55s cubic-bezier(0.16, 1, 0.3, 1) forwards;
        }
        @keyframes obsRuneSpin {
          0% { transform: scale(0.35) rotate(0deg); opacity: 0; }
          18% { opacity: 0.95; transform: scale(1.06) rotate(45deg); }
          80% { opacity: 0.85; transform: scale(1) rotate(220deg); }
          100% { transform: scale(1.04) rotate(290deg); opacity: 0; }
        }
        @keyframes obsRuneSpinRev {
          0% { transform: scale(0.45) rotate(0deg); opacity: 0; }
          20% { opacity: 0.9; transform: scale(1.02) rotate(-55deg); }
          80% { opacity: 0.82; transform: scale(1) rotate(-210deg); }
          100% { transform: scale(1.06) rotate(-280deg); opacity: 0; }
        }
        @keyframes obsRayBurst {
          0% { transform: scale(0.15); opacity: 0; }
          22% { transform: scale(1.12); opacity: 0.96; }
          65% { transform: scale(1.02); opacity: 0.65; }
          100% { transform: scale(1.22); opacity: 0; }
        }
        @keyframes obsCompleteEdgeSurge {
          0% { stroke-dashoffset: 320; opacity: 0.25; }
          40% { opacity: 1; }
          100% { stroke-dashoffset: 0; opacity: 0.95; }
        }
        @keyframes obsNodeFlash {
          0% { transform: scale(0.4); opacity: 1; }
          65% { transform: scale(2.1); opacity: 0.72; }
          100% { transform: scale(2.6); opacity: 0; }
        }
        @keyframes obsBannerRise {
          0% { transform: translate(-50%, 24px) scale(0.94); opacity: 0; }
          100% { transform: translate(-50%, 0px) scale(1); opacity: 1; }
        }
        .obs-rune-spin {
          animation: obsRuneSpin 4.6s cubic-bezier(0.22, 1, 0.36, 1) forwards;
          transform-box: fill-box;
          transform-origin: center;
        }
        .obs-rune-spin-rev {
          animation: obsRuneSpinRev 4.6s cubic-bezier(0.22, 1, 0.36, 1) forwards;
          transform-box: fill-box;
          transform-origin: center;
        }
        .obs-ray-burst {
          animation: obsRayBurst 2.4s cubic-bezier(0.16, 1, 0.3, 1) forwards;
          transform-box: fill-box;
          transform-origin: center;
        }
        .obs-complete-edge-surge {
          stroke-dasharray: 280;
          animation: obsCompleteEdgeSurge 0.9s cubic-bezier(0.16, 1, 0.3, 1) forwards;
        }
        .obs-node-flash {
          animation: obsNodeFlash 0.75s cubic-bezier(0.16, 1, 0.3, 1) forwards;
          transform-box: fill-box;
          transform-origin: center;
        }
        .obs-banner-rise {
          animation: obsBannerRise 0.52s cubic-bezier(0.16, 1, 0.3, 1) forwards;
        }
      `}</style>

      {/* ====================================================================
          BARRA DE GALÁXIAS, DEGRAUS & COMANDO DO OBSERVATÓRIO
         ==================================================================== */}
      <section className="relative overflow-hidden rounded-3xl border border-cyan-500/35 bg-gradient-to-br from-[#04091a] via-zinc-950 to-indigo-950/45 p-5 shadow-[0_0_45px_rgba(34,211,238,0.12)]">
        <div
          className="pointer-events-none absolute -top-24 -right-24 w-80 h-80 rounded-full blur-3xl opacity-20"
          style={{ background: themeAccent }}
        />

        <div className="relative z-10 flex flex-col gap-4">
          {/* Topo: Badges + Título + Navegador de Galáxias + Toggle Lab */}
          <div className="flex flex-col xl:flex-row xl:items-center justify-between gap-3">
            <div className="flex flex-col gap-1">
              <div className="flex flex-wrap items-center gap-2">
                <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-emerald-500/15 border border-emerald-400/45 text-emerald-200 text-[10px] font-black uppercase tracking-wider">
                  📜 Ordem Canônica • 1 Estrela por Subconjunto
                </span>
                <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-cyan-500/15 border border-cyan-400/40 text-cyan-200 text-[10px] font-bold">
                  {progression.theme?.badgeEmoji || '🌌'} {progression.constellationsCount}/{progression.maxConstellations} Constelações • ✦ {progression.litPendingMovies}/{progression.totalPendingMovies} Pendentes Acesas
                </span>
                {globalStats.totalConstellations > 0 && (
                  <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-zinc-900/90 border border-zinc-700 text-zinc-300 text-[10px] font-bold">
                    Total Cosmos: {globalStats.totalIlluminated}/{globalStats.totalConstellations} ✦
                  </span>
                )}
              </div>

              <h2 className="text-2xl sm:text-3xl font-black tracking-tight text-white flex items-center gap-2 flex-wrap">
                <span>🔭 {progression.title}</span>
                {progression.theme?.tierLabel && (
                  <span
                    style={{
                      borderColor: `${themeAccent}55`,
                      color: themeAccent,
                    }}
                    className="px-2.5 py-0.5 rounded-full border bg-zinc-950/80 text-[11px] font-black uppercase tracking-wider"
                  >
                    {progression.theme.tierLabel}
                  </span>
                )}
              </h2>
              <p className="text-xs text-zinc-300 max-w-3xl">
                {progression.theme?.subtitle} — Cada constelação traz{' '}
                <strong className="text-amber-300">1–2 estrelas ancestrais douradas</strong> e sorteia{' '}
                <strong className="text-cyan-300">
                  {progression.nextPendingRange?.min}–{progression.nextPendingRange?.max} filmes pendentes
                </strong>{' '}
                em Ordem Canônica.
              </p>
              {progression.theme?.worldSignature && (
                <div className="text-[11px] font-bold text-zinc-400">
                  🌌 Paisagem Cósmica: <span className="text-zinc-200">{progression.theme.worldSignature}</span>
                </div>
              )}
            </div>

            <div className="flex flex-wrap items-center gap-2 shrink-0">
              {/* Alternar entre Céu da Galáxia Atual e Mapa Geral ("Ver Tudo") */}
              <div className="flex items-center gap-1 bg-zinc-950/90 border border-zinc-800 rounded-2xl p-1">
                <button
                  type="button"
                  onClick={() => setMainView('sky')}
                  className={`px-3 py-1.5 rounded-xl text-xs font-black transition cursor-pointer flex items-center gap-1.5 ${
                    mainView === 'sky'
                      ? 'bg-cyan-400 text-slate-950 shadow'
                      : 'text-zinc-300 hover:bg-zinc-900'
                  }`}
                >
                  <span>🔭 Céu G{activeGalaxyNumber}</span>
                </button>
                <button
                  type="button"
                  onClick={() => setMainView('worlds')}
                  className={`px-3 py-1.5 rounded-xl text-xs font-black transition cursor-pointer flex items-center gap-1.5 ${
                    mainView === 'worlds'
                      ? 'bg-indigo-400 text-slate-950 shadow'
                      : 'text-zinc-300 hover:bg-zinc-900'
                  }`}
                >
                  <span>🗺️ Ver Tudo</span>
                  <span
                    className={`px-1.5 py-0.5 rounded-full text-[9.5px] font-mono ${
                      mainView === 'worlds'
                        ? 'bg-slate-950/20 text-slate-950'
                        : 'bg-indigo-500/20 text-indigo-200'
                    }`}
                  >
                    {galaxiesList.length}/{worldMap.length || galaxiesList.length}
                  </span>
                </button>
              </div>

              <button
                type="button"
                onClick={() => setAtlasOpen(true)}
                title="Consultar as 14 Constelações, Poderes, Fórmulas e Fichas do Observatório"
                className="px-3 py-2 rounded-2xl bg-zinc-950/90 hover:bg-zinc-900 border border-cyan-500/40 text-cyan-200 text-xs font-black flex items-center gap-1.5 cursor-pointer transition"
              >
                <BookOpen className="w-3.5 h-3.5 text-cyan-300" />
                <span>Atlas &amp; Regras ({templates.length || 14})</span>
              </button>

              {/* Seletor Rápido entre Galáxias Abertas */}
              <div className="flex items-center gap-1 bg-zinc-950/85 border border-zinc-800 rounded-2xl p-1">
                <button
                  type="button"
                  disabled={activeGalaxyNumber <= 1 || Boolean(busyAction)}
                  onClick={() => handleSelectGalaxy(activeGalaxyNumber - 1, { openSky: true })}
                  className="w-8 h-8 rounded-xl bg-zinc-900 hover:bg-zinc-800 disabled:opacity-35 text-zinc-200 font-black text-sm flex items-center justify-center cursor-pointer"
                  title="Galáxia Anterior"
                >
                  ‹
                </button>
                <div className="flex items-center gap-1 px-1 overflow-x-auto max-w-[230px]">
                  {galaxiesList.map((g) => {
                    const isActive = g.galaxyNumber === activeGalaxyNumber;
                    return (
                      <button
                        key={g.galaxyNumber}
                        type="button"
                        onClick={() => handleSelectGalaxy(g.galaxyNumber, { openSky: true })}
                        className={`px-2.5 py-1 rounded-xl text-[11px] font-black transition cursor-pointer whitespace-nowrap flex items-center gap-1 ${
                          isActive
                            ? 'bg-cyan-400 text-slate-950 shadow'
                            : 'bg-zinc-900/70 text-zinc-300 hover:bg-zinc-800'
                        }`}
                      >
                        <span>{g.theme?.badgeEmoji || '🌌'}</span>
                        <span>G{g.galaxyNumber}</span>
                        <span className="text-[9.5px] opacity-75">
                          ({g.constellationsCount}/10)
                        </span>
                      </button>
                    );
                  })}
                </div>
                <button
                  type="button"
                  disabled={activeGalaxyNumber >= highestGalaxyNumber || Boolean(busyAction)}
                  onClick={() => handleSelectGalaxy(activeGalaxyNumber + 1, { openSky: true })}
                  className="w-8 h-8 rounded-xl bg-zinc-900 hover:bg-zinc-800 disabled:opacity-35 text-zinc-200 font-black text-sm flex items-center justify-center cursor-pointer"
                  title="Próxima Galáxia"
                >
                  ›
                </button>
              </div>

              {showLab && (
                <button
                  type="button"
                  onClick={() => toggleLab(false)}
                  title="Clique para ocultar o Laboratório (Atalho: Alt+L)"
                  className="px-3 py-2 rounded-2xl border border-amber-400/70 bg-amber-400/20 text-amber-200 shadow-[0_0_18px_rgba(251,191,36,0.2)] text-xs font-black flex items-center gap-1.5 cursor-pointer transition"
                >
                  <FlaskConical className="w-3.5 h-3.5" />
                  <span>Modo Lab Ativo • Ocultar</span>
                </button>
              )}
            </div>
          </div>

          {/* Central Unificada por Estrelas & Portal Intergaláctico */}
          <GalaxyDrawCockpit
            activeGalaxyNumber={activeGalaxyNumber}
            progression={progression}
            astralWallet={astralWallet}
            universeOptionsCount={universeOptions.length}
            busyAction={busyAction}
            onGenerate={() => handleGenerateConstellation({ bypassLock: false, randomOnly: true })}
            onUseFreeStar={handleUseFreeStar}
            onSelectNextGalaxy={() => handleSelectGalaxy(activeGalaxyNumber + 1, { openSky: true })}
            onOpenNextGalaxy={() => handleOpenNextGalaxy(false)}
          />

          {/* Barra de Tesouro Sideral + Antigo Universo + Estrelas Prontas para Colher */}
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-2.5">
            <div className="rounded-2xl border border-cyan-500/35 bg-zinc-950/80 px-3.5 py-2.5 flex flex-col gap-0.5">
              <span className="text-[10px] font-black uppercase tracking-wider text-cyan-300">
                ⚡ XP do Observatório
              </span>
              <span className="text-base sm:text-lg font-mono font-black text-white">
                +{Number(obsXpSummary.observatoryEarnedXp || 0).toLocaleString('pt-BR')} XP
              </span>
              <span className="text-[10px] text-zinc-400 font-mono">
                {obsXpSummary.starsHarvestedCount || 0} estrelas • {obsXpSummary.portalsOpenedCount || 0} portais
              </span>
            </div>

            <div className="rounded-2xl border border-indigo-500/35 bg-zinc-950/80 px-3.5 py-2.5 flex flex-col gap-0.5">
              <span className="text-[10px] font-black uppercase tracking-wider text-indigo-300">
                🌌 Antigo Universo (Legado)
              </span>
              <span className="text-base sm:text-lg font-mono font-black text-indigo-200">
                +{Number(obsXpSummary.legacyCodexXp || 0).toLocaleString('pt-BR')} XP
              </span>
              <span className="text-[10px] text-zinc-400">
                XP preservado do Códice antigo
              </span>
            </div>

            <div className="rounded-2xl border border-amber-500/35 bg-zinc-950/80 px-3.5 py-2.5 flex flex-col gap-0.5">
              <div className="flex items-center justify-between gap-1.5">
                <span className="text-[10px] font-black uppercase tracking-wider text-amber-300">
                  🪙 Ouro Sideral Ganho
                </span>
                {hasGoldenLoupe && (
                  <span
                    title="Relíquia Lupa Eterna de Ouro ativa: +10% em todo Ouro ganho no Observatório!"
                    className="px-1.5 py-0.5 rounded-full bg-amber-400/20 border border-amber-300/60 text-amber-200 text-[9px] font-black"
                  >
                    🔍 Lupa +10%
                  </span>
                )}
              </div>
              <span className="text-base sm:text-lg font-mono font-black text-amber-200">
                +{Number(obsXpSummary.totalGold || 0).toLocaleString('pt-BR')} 🪙
              </span>
              <span className="text-[10px] text-zinc-400">
                {Number(progression.theme?.passiveXpPct || 0) > 0
                  ? `✨ Galáxia ativa: +${progression.theme.passiveXpPct}% XP e 🪙 local`
                  : 'Galáxia 1: bônus base (0%)'}
              </span>
            </div>

            <div
              className={`rounded-2xl border px-3.5 py-2.5 flex flex-col justify-between gap-1 ${
                readyToClaimCount > 0
                  ? 'border-emerald-400/75 bg-gradient-to-br from-emerald-950/50 via-zinc-950 to-cyan-950/40 shadow-[0_0_24px_rgba(16,185,129,0.22)]'
                  : 'border-zinc-800/90 bg-zinc-950/80'
              }`}
            >
              <div className="flex items-center justify-between gap-1">
                <span className="text-[10px] font-black uppercase tracking-wider text-emerald-300">
                  ✨ Prontas para Colher
                </span>
                {readyToClaimCount > 0 && (
                  <span className="px-1.5 py-0.2 rounded-full bg-emerald-400 text-zinc-950 text-[9.5px] font-black">
                    {readyToClaimCount}
                  </span>
                )}
              </div>
              {readyToClaimCount > 0 ? (
                <button
                  type="button"
                  disabled={Boolean(busyAction)}
                  onClick={handleHarvestAllReady}
                  className="w-full mt-0.5 py-1.5 px-2.5 rounded-xl bg-gradient-to-r from-emerald-400 to-cyan-300 hover:brightness-110 text-slate-950 text-[11px] font-black cursor-pointer animate-pulse"
                >
                  ✨ Colher Todas ({readyToClaimCount})
                </button>
              ) : (
                <span className="text-[11px] font-bold text-zinc-400">
                  Assista a uma estrela e clique aqui!
                </span>
              )}
            </div>
          </div>
        </div>
      </section>

      {readyToHarvestStars.length > 0 && (
        <section className="rounded-3xl border border-emerald-400/60 bg-gradient-to-r from-emerald-950/45 via-zinc-950 to-cyan-950/35 p-4 shadow-[0_0_32px_rgba(16,185,129,0.16)] flex flex-col gap-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <span className="w-6 h-6 rounded-full bg-emerald-400 text-zinc-950 font-black text-xs flex items-center justify-center shadow">
                {readyToHarvestStars.length}
              </span>
              <div>
                <h3 className="text-sm font-black text-emerald-100">
                  Estrela(s) Assistida(s) Pronta(s) para Colheita!
                </h3>
                <p className="text-[11px] text-emerald-200/80">
                  Clique para acender no céu e receber XP, Ouro e poderes das constelações na hora.
                </p>
              </div>
            </div>
            <button
              type="button"
              disabled={Boolean(busyAction)}
              onClick={handleHarvestAllReady}
              className="px-4 py-2 rounded-xl bg-gradient-to-r from-emerald-400 to-cyan-300 hover:brightness-110 text-slate-950 text-xs font-black uppercase tracking-wider cursor-pointer shadow-lg shadow-emerald-500/20"
            >
              ✨ Colher Todas Agora
            </button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-2.5">
            {readyToHarvestStars.map((st) => (
              <div
                key={`ready_${st.constellationId}_${st.nodeIndex}`}
                className="rounded-2xl border border-emerald-400/50 bg-zinc-950/85 p-3 flex items-center gap-3"
              >
                {st.posterUrl ? (
                  <img
                    src={st.posterUrl}
                    alt={st.title || 'Filme'}
                    className="w-11 aspect-[2/3] rounded-lg object-cover border border-emerald-400/50 shrink-0"
                  />
                ) : (
                  <div className="w-11 aspect-[2/3] rounded-lg bg-zinc-900 border border-emerald-400/40 flex items-center justify-center text-lg shrink-0">
                    {st.sagaIcon || '🎬'}
                  </div>
                )}
                <div className="min-w-0 flex-1">
                  <div className="text-[10px] font-black text-emerald-300 truncate">
                    G{st.galaxyNumber} • {st.constellationSymbol} {st.constellationName}
                  </div>
                  <div className="text-xs font-black text-white truncate">{st.title}</div>
                  <div className="text-[10.5px] font-mono font-bold text-amber-200 mt-0.5">
                    ⚡ +{st.rewardPreviewXp} XP · 🪙 +{st.rewardPreviewGold}
                  </div>
                </div>
                <button
                  type="button"
                  disabled={Boolean(busyAction)}
                  onClick={() => handleHarvestStar(st.constellationId, st.nodeIndex)}
                  className="px-3 py-2 rounded-xl bg-emerald-400 hover:brightness-110 text-slate-950 text-[11px] font-black cursor-pointer shrink-0 shadow"
                >
                  ✨ Colher
                </button>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* ====================================================================
          LABORATÓRIO INTERATIVO • ESQUEMA VISUAL DO SISTEMA DE GALÁXIAS
         ==================================================================== */}
      {showLab && (
        <section className="rounded-3xl border border-amber-400/45 bg-gradient-to-br from-amber-950/25 via-zinc-950 to-zinc-950 p-4 sm:p-5 shadow-[0_0_32px_rgba(251,191,36,0.12)] flex flex-col gap-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-amber-500/20 pb-3">
            <div>
              <div className="flex items-center gap-2 flex-wrap">
                <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-amber-400 text-zinc-950 text-[10px] font-black uppercase">
                  <FlaskConical className="w-3 h-3" /> Laboratório Liberado
                </span>
                <span className="text-[11px] font-bold text-amber-200/90">
                  Sistema de Escalada por Degraus + Portal Intergaláctico (Alt+L)
                </span>
              </div>
              <p className="text-xs text-zinc-400 mt-1">
                Visualize ao vivo os 10 degraus da <strong className="text-white">Galáxia {activeGalaxyNumber}</strong>,
                os selos do Portal e simule progressão em 1 clique sem esperar assistir filmes reais.
              </p>
            </div>
            <button
              type="button"
              onClick={() => toggleLab(false)}
              className="self-start sm:self-center px-2.5 py-1 rounded-lg bg-zinc-900 hover:bg-zinc-800 border border-zinc-700 text-zinc-300 text-[10px] font-bold cursor-pointer"
            >
              Ocultar Lab (Alt+L)
            </button>
          </div>

          {/* Esquema Visual dos 10 Degraus da Galáxia */}
          <div className="flex flex-col gap-2">
            <div className="flex items-center justify-between text-[11px] font-black uppercase tracking-wider text-zinc-300">
              <span>Escada Aritmética da Galáxia {activeGalaxyNumber} (Slots #1 a #10)</span>
              <span className="text-cyan-300 font-mono">
                Acesas na Galáxia: {progression.litPendingMovies}/{progression.totalPendingMovies} ({progression.galaxyMoviesPct}%)
              </span>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-5 lg:grid-cols-10 gap-2">
              {(progression.ladder || []).map((step) => {
                const effStars = Number(
                  progression.effectiveUnlockStars ?? progression.litPendingMovies ?? 0
                );
                const rem = Math.max(
                  0,
                  Number(step.remainingMovies ?? Math.max(0, step.cumulativeRequired - effStars))
                );
                const sTotal = Math.max(0, Number(step.stepStarsTotal ?? step.incrementRequired ?? 0));
                const sColl = Math.max(0, Math.min(sTotal, Number(step.stepStarsCollected ?? 0)));
                const statusBadge = step.isIlluminated
                  ? 'border-amber-400/75 bg-amber-500/15 text-amber-100'
                  : step.isCreated
                    ? 'border-cyan-400/60 bg-cyan-500/15 text-cyan-100'
                    : step.isUnlockedNow
                      ? 'border-emerald-400/75 bg-emerald-500/15 text-emerald-100 shadow-[0_0_16px_rgba(16,185,129,0.2)]'
                      : step.isCurrentTarget
                        ? 'border-amber-400/45 bg-amber-950/20 text-amber-100'
                        : 'border-zinc-800 bg-zinc-900/70 text-zinc-400';
                return (
                  <div
                    key={step.slotNumber}
                    className={`rounded-2xl border p-2.5 flex flex-col justify-between gap-1.5 ${statusBadge}`}
                  >
                    <div className="flex items-center justify-between gap-1">
                      <span className="text-[10px] font-black font-mono">#{step.slotNumber}</span>
                      <span className="text-[10px] font-black">
                        {step.incrementRequired === 0 ? 'GRÁTIS' : `${step.incrementRequired}★`}
                      </span>
                    </div>

                    <div className="text-[11px] font-black truncate">
                      {step.isCreated
                        ? `${step.constellationSymbol} ${step.constellationName}`
                        : step.isUnlockedNow
                          ? '🔓 Pronta!'
                          : rem === 0
                            ? `⏳ Após #${progression.constellationsCount + 1}`
                            : `🔒 Falta ${rem}★ (${effStars}/${step.cumulativeRequired})`}
                    </div>

                    {!step.isCreated && !step.isUnlockedNow && (
                      <div className="flex flex-wrap items-center gap-0.5">
                        {Array.from({ length: sTotal }, (_, i) => (
                          <CelestialStarGlyph key={i} state={i < sColl ? 'lit' : 'empty'} size="sm" />
                        ))}
                      </div>
                    )}

                    <div className="flex items-center justify-between text-[9.5px] opacity-85 border-t border-white/10 pt-1">
                      <span>{step.minMovies}–{step.maxMovies} filmes</span>
                      <span>
                        {step.isIlluminated
                          ? '✦ 100%'
                          : step.isCreated
                            ? 'Ativa'
                            : step.isUnlockedNow
                              ? 'Livre'
                              : `${sColl}/${sTotal}★`}
                      </span>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Diagrama Visual de Circuito: Como Desbloquear a Próxima Galáxia */}
          <div className="rounded-2xl border border-amber-400/25 bg-zinc-950/80 p-3 flex flex-col gap-2">
            <div className="flex flex-wrap items-center justify-between gap-2 text-[10.5px] font-black uppercase tracking-wider text-amber-200">
              <span>🛸 Arquitetura do Portal Intergaláctico (Regra A + 50%)</span>
              <span className="font-mono text-zinc-400">
                Estado:{' '}
                {progression.nextGalaxyExists
                  ? `Galáxia ${activeGalaxyNumber + 1} Já Aberta ✓`
                  : progression.canOpenNextGalaxy
                    ? 'PORTAL DESBLOQUEADO!'
                    : 'Aguardando Requisitos'}
              </span>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-11 gap-2 items-center text-[11px]">
              {/* Gate 1: 10/10 Constelações */}
              <div
                className={`md:col-span-3 rounded-xl border p-2.5 flex flex-col gap-1 ${
                  progression.isGalaxyFull
                    ? 'border-emerald-400/70 bg-emerald-500/15 text-emerald-100'
                    : 'border-zinc-800 bg-zinc-900/70 text-zinc-300'
                }`}
              >
                <div className="flex items-center justify-between font-black">
                  <span>1. Céu Completo</span>
                  <span className="font-mono">{progression.constellationsCount}/10</span>
                </div>
                <div className="h-1.5 rounded-full bg-zinc-950 overflow-hidden">
                  <div
                    style={{ width: `${Math.min(100, progression.constellationsCount * 10)}%` }}
                    className={`h-full ${progression.isGalaxyFull ? 'bg-emerald-400' : 'bg-cyan-400'}`}
                  />
                </div>
                <span className="text-[9.5px] opacity-80">10 constelações na Galáxia</span>
              </div>

              <div className="hidden md:flex md:col-span-1 items-center justify-center font-black text-zinc-500 text-xs">
                + E
              </div>

              {/* Gate 2: 5/10 Iluminadas OU 50% Filmes */}
              <div
                className={`md:col-span-4 rounded-xl border p-2.5 flex flex-col gap-1 ${
                  progression.portalReadyByConstellations || progression.portalReadyByMovies
                    ? 'border-amber-400/70 bg-amber-500/15 text-amber-100'
                    : 'border-zinc-800 bg-zinc-900/70 text-zinc-300'
                }`}
              >
                <div className="flex items-center justify-between font-black">
                  <span>2. Maestria (Qualquer Um)</span>
                  <span className="font-mono text-amber-300">
                    {progression.illuminatedCount}/{progression.portalTargetIlluminated || 5} ✦ ou {progression.galaxyMoviesPct}%/{progression.portalMoviesPctTarget || 50}%
                  </span>
                </div>
                <div className="grid grid-cols-2 gap-1.5">
                  <div className="h-1.5 rounded-full bg-zinc-950 overflow-hidden">
                    <div
                      style={{
                        width: `${Math.min(
                          100,
                          Math.round(
                            (progression.illuminatedCount /
                              Math.max(1, progression.portalTargetIlluminated || 5)) *
                              100
                          )
                        )}%`,
                      }}
                      className="h-full bg-amber-400"
                    />
                  </div>
                  <div className="h-1.5 rounded-full bg-zinc-950 overflow-hidden">
                    <div
                      style={{
                        width: `${Math.min(
                          100,
                          Math.round(
                            (progression.galaxyMoviesPct /
                              Math.max(1, progression.portalMoviesPctTarget || 50)) *
                              100
                          )
                        )}%`,
                      }}
                      className="h-full bg-cyan-400"
                    />
                  </div>
                </div>
                <span className="text-[9.5px] opacity-80">
                  {progression.portalTargetIlluminated || 5}/10 constelações 100% ou {progression.portalMoviesPctTarget || 50}% filmes
                </span>
              </div>

              <div className="hidden md:flex md:col-span-1 items-center justify-center font-black text-amber-400 text-sm">
                ➔
              </div>

              {/* Destino: Galáxia N+1 */}
              <div
                className={`md:col-span-2 rounded-xl border p-2.5 flex flex-col items-center justify-center text-center gap-0.5 ${
                  progression.canOpenNextGalaxy || progression.nextGalaxyExists
                    ? 'border-amber-400 bg-amber-400/20 text-amber-100 shadow-[0_0_16px_rgba(251,191,36,0.2)]'
                    : 'border-zinc-800 bg-zinc-900/50 text-zinc-400'
                }`}
              >
                <span className="text-sm">🌌</span>
                <span className="text-[10.5px] font-black">
                  Galáxia {activeGalaxyNumber + 1}
                </span>
                <span className="text-[9px] font-bold opacity-85">
                  {progression.nextGalaxyExists
                    ? 'Aberta ✓'
                    : progression.canOpenNextGalaxy
                      ? 'Pronta!'
                      : 'Selada'}
                </span>
              </div>
            </div>
          </div>

          {/* Seletores Manuais Exclusivos do Laboratório */}
          <div className="grid grid-cols-1 md:grid-cols-12 gap-2.5 items-end bg-zinc-950/75 border border-amber-500/25 rounded-2xl p-3">
            <div className="md:col-span-4 flex flex-col gap-1">
              <label className="text-[10px] font-black uppercase tracking-wider text-amber-300">
                Lab • Forma da Constelação
              </label>
              <select
                value={selectedTemplateId}
                onChange={(e) => setSelectedTemplateId(e.target.value)}
                className="rounded-xl bg-zinc-900 border border-zinc-700 px-3 py-2 text-xs font-bold text-white focus:outline-none focus:border-amber-400"
              >
                <option value="random">🎲 Aleatória ({templates.length} reais)</option>
                {templates.map((t) => (
                  <option key={t.id} value={t.id}>
                    {t.symbol} {t.name} ({t.nodesCount} nós — {t.power?.shortTag || ''})
                  </option>
                ))}
              </select>
            </div>

            <div className="md:col-span-5 flex flex-col gap-1">
              <label className="text-[10px] font-black uppercase tracking-wider text-amber-300">
                Lab • Universo Específico
              </label>
              <select
                value={selectedUniverseId}
                onChange={(e) => setSelectedUniverseId(e.target.value)}
                className="rounded-xl bg-zinc-900 border border-zinc-700 px-3 py-2 text-xs font-bold text-white focus:outline-none focus:border-amber-400"
              >
                <option value="random">🎲 Sortear Universo Pendente</option>
                {universeOptions.map((u) => (
                  <option key={u.id} value={u.id}>
                    {u.icon} {u.title} ({u.pendingSubsetsCount} subconjuntos)
                  </option>
                ))}
              </select>
            </div>

            <div className="md:col-span-3 flex items-center gap-2">
              <button
                type="button"
                disabled={Boolean(busyAction) || progression.isGalaxyFull || universeOptions.length === 0}
                onClick={() => handleGenerateConstellation({ bypassLock: true })}
                className="w-full py-2 px-3 rounded-xl bg-amber-500/25 hover:bg-amber-500/35 disabled:opacity-40 border border-amber-400/60 text-amber-100 text-xs font-black cursor-pointer transition"
              >
                ⚡ Gerar Escolhida (Lab)
              </button>
            </div>
          </div>

          {/* Ações Rápidas do Laboratório */}
          <div className="flex flex-wrap items-center gap-2 pt-1 border-t border-zinc-800/80">
            <button
              type="button"
              disabled={Boolean(busyAction)}
              onClick={() => handleLabGrantChart('free_star')}
              className="px-3 py-2 rounded-xl bg-amber-500/20 hover:bg-amber-500/30 disabled:opacity-40 border border-amber-400/50 text-amber-200 text-xs font-black cursor-pointer transition"
            >
              🌟 +1 Estrela Gratuita
            </button>
            <button
              type="button"
              disabled={Boolean(busyAction)}
              onClick={() => handleLabGrantChart('prism')}
              className="px-3 py-2 rounded-xl bg-fuchsia-500/20 hover:bg-fuchsia-500/30 disabled:opacity-40 border border-fuchsia-400/50 text-fuchsia-200 text-xs font-black cursor-pointer transition"
            >
              🧭 +1 Prisma Astral
            </button>
            <button
              type="button"
              disabled={Boolean(busyAction)}
              onClick={() => handleLabGrantChart('star_swap')}
              className="px-3 py-2 rounded-xl bg-violet-500/20 hover:bg-violet-500/30 disabled:opacity-40 border border-violet-400/50 text-violet-200 text-xs font-black cursor-pointer transition"
            >
              ✨ +1 Centelha Estelar
            </button>

            <button
              type="button"
              disabled={Boolean(busyAction) || missingMoviesInGalaxy.length === 0}
              onClick={handleLabMarkRandomReady}
              className="px-3 py-2 rounded-xl bg-emerald-500/20 hover:bg-emerald-500/30 disabled:opacity-40 border border-emerald-400/50 text-emerald-200 text-xs font-black cursor-pointer transition"
            >
              ✨ Simular Notificação ¹ (Pronta)
            </button>

            <button
              type="button"
              disabled={Boolean(busyAction) || missingMoviesInGalaxy.length === 0}
              onClick={handleLabLightRandomStar}
              className="px-3 py-2 rounded-xl bg-cyan-500/20 hover:bg-cyan-500/30 disabled:opacity-40 border border-cyan-400/50 text-cyan-200 text-xs font-black cursor-pointer transition"
            >
              🌟 Acender 1 Estrela Aleatória
            </button>

            <button
              type="button"
              disabled={
                Boolean(busyAction) ||
                !selectedConstellation ||
                selectedConstellation.status === 'illuminated'
              }
              onClick={handleLabIlluminateSelected}
              className="px-3 py-2 rounded-xl bg-yellow-500/20 hover:bg-yellow-500/30 disabled:opacity-40 border border-yellow-400/50 text-yellow-200 text-xs font-black cursor-pointer transition"
            >
              ✨ Iluminar Focada 100%
            </button>

            <button
              type="button"
              disabled={Boolean(busyAction) || constellations.length === 0}
              onClick={() => handleLabSpectacleTest()}
              title={
                selectedConstellation
                  ? `Testar cascata estelar + supernova em ${selectedConstellation.name} sem gastar saldo real`
                  : 'Testar espetáculo 100% na constelação do céu'
              }
              className="px-3.5 py-2 rounded-xl bg-gradient-to-r from-amber-500/25 via-fuchsia-500/20 to-cyan-500/25 hover:brightness-125 disabled:opacity-40 border border-amber-300/60 text-amber-100 text-xs font-black cursor-pointer shadow-[0_0_16px_rgba(251,191,36,0.2)] transition flex items-center gap-1.5"
            >
              <span>🎆</span>
              <span>
                Testar Espetáculo 100%
                {selectedConstellation ? ` (${selectedConstellation.symbol} ${selectedConstellation.name})` : ''}
              </span>
            </button>

            <button
              type="button"
              disabled={Boolean(busyAction) || progression.canOpenNextGalaxy || progression.nextGalaxyExists}
              onClick={handleLabPreparePortal}
              className="px-3 py-2 rounded-xl bg-indigo-500/25 hover:bg-indigo-500/35 disabled:opacity-40 border border-indigo-400/55 text-indigo-100 text-xs font-black cursor-pointer transition"
            >
              🛸 Preparar Portal (10/10 + 5✦)
            </button>

            <button
              type="button"
              disabled={Boolean(busyAction)}
              onClick={() => handleOpenNextGalaxy(true)}
              className="px-3 py-2 rounded-xl bg-emerald-500/20 hover:bg-emerald-500/30 disabled:opacity-40 border border-emerald-400/50 text-emerald-200 text-xs font-black cursor-pointer transition"
            >
              🌌 Forçar Abrir Próx. Galáxia
            </button>

            <div className="ml-auto flex items-center gap-2">
              {!confirmClearMode ? (
                <>
                  <button
                    type="button"
                    disabled={Boolean(busyAction) || constellations.length === 0}
                    onClick={() => setConfirmClearMode('galaxy')}
                    className="px-2.5 py-2 rounded-xl bg-zinc-900 hover:bg-rose-950/60 disabled:opacity-40 border border-rose-500/40 text-rose-300 text-xs font-bold cursor-pointer"
                  >
                    🧹 Limpar Galáxia
                  </button>
                  <button
                    type="button"
                    disabled={Boolean(busyAction)}
                    onClick={() => setConfirmClearMode('all')}
                    className="px-2.5 py-2 rounded-xl bg-zinc-900 hover:bg-rose-950/60 border border-rose-500/40 text-rose-300 text-xs font-bold cursor-pointer"
                  >
                    🗑️ Resetar Tudo
                  </button>
                </>
              ) : (
                <div className="flex items-center gap-1.5 bg-zinc-950 border border-rose-500/60 rounded-xl px-2.5 py-1.5">
                  <span className="text-[10.5px] font-bold text-rose-200">
                    {confirmClearMode === 'all' ? 'Resetar todas?' : `Limpar G${activeGalaxyNumber}?`}
                  </span>
                  <button
                    type="button"
                    onClick={() => handleClearSky(confirmClearMode === 'all')}
                    className="px-2 py-0.5 rounded-lg bg-rose-500 text-white text-[10px] font-black cursor-pointer"
                  >
                    Confirmar
                  </button>
                  <button
                    type="button"
                    onClick={() => setConfirmClearMode(null)}
                    className="px-1.5 py-0.5 text-[10px] text-zinc-300 cursor-pointer"
                  >
                    Cancelar
                  </button>
                </div>
              )}
            </div>
          </div>
        </section>
      )}

      {labBanner && (
        <div className="rounded-2xl bg-amber-500/12 border border-amber-400/45 px-4 py-3 text-xs font-bold text-amber-100 flex items-center justify-between gap-2 shadow-[0_0_24px_rgba(251,191,36,0.12)]">
          <span>{labBanner}</span>
          <button type="button" onClick={() => setLabBanner('')} className="cursor-pointer">
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {errorMsg && (
        <div className="rounded-2xl bg-rose-500/15 border border-rose-500/45 px-4 py-3 text-xs font-bold text-rose-200 flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <AlertTriangle className="w-4 h-4 shrink-0 text-rose-400" />
            <span>{errorMsg}</span>
          </div>
          <button type="button" onClick={() => setErrorMsg('')} className="cursor-pointer">
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {mainView === 'worlds' ? (
        /* ==================================================================
           MAPA ESTRELADO DAS GALÁXIAS ("VER TUDO") — MUNDOS & TELEMETRIA
           ================================================================== */
        (() => {
          const mapW = Math.max(2040, 290 + Math.max(0, worldMap.length - 1) * 380 + 290);
          const mapH = 920;
          const worldNodes = worldMap.map((w, idx) => ({
            ...w,
            wx: 290 + idx * 380,
            wy: idx % 2 === 0 ? 550 : 255,
          }));
          const hoveredWorldObj =
            hoverWorldNum != null
              ? worldNodes.find((w) => w.galaxyNumber === hoverWorldNum) || null
              : null;
          const inspectedWorld =
            worldNodes.find(
              (w) => w.galaxyNumber === (selectedMapWorldNum ?? activeGalaxyNumber)
            ) ||
            worldNodes[0] ||
            null;

          let hoverLeft = mapCursorPos.x + 18;
          let hoverTop = mapCursorPos.y - 44;
          if (mapViewportRef.current) {
            const vw = mapViewportRef.current.clientWidth || 900;
            const vh = mapViewportRef.current.clientHeight || 520;
            if (hoverLeft + 295 > vw - 12) hoverLeft = Math.max(12, mapCursorPos.x - 308);
            if (hoverTop + 235 > vh - 12) hoverTop = Math.max(12, vh - 245);
            if (hoverTop < 12) hoverTop = 12;
          }

          return (
            <section className="flex flex-col gap-5">
              <div className="relative rounded-3xl border border-indigo-500/40 bg-[#020512] shadow-[0_0_65px_rgba(99,102,241,0.18)] overflow-hidden">
                {/* Cabeçalho HUD flutuante do Mapa Universal */}
                <div className="absolute top-3 left-3 right-3 z-20 flex flex-wrap items-center justify-between gap-2 pointer-events-none">
                  <div className="pointer-events-auto flex flex-wrap items-center gap-2">
                    <span className="px-3 py-1 rounded-full bg-zinc-950/85 border border-indigo-400/50 text-indigo-200 text-[11px] font-black backdrop-blur-md flex items-center gap-1.5">
                      <span>🗺️ Mapa Cósmico • 1 clique inspeciona abaixo • 2 cliques entra na Galáxia</span>
                    </span>
                    <span className="px-2.5 py-1 rounded-full bg-zinc-950/80 border border-zinc-800 text-zinc-300 text-[10.5px] font-bold backdrop-blur-md">
                      {galaxiesList.length}/{worldMap.length} Abertas • {globalStats.totalIlluminated}/{globalStats.totalConstellations} Constelações 100%
                    </span>
                  </div>

                  <button
                    type="button"
                    onClick={() => setMainView('sky')}
                    className="pointer-events-auto px-3.5 py-1.5 rounded-xl bg-cyan-400 hover:brightness-110 text-slate-950 text-xs font-black cursor-pointer shadow-lg shadow-cyan-500/20"
                  >
                    🔭 Voltar para {progression.title}
                  </button>
                </div>

                {/* Céu Estrelado das Galáxias */}
                <div
                  ref={mapViewportRef}
                  onMouseMove={(e) => {
                    if (!mapViewportRef.current) return;
                    const rect = mapViewportRef.current.getBoundingClientRect();
                    setMapCursorPos({ x: e.clientX - rect.left, y: e.clientY - rect.top });
                  }}
                  onMouseLeave={() => setHoverWorldNum(null)}
                  className="relative w-full h-[460px] sm:h-[540px] lg:h-[580px] overflow-x-auto overflow-y-hidden"
                >
                  {/* Nebulosa profunda de fundo */}
                  <div
                    className="pointer-events-none absolute inset-0"
                    style={{
                      background:
                        'radial-gradient(ellipse 65% 50% at 22% 65%, rgba(56,189,248,0.16), transparent 60%), radial-gradient(ellipse 55% 45% at 52% 40%, rgba(251,113,133,0.12), transparent 62%), radial-gradient(ellipse 65% 55% at 82% 58%, rgba(251,191,36,0.13), transparent 62%), linear-gradient(155deg, #02040e 0%, #050c24 52%, #030614 100%)',
                    }}
                  />

                  {/* Flash sutil de mergulho em hiperespaço */}
                  {warpingWorldNum && (
                    <div
                      className="pointer-events-none absolute inset-0 z-30 animate-pulse"
                      style={{
                        background:
                          'radial-gradient(circle at center, rgba(255,255,255,0.22) 0%, rgba(56,189,248,0.12) 40%, transparent 72%)',
                      }}
                    />
                  )}

                  <svg
                    ref={mapSvgRef}
                    viewBox={`0 0 ${mapW} ${mapH}`}
                    preserveAspectRatio="xMidYMid meet"
                    className="w-full h-full min-w-[820px] block select-none relative z-10"
                  >
                    <defs>
                      <filter id="worldGlow" filterUnits="userSpaceOnUse" x="-800" y="-800" width={mapW + 1600} height={mapH + 1600}>
                        <feGaussianBlur stdDeviation="8" result="blur" />
                        <feMerge>
                          <feMergeNode in="blur" />
                          <feMergeNode in="SourceGraphic" />
                        </feMerge>
                      </filter>
                    </defs>

                    {/* Faixa galáctica e estrelas cintilantes de fundo */}
                    <path
                      d={`M -100 620 Q ${mapW * 0.45} 260 ${mapW + 100} 420`}
                      fill="none"
                      stroke="rgba(129,140,248,0.06)"
                      strokeWidth={180}
                    />
                    {BACKGROUND_STARS.filter((b) => b.x >= 0 && b.x <= SKY_W && b.y >= 0 && b.y <= SKY_H).map(
                      (bg) => (
                        <circle
                          key={`wbg_${bg.id}`}
                          cx={(bg.x / SKY_W) * mapW}
                          cy={(bg.y / SKY_H) * mapH}
                          r={bg.r}
                          fill={bg.color}
                          opacity={bg.opacity * 0.85}
                          className="obs-twinkle"
                          style={{
                            animationDelay: bg.delay,
                            animationDuration: bg.duration,
                          }}
                        />
                      )
                    )}

                    {/* Chuva de Meteoros cruzando o Mapa do Universo */}
                    {[
                      { x: 180, y: 110, dx: 420, dy: 165, len: 85, dur: '7.5s', delay: '0s', color: '#7dd3fc' },
                      { x: 760, y: 80, dx: 390, dy: 155, len: 92, dur: '9.2s', delay: '2.4s', color: '#34d399' },
                      { x: 1220, y: 130, dx: 440, dy: 175, len: 96, dur: '8.1s', delay: '4.6s', color: '#fb7185' },
                      { x: 1520, y: 520, dx: 360, dy: 145, len: 88, dur: '6.9s', delay: '1.3s', color: '#fde047' },
                    ].map((mt, idx) => {
                      const lx = (mt.dx / Math.hypot(mt.dx, mt.dy)) * mt.len;
                      const ly = (mt.dy / Math.hypot(mt.dx, mt.dy)) * mt.len;
                      return (
                        <g key={`wm_${idx}`} transform={`translate(${mt.x}, ${mt.y})`}>
                          <g
                            className="obs-meteor-fly"
                            style={{
                              '--mdx': `${mt.dx}px`,
                              '--mdy': `${mt.dy}px`,
                              animationDuration: mt.dur,
                              animationDelay: mt.delay,
                            }}
                          >
                            <line x1={0} y1={0} x2={-lx} y2={-ly} stroke={mt.color} strokeWidth={4} opacity={0.35} strokeLinecap="round" />
                            <line x1={0} y1={0} x2={-lx} y2={-ly} stroke="#ffffff" strokeWidth={1.6} opacity={0.95} strokeLinecap="round" />
                            <circle cx={0} cy={0} r={2.4} fill="#ffffff" />
                          </g>
                        </g>
                      );
                    })}

                    {/* Pontes Intergalácticas ligando Galáxia N -> N+1 */}
                    {worldNodes.slice(0, -1).map((fromW, i) => {
                      const toW = worldNodes[i + 1];
                      const ctrlX = (fromW.wx + toW.wx) / 2;
                      const ctrlY = (fromW.wy + toW.wy) / 2 + (i % 2 === 0 ? -95 : 95);
                      const pathD = `M ${fromW.wx} ${fromW.wy} Q ${ctrlX} ${ctrlY} ${toW.wx} ${toW.wy}`;
                      const isOpenRoute = toW.unlocked || toW.canOpenFromMap;
                      const routeColor = toW.canOpenFromMap
                        ? '#fbbf24'
                        : toW.unlocked
                          ? toW.theme?.accentColor || '#38bdf8'
                          : '#475569';
                      return (
                        <g key={`route_${fromW.galaxyNumber}`}>
                          <path
                            d={pathD}
                            fill="none"
                            stroke={routeColor}
                            strokeWidth={isOpenRoute ? 7 : 2.5}
                            opacity={isOpenRoute ? 0.25 : 0.28}
                            strokeDasharray={isOpenRoute ? undefined : '10 12'}
                            strokeLinecap="round"
                          />
                          <path
                            d={pathD}
                            fill="none"
                            stroke={routeColor}
                            strokeWidth={isOpenRoute ? 2.4 : 1.5}
                            opacity={isOpenRoute ? 0.9 : 0.45}
                            strokeDasharray={isOpenRoute ? '14 16' : '8 12'}
                            strokeLinecap="round"
                            className={isOpenRoute ? 'obs-wire-shimmer' : ''}
                          />
                        </g>
                      );
                    })}

                    {/* Cada Galáxia Espiral/Cósmica Clicável no Universo */}
                    {worldNodes.map((w) => {
                      const accent = w.theme?.accentColor || '#38bdf8';
                      const secondary = w.theme?.secondaryColor || '#6366f1';
                      const isHovered = hoverWorldNum === w.galaxyNumber;
                      const isSelectedMap = (selectedMapWorldNum ?? activeGalaxyNumber) === w.galaxyNumber;
                      const isWarping = warpingWorldNum === w.galaxyNumber;
                      const scaleFactor = isWarping ? 1.3 : isHovered ? 1.12 : isSelectedMap ? 1.07 : 1;

                      // 10 estrelinhas orbitais representando as 10 constelações dessa Galáxia
                      const orbitPips = Array.from({ length: 10 }, (_, pipIdx) => {
                        const ang = (pipIdx / 10) * Math.PI * 2 - Math.PI / 2;
                        const px = Math.cos(ang) * 116;
                        const py = Math.sin(ang) * 68;
                        const con = w.constellationPreviews?.[pipIdx];
                        return { pipIdx, px, py, con };
                      });

                      return (
                        <g
                          key={`world_${w.galaxyNumber}`}
                          transform={`translate(${w.wx}, ${w.wy})`}
                          onMouseEnter={() => setHoverWorldNum(w.galaxyNumber)}
                          onMouseLeave={() =>
                            setHoverWorldNum((prev) => (prev === w.galaxyNumber ? null : prev))
                          }
                          onClick={() => setSelectedMapWorldNum(w.galaxyNumber)}
                          onDoubleClick={() => {
                            if (w.unlocked) {
                              enterGalaxyWithWarp({
                                galaxyNumber: w.galaxyNumber,
                                wx: w.wx,
                                wy: w.wy,
                                mapW,
                                mapH,
                              });
                            } else if (w.canOpenFromMap) {
                              handleOpenNextGalaxy(false);
                            }
                          }}
                          style={{ cursor: 'pointer' }}
                        >
                          <circle cx={0} cy={0} r={148} fill="transparent" />

                          <g
                            style={{
                              transform: `scale(${scaleFactor})`,
                              transition: 'transform 260ms cubic-bezier(0.22, 1, 0.36, 1)',
                            }}
                          >
                            {/* Halo atmosférico da Galáxia */}
                            <circle
                              cx={0}
                              cy={0}
                              r={138}
                              fill={w.unlocked ? accent : secondary}
                              opacity={w.unlocked ? (isSelectedMap || isHovered ? 0.18 : 0.09) : 0.045}
                              filter="url(#worldGlow)"
                            />

                            {/* Anel de indicação (Selecionada / Hover / Portal Pronto) */}
                            {(w.isCurrent || isHovered || w.canOpenFromMap || isSelectedMap) && (
                              <circle
                                cx={0}
                                cy={0}
                                r={130}
                                fill="none"
                                stroke={
                                  w.canOpenFromMap
                                    ? '#fbbf24'
                                    : isSelectedMap
                                      ? '#ffffff'
                                      : accent
                                }
                                strokeWidth={isSelectedMap || isHovered ? 2.4 : 1.5}
                                strokeDasharray={w.isCurrent ? '8 6' : '4 5'}
                                opacity={0.92}
                              />
                            )}

                            {/* Corpo visual único da Galáxia */}
                            {renderSpiralGalaxyVisualSvg(w)}

                            {/* 10 pontinhos das Constelações em órbita da Galáxia */}
                            {w.unlocked &&
                              orbitPips.map(({ pipIdx, px, py, con }) => (
                                <circle
                                  key={pipIdx}
                                  cx={px}
                                  cy={py}
                                  r={con ? (con.status === 'illuminated' ? 4.8 : 3.8) : 2.1}
                                  fill={
                                    con
                                      ? con.status === 'illuminated'
                                        ? '#fde047'
                                        : accent
                                      : 'rgba(148,163,184,0.28)'
                                  }
                                  stroke={con ? '#ffffff' : 'none'}
                                  strokeWidth={con ? 0.8 : 0}
                                />
                              ))}

                            {/* Núcleo Galáctico */}
                            {w.unlocked ? (
                              <g>
                                <circle cx={0} cy={0} r={20} fill={accent} opacity={0.35} />
                                <circle cx={0} cy={0} r={11} fill="#ffffff" filter="url(#worldGlow)" />
                                {w.isCompleted && (
                                  <circle
                                    cx={0}
                                    cy={0}
                                    r={27}
                                    fill="none"
                                    stroke="#fbbf24"
                                    strokeWidth={2}
                                  />
                                )}
                              </g>
                            ) : w.canOpenFromMap ? (
                              <g className="obs-star-pulse" style={{ animationDuration: '1.8s' }}>
                                <circle cx={0} cy={0} r={24} fill="#fbbf24" opacity={0.35} />
                                <circle cx={0} cy={0} r={14} fill="#fde047" />
                                <text x={0} y={5} textAnchor="middle" fontSize={14} fill="#18181b" fontWeight="900">
                                  🚀
                                </text>
                              </g>
                            ) : (
                              (() => {
                                const up = w.unlockProgress;
                                const upPct = Number(up?.overallPct || 0);
                                const ringC = 176;
                                const dashOffset = Math.round(ringC - (ringC * upPct) / 100);
                                return (
                                  <g>
                                    <circle
                                      cx={0}
                                      cy={0}
                                      r={28}
                                      fill="rgba(9,9,11,0.88)"
                                      stroke="rgba(148,163,184,0.28)"
                                      strokeWidth={3}
                                    />
                                    {w.isFrontierNext && (
                                      <circle
                                        cx={0}
                                        cy={0}
                                        r={28}
                                        fill="none"
                                        stroke={upPct >= 65 ? '#fbbf24' : '#38bdf8'}
                                        strokeWidth={3.4}
                                        strokeLinecap="round"
                                        strokeDasharray={ringC}
                                        strokeDashoffset={dashOffset}
                                        transform="rotate(-90)"
                                      />
                                    )}
                                    <text x={0} y={w.isFrontierNext ? 2 : 6} textAnchor="middle" fontSize={17}>
                                      🔒
                                    </text>
                                    {w.isFrontierNext && (
                                      <text
                                        x={0}
                                        y={20}
                                        textAnchor="middle"
                                        fontSize={11}
                                        fontWeight="900"
                                        fill="#fde047"
                                      >
                                        {upPct}%
                                      </text>
                                    )}
                                  </g>
                                );
                              })()
                            )}
                          </g>

                          {/* Placa Ampliada com Barra Criativa nos Níveis Travados */}
                          <g transform="translate(0, 144)">
                            {(() => {
                              const up = w.unlockProgress;
                              const upPct = Number(up?.overallPct || 0);
                              const isLocked = !w.unlocked && !w.canOpenFromMap;
                              const plaqueH = isLocked ? 86 : 64;
                              let lockedSub = '🔒 Trancada';
                              if (w.isFrontierNext && up) {
                                const cMiss = Number(up.constellationsMissing || 0);
                                const mLeft = Math.max(0, Number(up.moviesPctTarget || 50) - Number(up.moviesPctCurrent || 0));
                                lockedSub =
                                  cMiss > 0
                                    ? `🔒 Falta +${cMiss} constel. • ${up.illuminatedCurrent}/${up.illuminatedTarget}✦ ou ${up.moviesPctCurrent}%/${up.moviesPctTarget}%`
                                    : `🔒 Falta +${up.illuminatedMissing}✦ 100% ou +${mLeft}% filmes`;
                              } else if (isLocked) {
                                const hops = Math.max(1, w.galaxyNumber - highestGalaxyNumber);
                                lockedSub = `⛓️ Requer Nível ${w.galaxyNumber - 1} • Faltam ${hops} portais`;
                              }

                              return (
                                <>
                                  <rect
                                    x={-184}
                                    y={0}
                                    width={368}
                                    height={plaqueH}
                                    rx={16}
                                    fill={isSelectedMap ? 'rgba(8,22,48,0.95)' : 'rgba(2,6,23,0.9)'}
                                    stroke={
                                      w.canOpenFromMap
                                        ? '#fbbf24'
                                        : isSelectedMap
                                          ? '#ffffff'
                                          : w.unlocked
                                            ? accent
                                            : w.isFrontierNext
                                              ? 'rgba(56,189,248,0.65)'
                                              : 'rgba(113,113,122,0.55)'
                                    }
                                    strokeWidth={isSelectedMap || isHovered ? 2.4 : 1.4}
                                  />
                                  <text
                                    x={0}
                                    y={25}
                                    textAnchor="middle"
                                    fill="#ffffff"
                                    fontSize={16.5}
                                    fontWeight="900"
                                  >
                                    {w.theme?.badgeEmoji || '🌌'} {w.title}
                                  </text>
                                  <text
                                    x={0}
                                    y={48}
                                    textAnchor="middle"
                                    fill={
                                      w.canOpenFromMap
                                        ? '#fde047'
                                        : w.unlocked
                                          ? '#67e8f9'
                                          : w.isFrontierNext
                                            ? '#fcd34d'
                                            : '#d4d4d8'
                                    }
                                    fontSize={12.5}
                                    fontWeight="800"
                                  >
                                    {w.unlocked
                                      ? `${w.constellationsCount}/10 const. • ${w.galaxyMoviesPct}% • Faltam ${w.missingMoviesCount}`
                                      : w.canOpenFromMap
                                        ? '🚀 Portal Pronto! Clique para abrir'
                                        : lockedSub}
                                  </text>
                                  {isLocked && (
                                    <g transform="translate(0, 62)">
                                      <rect
                                        x={-156}
                                        y={0}
                                        width={266}
                                        height={10}
                                        rx={5}
                                        fill="rgba(15,23,42,0.96)"
                                        stroke="rgba(148,163,184,0.38)"
                                        strokeWidth={1}
                                      />
                                      {w.isFrontierNext && upPct > 0 ? (
                                        <rect
                                          x={-156}
                                          y={0}
                                          width={Math.max(12, Math.round((upPct / 100) * 266))}
                                          height={10}
                                          rx={5}
                                          fill={upPct >= 65 ? '#fbbf24' : '#38bdf8'}
                                        />
                                      ) : null}
                                      <text
                                        x={138}
                                        y={9}
                                        textAnchor="middle"
                                        fill={w.isFrontierNext ? '#67e8f9' : '#a1a1aa'}
                                        fontSize={12.5}
                                        fontWeight="900"
                                      >
                                        {w.isFrontierNext ? `${upPct}%` : `G${w.galaxyNumber - 1}`}
                                      </text>
                                    </g>
                                  )}
                                </>
                              );
                            })()}
                          </g>
                        </g>
                      );
                    })}
                  </svg>

                  {/* POPOVER FLUTUANTE NO MOUSE (NOME COMPLETO SEM "...") */}
                  {hoveredWorldObj && !warpingWorldNum && (
                    <div
                      style={{ left: `${hoverLeft}px`, top: `${hoverTop}px` }}
                      className="pointer-events-none absolute z-30 w-[290px] rounded-2xl border border-cyan-400/55 bg-zinc-950/95 p-3.5 backdrop-blur-xl shadow-[0_14px_40px_rgba(0,0,0,0.88)] flex flex-col gap-2"
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div className="flex flex-col">
                          <span className="text-[9.5px] font-black uppercase tracking-wider text-indigo-300">
                            {hoveredWorldObj.theme?.tierLabel || `Nível ${hoveredWorldObj.galaxyNumber}`}
                          </span>
                          <span className="text-xs font-black text-white leading-snug">
                            {hoveredWorldObj.theme?.badgeEmoji} {hoveredWorldObj.title}
                          </span>
                        </div>
                        <span
                          className={`px-2 py-0.5 rounded-full text-[9px] font-black uppercase shrink-0 ${
                            hoveredWorldObj.unlocked
                              ? 'bg-emerald-500/20 text-emerald-200'
                              : 'bg-zinc-800 text-zinc-300'
                          }`}
                        >
                          {hoveredWorldObj.unlocked ? 'Aberta' : 'Trancada'}
                        </span>
                      </div>

                      <div className="text-[10.5px] text-zinc-300 leading-relaxed">
                        {hoveredWorldObj.theme?.perkSummary}
                      </div>
                      {hoveredWorldObj.theme?.worldSignature && (
                        <div className="text-[10px] font-bold text-cyan-200/90">
                          {hoveredWorldObj.theme.worldSignature}
                        </div>
                      )}

                      {hoveredWorldObj.unlocked ? (
                        <div className="grid grid-cols-3 gap-1.5 text-center text-[10px] bg-zinc-900/90 rounded-xl p-2 border border-zinc-800">
                          <div>
                            <div className="text-zinc-400 font-bold">Constelações</div>
                            <div className="text-white font-black font-mono">
                              {hoveredWorldObj.constellationsCount}/10
                            </div>
                          </div>
                          <div>
                            <div className="text-zinc-400 font-bold">Progresso</div>
                            <div className="text-cyan-300 font-black font-mono">
                              {hoveredWorldObj.galaxyMoviesPct}%
                            </div>
                          </div>
                          <div>
                            <div className="text-zinc-400 font-bold">Faltam</div>
                            <div className="text-rose-300 font-black font-mono">
                              {hoveredWorldObj.missingMoviesCount}
                            </div>
                          </div>
                        </div>
                      ) : hoveredWorldObj.unlockProgress?.isFrontierNext ? (
                        <div className="rounded-xl bg-amber-500/10 border border-amber-400/35 p-2.5 flex flex-col gap-1.5 text-[10px]">
                          <div className="flex items-center justify-between font-black text-amber-200">
                            <span>🔒 Falta p/ Liberar</span>
                            <span className="font-mono">{hoveredWorldObj.unlockProgress.overallPct}%</span>
                          </div>
                          <div>
                            <div className="flex items-center justify-between text-zinc-300 font-bold mb-0.5">
                              <span>Constelações G{hoveredWorldObj.unlockProgress.prerequisiteGalaxyNumber}</span>
                              <span className="font-mono text-cyan-300">
                                {hoveredWorldObj.unlockProgress.constellationsCurrent}/
                                {hoveredWorldObj.unlockProgress.constellationsTarget}
                              </span>
                            </div>
                            <div className="h-1.5 rounded-full bg-zinc-950 overflow-hidden">
                              <div
                                style={{ width: `${hoveredWorldObj.unlockProgress.constellationsPct}%` }}
                                className="h-full bg-cyan-400 rounded-full"
                              />
                            </div>
                          </div>
                          <div>
                            <div className="flex items-center justify-between text-zinc-300 font-bold mb-0.5">
                              <span>Maestria G{hoveredWorldObj.unlockProgress.prerequisiteGalaxyNumber}</span>
                              <span className="font-mono text-amber-300">
                                {hoveredWorldObj.unlockProgress.illuminatedCurrent}/
                                {hoveredWorldObj.unlockProgress.illuminatedTarget}✦ ou{' '}
                                {hoveredWorldObj.unlockProgress.moviesPctCurrent}%/
                                {hoveredWorldObj.unlockProgress.moviesPctTarget}%
                              </span>
                            </div>
                            <div className="h-1.5 rounded-full bg-zinc-950 overflow-hidden">
                              <div
                                style={{ width: `${hoveredWorldObj.unlockProgress.masteryPct}%` }}
                                className="h-full bg-amber-400 rounded-full"
                              />
                            </div>
                          </div>
                        </div>
                      ) : (
                        <div className="rounded-xl bg-zinc-900/90 border border-zinc-700/70 p-2 text-[10.5px] text-zinc-300 leading-snug flex flex-col gap-1">
                          <div>🔒 {hoveredWorldObj.unlockHint}</div>
                          <div className="text-[9.5px] font-mono text-amber-300/90">
                            Faltam {Math.max(1, hoveredWorldObj.galaxyNumber - highestGalaxyNumber)} portais para chegar aqui
                          </div>
                        </div>
                      )}

                      <div className="flex items-center justify-between text-[10px] pt-0.5">
                        <span className="text-amber-300 font-bold">
                          ✨ +{hoveredWorldObj.futureRewards?.xpEstimate || 200} XP • 🪙{' '}
                          +{hoveredWorldObj.futureRewards?.goldEstimate || 100} Ouro (Portal)
                        </span>
                      </div>
                      <div className="text-[10px] font-black text-cyan-300">
                        Clique para inspecionar abaixo • Duplo clique para entrar
                      </div>
                    </div>
                  )}
                </div>
              </div>

              {/* ================================================================
                  ESTAÇÃO DE TELEMETRIA CRIATIVA DA GALÁXIA SELECIONADA
                 ================================================================ */}
              {inspectedWorld && (
                <div
                  style={{ borderColor: `${inspectedWorld.theme?.accentColor || '#38bdf8'}60` }}
                  className="rounded-3xl border bg-gradient-to-br from-[#04091a] via-zinc-950 to-zinc-950 p-5 sm:p-6 shadow-[0_0_45px_rgba(8,145,178,0.14)] flex flex-col gap-5"
                >
                  {/* Cabeçalho Completo + Botão Criativo de Entrada com Zoom Warp */}
                  <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 border-b border-zinc-800/80 pb-4">
                    <div className="flex items-start gap-3.5">
                      <div
                        style={{
                          borderColor: `${inspectedWorld.theme?.accentColor || '#38bdf8'}65`,
                          background: `${inspectedWorld.theme?.accentColor || '#38bdf8'}1a`,
                        }}
                        className="w-14 h-14 rounded-2xl border flex items-center justify-center text-3xl shrink-0"
                      >
                        {inspectedWorld.theme?.badgeEmoji || '🌌'}
                      </div>
                      <div>
                        <div className="flex flex-wrap items-center gap-2">
                          <h3 className="text-lg sm:text-2xl font-black text-white leading-tight">
                            {inspectedWorld.title}
                          </h3>
                          {inspectedWorld.theme?.tierLabel && (
                            <span
                              style={{
                                borderColor: `${inspectedWorld.theme.accentColor || '#38bdf8'}55`,
                                color: inspectedWorld.theme.accentColor || '#38bdf8',
                              }}
                              className="px-2.5 py-0.5 rounded-full border bg-zinc-900/90 text-[10px] font-black uppercase"
                            >
                              {inspectedWorld.theme.tierLabel}
                            </span>
                          )}
                          <span
                            className={`px-2.5 py-0.5 rounded-full text-[10px] font-black uppercase ${
                              inspectedWorld.unlocked
                                ? 'bg-cyan-500/20 border border-cyan-400/50 text-cyan-200'
                                : 'bg-zinc-800 border border-zinc-700 text-zinc-300'
                            }`}
                          >
                            {inspectedWorld.unlocked
                              ? inspectedWorld.isCurrent
                                ? 'Explorando Agora'
                                : 'Aberta para Viagem'
                              : 'Trancada'}
                          </span>
                        </div>
                        <p className="text-xs text-zinc-300 mt-1 leading-relaxed">
                          {inspectedWorld.theme?.perkSummary}
                          {inspectedWorld.theme?.worldSignature ? (
                            <span className="text-cyan-200/90 font-semibold">
                              {' '}• {inspectedWorld.theme.worldSignature}
                            </span>
                          ) : null}
                        </p>
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center gap-2 shrink-0">
                      {inspectedWorld.unlocked ? (
                        <button
                          type="button"
                          disabled={Boolean(warpingWorldNum)}
                          onClick={() =>
                            enterGalaxyWithWarp({
                              galaxyNumber: inspectedWorld.galaxyNumber,
                              wx: inspectedWorld.wx,
                              wy: inspectedWorld.wy,
                              mapW,
                              mapH,
                            })
                          }
                          style={{
                            background: `linear-gradient(135deg, ${inspectedWorld.theme?.accentColor || '#38bdf8'}, ${inspectedWorld.theme?.secondaryColor || '#6366f1'})`,
                          }}
                          className="px-6 py-3 rounded-2xl text-slate-950 font-black text-xs sm:text-sm uppercase tracking-wider cursor-pointer hover:brightness-110 shadow-[0_0_30px_rgba(56,189,248,0.35)] transition flex items-center gap-2"
                        >
                          <span>🚀 Entrar na Galáxia {inspectedWorld.galaxyNumber}</span>
                        </button>
                      ) : inspectedWorld.canOpenFromMap ? (
                        <button
                          type="button"
                          disabled={Boolean(busyAction)}
                          onClick={() => handleOpenNextGalaxy(false)}
                          className="relative px-6 py-3 rounded-2xl bg-gradient-to-r from-amber-400 to-yellow-300 hover:brightness-110 text-zinc-950 font-black text-xs uppercase tracking-wider cursor-pointer shadow-lg shadow-amber-500/30"
                        >
                          <span className="absolute -top-2 -right-2 min-w-[22px] h-[22px] px-1 rounded-full bg-rose-500 border-2 border-zinc-950 text-white text-[11px] font-black flex items-center justify-center animate-bounce">
                            1
                          </span>
                          🚀 Desbloquear Galáxia {inspectedWorld.galaxyNumber}
                        </button>
                      ) : (
                        inspectedWorld.isFrontierNext &&
                        showLab && (
                          <button
                            type="button"
                            disabled={Boolean(busyAction)}
                            onClick={() => handleOpenNextGalaxy(true)}
                            className="px-4 py-2.5 rounded-2xl bg-amber-500/20 hover:bg-amber-500/30 border border-amber-400/50 text-amber-200 font-black text-xs cursor-pointer"
                          >
                            🔓 Lab: Abrir Mundo Agora
                          </button>
                        )
                      )}
                    </div>
                  </div>

                  {/* Telemetria Criativa: Aberta vs Nível Travado com Barras do que Falta */}
                  {inspectedWorld.unlocked ? (
                    <>
                      <div className="grid grid-cols-1 md:grid-cols-3 gap-3.5">
                        {/* Medidor 1: 10 Cristais de Constelações */}
                        <div className="rounded-2xl border border-zinc-800/90 bg-zinc-900/65 p-4 flex flex-col justify-between gap-2.5">
                          <div className="flex items-center justify-between text-xs">
                            <span className="font-black text-cyan-200">✨ Constelações do Mundo</span>
                            <span className="font-mono font-black text-white">
                              {inspectedWorld.constellationsCount}/{inspectedWorld.maxConstellations}
                            </span>
                          </div>
                          <div className="grid grid-cols-10 gap-1">
                            {Array.from({ length: 10 }, (_, idx) => {
                              const con = inspectedWorld.constellationPreviews?.[idx];
                              const isLit = con?.status === 'illuminated';
                              return (
                                <div
                                  key={idx}
                                  title={
                                    con
                                      ? `${con.symbol} ${con.name} (${con.litStarsCount}/${con.movieStarsCount})`
                                      : `Slot #${idx + 1} vago`
                                  }
                                  style={
                                    con && !isLit
                                      ? {
                                          background: inspectedWorld.theme?.accentColor || '#38bdf8',
                                          borderColor: '#ffffff55',
                                        }
                                      : undefined
                                  }
                                  className={`h-4 rounded-md border flex items-center justify-center text-[9px] font-black transition ${
                                    isLit
                                      ? 'bg-amber-400 border-yellow-200 text-zinc-950 shadow-[0_0_10px_rgba(251,191,36,0.5)]'
                                      : con
                                        ? 'text-slate-950'
                                        : 'bg-zinc-950 border-zinc-800 text-zinc-700'
                                  }`}
                                >
                                  {isLit ? '✦' : con ? con.symbol : ''}
                                </div>
                              );
                            })}
                          </div>
                          <div className="text-[10.5px] text-zinc-400 font-bold">
                            {inspectedWorld.illuminatedCount}/{inspectedWorld.portalTargetIlluminated} constelações 100% para o Portal
                          </div>
                        </div>

                        {/* Medidor 2: Energia Sideral dos Filmes */}
                        <div className="rounded-2xl border border-zinc-800/90 bg-zinc-900/65 p-4 flex flex-col justify-between gap-2.5">
                          <div className="flex items-center justify-between text-xs">
                            <span className="font-black text-emerald-200">⚡ Energia dos Filmes</span>
                            <span className="font-mono font-black text-white">
                              {inspectedWorld.galaxyMoviesPct}%
                            </span>
                          </div>
                          <div className="relative h-4 rounded-full bg-zinc-950 border border-zinc-800 overflow-hidden p-0.5">
                            <div
                              style={{
                                width: `${inspectedWorld.galaxyMoviesPct}%`,
                                background: `linear-gradient(90deg, ${inspectedWorld.theme?.accentColor || '#38bdf8'}, #fde047)`,
                              }}
                              className="h-full rounded-full transition-all duration-500"
                            />
                          </div>
                          <div className="flex items-center justify-between text-[10.5px] font-bold">
                            <span className="text-zinc-300">
                              {inspectedWorld.litPendingMovies}/{inspectedWorld.totalPendingMovies} assistidos
                            </span>
                            <span className="text-rose-300">
                              {inspectedWorld.missingMoviesCount} pendentes
                            </span>
                          </div>
                        </div>

                        {/* Medidor 3: Cofre & Passiva Local da Galáxia */}
                        <div className="rounded-2xl border border-amber-400/35 bg-gradient-to-br from-amber-950/30 via-zinc-900/75 to-zinc-950 p-4 flex flex-col justify-between gap-2">
                          <div className="flex items-center justify-between gap-2">
                            <span className="text-xs font-black text-amber-300">
                              🏆 Portal &amp; Passiva
                            </span>
                            <span className="px-2 py-0.5 rounded-full bg-amber-400/15 border border-amber-400/40 text-amber-200 text-[9px] font-black uppercase">
                              {Number(inspectedWorld.theme?.passiveXpPct || 0) > 0
                                ? `+${inspectedWorld.theme.passiveXpPct}% XP e 🪙 local`
                                : 'Mundo Base (0%)'}
                            </span>
                          </div>
                          <div className="grid grid-cols-2 gap-2">
                            <div className="rounded-xl bg-zinc-950/85 border border-indigo-400/30 px-2.5 py-1.5 flex items-center justify-between">
                              <span className="text-[10px] font-bold text-indigo-200">✨ XP</span>
                              <span className="text-xs font-black font-mono text-indigo-300">
                                +{inspectedWorld.futureRewards?.xpEstimate || 200}
                              </span>
                            </div>
                            <div className="rounded-xl bg-zinc-950/85 border border-amber-400/35 px-2.5 py-1.5 flex items-center justify-between">
                              <span className="text-[10px] font-bold text-amber-200">🪙 Ouro</span>
                              <span className="text-xs font-black font-mono text-amber-300">
                                +{inspectedWorld.futureRewards?.goldEstimate || 100}
                              </span>
                            </div>
                          </div>
                          <div className="text-[10px] text-zinc-400">
                            {inspectedWorld.passiveBonusLabel || 'Recompensa creditada ao abrir o Portal desta Galáxia.'}
                          </div>
                        </div>
                      </div>

                      {/* Listas Completas: Filmes que Faltam vs Filmes Já Assistidos nesta Galáxia */}
                      <div className="grid grid-cols-1 xl:grid-cols-2 gap-4">
                        {/* Faltam Assistir */}
                        <div className="rounded-2xl border border-cyan-500/30 bg-zinc-900/50 p-4 flex flex-col gap-3">
                          <div className="flex items-center justify-between border-b border-zinc-800 pb-2">
                            <span className="text-xs font-black uppercase tracking-wider text-cyan-300">
                              🔭 Faltam Assistir ({inspectedWorld.missingMovies?.length || 0})
                            </span>
                            <span className="text-[10px] font-bold text-zinc-400">Ordem Canônica</span>
                          </div>

                          {!inspectedWorld.missingMovies || inspectedWorld.missingMovies.length === 0 ? (
                            <div className="py-6 text-center text-xs font-bold text-zinc-400">
                              {inspectedWorld.constellationsCount === 0
                                ? 'Nenhuma constelação gerada ainda nesta Galáxia.'
                                : '✨ Todos os filmes sorteados nesta Galáxia já foram assistidos!'}
                            </div>
                          ) : (
                            <div className="flex flex-col gap-2 max-h-[340px] overflow-y-auto pr-1">
                              {inspectedWorld.missingMovies.map((m) => (
                                <div
                                  key={`${m.constellationId}_${m.nodeIndex}`}
                                  className="rounded-xl border border-zinc-800 bg-zinc-950/85 p-2.5 flex items-center gap-3 hover:border-cyan-400/45 transition"
                                >
                                  {m.posterUrl ? (
                                    <img
                                      src={m.posterUrl}
                                      alt={m.title || 'Filme'}
                                      className="w-10 aspect-[2/3] rounded-lg object-cover border border-zinc-700 shrink-0"
                                      loading="lazy"
                                    />
                                  ) : (
                                    <div className="w-10 aspect-[2/3] rounded-lg bg-zinc-900 border border-zinc-700 flex items-center justify-center text-base shrink-0">
                                      {m.sagaIcon || '🎬'}
                                    </div>
                                  )}
                                  <div className="min-w-0 flex-1">
                                    <div className="flex items-center justify-between gap-2 text-[10px]">
                                      <span className="font-black text-cyan-300 truncate">
                                        {m.constellationSymbol} {m.constellationName} • {m.sagaTitle}
                                      </span>
                                      <span className="font-mono text-zinc-400 shrink-0">
                                        #{m.order}/{m.totalInSaga}
                                      </span>
                                    </div>
                                    <div className="text-xs font-black text-white leading-snug mt-0.5">
                                      {m.title}{' '}
                                      <span className="text-zinc-400 font-mono text-[10px]">({m.year})</span>
                                    </div>
                                  </div>
                                  <button
                                    type="button"
                                    onClick={() => onOpenAddMovieForObservatory?.(m)}
                                    className="px-2.5 py-1.5 rounded-lg bg-cyan-400 hover:brightness-110 text-slate-950 text-[10px] font-black cursor-pointer shrink-0"
                                  >
                                    + Catalogar
                                  </button>
                                </div>
                              ))}
                            </div>
                          )}
                        </div>

                        {/* Já Assistidos / Estrelas Acesas */}
                        <div className="rounded-2xl border border-amber-400/30 bg-zinc-900/50 p-4 flex flex-col gap-3">
                          <div className="flex items-center justify-between border-b border-zinc-800 pb-2">
                            <span className="text-xs font-black uppercase tracking-wider text-amber-300">
                              ✦ Já Assistidos &amp; Ancestrais ({inspectedWorld.watchedMovies?.length || 0})
                            </span>
                            <span className="text-[10px] font-bold text-amber-200/75">Estrelas Douradas</span>
                          </div>

                          {!inspectedWorld.watchedMovies || inspectedWorld.watchedMovies.length === 0 ? (
                            <div className="py-6 text-center text-xs font-bold text-zinc-400">
                              Nenhuma estrela iluminada ainda nesta Galáxia.
                            </div>
                          ) : (
                            <div className="flex flex-col gap-2 max-h-[340px] overflow-y-auto pr-1">
                              {inspectedWorld.watchedMovies.map((m) => (
                                <div
                                  key={`w_${m.constellationId}_${m.nodeIndex}`}
                                  className="rounded-xl border border-amber-400/35 bg-gradient-to-r from-amber-950/25 via-zinc-950/90 to-zinc-950 p-2.5 flex items-center gap-3"
                                >
                                  {m.posterUrl ? (
                                    <img
                                      src={m.posterUrl}
                                      alt={m.title || 'Filme'}
                                      className="w-10 aspect-[2/3] rounded-lg object-cover border border-amber-400/50 shrink-0"
                                      loading="lazy"
                                    />
                                  ) : (
                                    <div className="w-10 aspect-[2/3] rounded-lg bg-zinc-900 border border-amber-400/40 flex items-center justify-center text-base shrink-0">
                                      {m.sagaIcon || '🎬'}
                                    </div>
                                  )}
                                  <div className="min-w-0 flex-1">
                                    <div className="flex items-center justify-between gap-2 text-[10px]">
                                      <span className="font-black text-amber-300 truncate">
                                        {m.constellationSymbol} {m.constellationName} • {m.sagaTitle}
                                      </span>
                                      <span className="font-mono text-zinc-400 shrink-0">
                                        #{m.order}/{m.totalInSaga}
                                      </span>
                                    </div>
                                    <div className="text-xs font-black text-white leading-snug mt-0.5">
                                      {m.title}{' '}
                                      <span className="text-zinc-400 font-mono text-[10px]">({m.year})</span>
                                    </div>
                                  </div>
                                  <span
                                    className={`px-2 py-1 rounded-full text-[9.5px] font-black uppercase shrink-0 ${
                                      m.role === 'ancestral'
                                        ? 'bg-amber-500/20 border border-amber-400/50 text-amber-200'
                                        : 'bg-amber-400 text-zinc-950'
                                    }`}
                                  >
                                    {m.role === 'ancestral' ? '✦ Ancestral' : '✦ Acesa'}
                                  </span>
                                </div>
                              ))}
                            </div>
                          )}
                        </div>
                      </div>
                    </>
                  ) : (
                    <LockedWorldTelemetry
                      world={inspectedWorld}
                      highestGalaxyNumber={highestGalaxyNumber}
                    />
                  )}
                </div>
              )}
            </section>
          );
        })()
      ) : (
        <>
          {/* ====================================================================
              CÉU ESTRELADO PLANETÁRIO DA GALÁXIA ATUAL (SEM CORTES)
             ==================================================================== */}
          <section
            ref={skySectionRef}
            style={{
              borderColor: skyPreset.borderGlow,
              boxShadow: `0 0 65px ${skyPreset.borderGlow.replace('0.4', '0.18').replace('0.38', '0.16')}`,
            }}
            className="relative rounded-3xl border bg-[#020512] overflow-hidden"
          >
            {/* Controles Flutuantes da Câmera */}
            <div className="absolute top-3 right-3 z-20 flex flex-wrap items-center gap-1.5">
              <button
                type="button"
                onClick={() =>
                  animateCameraTo(
                    {
                      scale: Math.min(2.6, Number((camCurrentRef.current.scale + 0.32).toFixed(2))),
                      focusX: camCurrentRef.current.focusX,
                      focusY: camCurrentRef.current.focusY,
                    },
                    320
                  )
                }
                className="px-2.5 py-1.5 rounded-xl bg-zinc-950/85 hover:bg-zinc-900 border border-zinc-700/80 text-zinc-200 text-xs font-black backdrop-blur-md cursor-pointer flex items-center gap-1"
              >
                <Plus className="w-3.5 h-3.5 text-cyan-300" /> Zoom
              </button>
              <button
                type="button"
                onClick={() =>
                  animateCameraTo(
                    {
                      scale: Math.max(0.75, Number((camCurrentRef.current.scale - 0.32).toFixed(2))),
                      focusX: camCurrentRef.current.focusX,
                      focusY: camCurrentRef.current.focusY,
                    },
                    320
                  )
                }
                className="px-2.5 py-1.5 rounded-xl bg-zinc-950/85 hover:bg-zinc-900 border border-zinc-700/80 text-zinc-200 text-xs font-black backdrop-blur-md cursor-pointer"
              >
                − Zoom
              </button>
              <button
                type="button"
                onClick={resetCameraFitAll}
                className="px-2.5 py-1.5 rounded-xl bg-zinc-950/85 hover:bg-zinc-900 border border-cyan-500/40 text-cyan-200 text-xs font-black backdrop-blur-md cursor-pointer flex items-center gap-1"
              >
                <Maximize2 className="w-3.5 h-3.5" /> Céu Inteiro
              </button>
              <button
                type="button"
                onClick={() => {
                  setHoverWorldNum(null);
                  setPinnedStar(null);
                  setHoverStar(null);
                  setMainView('worlds');
                }}
                className="px-2.5 py-1.5 rounded-xl bg-zinc-950/85 hover:bg-indigo-950/90 border border-indigo-400/55 text-indigo-200 text-xs font-black backdrop-blur-md cursor-pointer flex items-center gap-1"
              >
                <span>🗺️ Ver Tudo</span>
              </button>
            </div>

            {/* Legenda Superior Esquerda + Efeito da Constelação Focada */}
            <div className="pointer-events-none absolute top-3 left-3 z-20 flex flex-col items-start gap-2 text-[10px] font-bold">
              <span className="px-2.5 py-1 rounded-full bg-zinc-950/75 border border-zinc-800 text-zinc-300 backdrop-blur-md flex items-center gap-1.5">
                <Compass className="w-3 h-3 text-cyan-300" />
                {progression.theme?.badgeEmoji || '🌌'} Galáxia {activeGalaxyNumber} • Pôster no mouse/clique • Zoom {Math.round(camera.scale * 100)}%
              </span>
              {selectedConstellation && !celebratingConstellationId && (
                <ConstellationPowerBanner
                  constellation={selectedConstellation}
                  variant="hud"
                  onInspectConstellation={() => {
                    setLowerTab('constellation');
                    setPinnedStar(null);
                  }}
                />
              )}
            </div>

            {/* Banner Épico ao Iluminar 100% uma Constelação */}
            {constellationVictoryBanner && (
              <div
                style={{
                  borderColor: `${constellationVictoryBanner.accentColor || '#fbbf24'}cc`,
                }}
                className="obs-banner-rise absolute bottom-4 left-1/2 z-30 w-[94%] max-w-2xl rounded-2xl border bg-gradient-to-r from-amber-950/95 via-zinc-950/95 to-indigo-950/95 p-4 shadow-[0_0_60px_rgba(251,191,36,0.45)] backdrop-blur-xl flex flex-col sm:flex-row sm:items-center justify-between gap-3 overflow-hidden"
              >
                <div className="pointer-events-none absolute -top-12 -left-10 w-36 h-36 rounded-full bg-amber-400/20 blur-2xl" />
                <div className="pointer-events-none absolute -bottom-12 -right-8 w-40 h-40 rounded-full bg-indigo-400/20 blur-2xl" />

                <div className="relative z-10 flex items-center gap-3.5 min-w-0">
                  <div className="w-14 h-14 rounded-2xl bg-gradient-to-br from-amber-300/30 via-amber-500/20 to-indigo-500/25 border border-amber-300/80 flex items-center justify-center text-3xl shrink-0 shadow-[0_0_24px_rgba(251,191,36,0.45)]">
                    {constellationVictoryBanner.symbol || '✨'}
                  </div>
                  <div className="min-w-0 flex flex-col gap-0.5">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="inline-flex items-center gap-1 text-[10px] font-black uppercase tracking-widest text-amber-300">
                        <Crown className="w-3.5 h-3.5 text-amber-300" />
                        {constellationVictoryBanner.isPreview
                          ? 'Prévia Lab • Espetáculo 100%'
                          : 'Constelação 100% Iluminada!'}
                      </span>
                      {constellationVictoryBanner.bonusXp > 0 && (
                        <span className="px-2 py-0.5 rounded-full bg-emerald-400/20 border border-emerald-300/50 text-emerald-200 text-[10px] font-black">
                          +{constellationVictoryBanner.bonusXp} XP
                        </span>
                      )}
                    </div>
                    <div className="text-base font-black text-white leading-tight truncate">
                      {constellationVictoryBanner.name}
                      {constellationVictoryBanner.universeTitle && (
                        <span className="text-xs font-bold text-indigo-300 ml-2">
                          • {constellationVictoryBanner.universeTitle}
                        </span>
                      )}
                    </div>
                    <div className="text-xs font-bold text-amber-200/95 leading-snug">
                      {constellationVictoryBanner.rewardLabel}
                    </div>
                  </div>
                </div>

                <div className="relative z-10 flex items-center gap-2 self-end sm:self-center shrink-0">
                  {constellationVictoryBanner.sourceConstellation && (
                    <button
                      type="button"
                      onClick={() => handleLabSpectacleTest(constellationVictoryBanner.sourceConstellation)}
                      className="px-3 py-1.5 rounded-xl bg-amber-400/20 hover:bg-amber-400/30 border border-amber-300/60 text-amber-100 text-[11px] font-black flex items-center gap-1 cursor-pointer transition"
                    >
                      <RotateCcw className="w-3 h-3" /> Replay
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => {
                      clearCelebrateTimers();
                      setCelebratingConstellationId(null);
                      setCelebrationPhase('idle');
                      setConstellationVictoryBanner(null);
                    }}
                    className="p-2 rounded-xl bg-zinc-900/90 hover:bg-zinc-800 border border-zinc-700 text-zinc-300 cursor-pointer"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            )}

            {/* Viewport do Céu Estrelado (100% Full-Bleed SVG viewBox — zero corte nas bordas!) */}
            <div
              ref={viewportRef}
              onPointerDown={handleSkyPointerDown}
              onPointerMove={handleSkyPointerMove}
              onPointerUp={handleSkyPointerUp}
              onPointerLeave={() => {
                handleSkyPointerUp();
                setHoverStar(null);
              }}
              className={`relative w-full h-[460px] sm:h-[580px] lg:h-[640px] overflow-hidden ${
                isDragging ? 'cursor-grabbing' : 'cursor-grab'
              }`}
            >
              {/* Nebulosas e fundo cromático exclusivo do Mundo atual */}
              <div
                className="pointer-events-none absolute inset-0 transition-all duration-700"
                style={{
                  background: skyPreset.bgGradient,
                }}
              />

              <svg
                ref={svgRef}
                viewBox={initialViewBox}
                preserveAspectRatio="none"
                className="absolute inset-0 w-full h-full block select-none"
              >
                <defs>
                  <radialGradient id="obsWorldMistA" cx="50%" cy="50%" r="50%">
                    <stop offset="0%" stopColor={themeAccent} stopOpacity="0.18" />
                    <stop offset="55%" stopColor={themeSecondary} stopOpacity="0.06" />
                    <stop offset="100%" stopColor={themeAccent} stopOpacity="0" />
                  </radialGradient>
                  <radialGradient id="obsWorldMistB" cx="50%" cy="50%" r="50%">
                    <stop offset="0%" stopColor={themeSecondary} stopOpacity="0.18" />
                    <stop offset="55%" stopColor={themeAccent} stopOpacity="0.06" />
                    <stop offset="100%" stopColor={themeSecondary} stopOpacity="0" />
                  </radialGradient>
                  <radialGradient id="obsBlackHoleAura" cx="50%" cy="50%" r="50%">
                    <stop offset="0%" stopColor="#000000" stopOpacity="1" />
                    <stop offset="32%" stopColor={themeAccent} stopOpacity="0.34" />
                    <stop offset="68%" stopColor={themeSecondary} stopOpacity="0.12" />
                    <stop offset="100%" stopColor={themeSecondary} stopOpacity="0" />
                  </radialGradient>
                  <linearGradient id="obsMeteorTailGrad" x1="0%" y1="0%" x2="100%" y2="0%">
                    <stop offset="0%" stopColor={themeAccent} stopOpacity="0" />
                    <stop offset="60%" stopColor={themeAccent} stopOpacity="0.5" />
                    <stop offset="100%" stopColor="#ffffff" stopOpacity="0.95" />
                  </linearGradient>
                  <linearGradient id="obsMeteorCoreGrad" x1="0%" y1="0%" x2="100%" y2="0%">
                    <stop offset="0%" stopColor="#ffffff" stopOpacity="0" />
                    <stop offset="100%" stopColor="#ffffff" stopOpacity="1" />
                  </linearGradient>
                  <filter id="nebulaBlur" filterUnits="userSpaceOnUse" x="-2000" y="-2000" width="7000" height="6000">
                    <feGaussianBlur stdDeviation="42" />
                  </filter>
                  <radialGradient id="obsNebulaGlow" cx="50%" cy="50%" r="50%">
                    <stop offset="0%" stopColor={skyPreset.wire} stopOpacity="0.28" />
                    <stop offset="60%" stopColor={themeSecondary} stopOpacity="0.1" />
                    <stop offset="100%" stopColor="#020512" stopOpacity="0" />
                  </radialGradient>
                  <radialGradient id="obsGoldGlow" cx="50%" cy="50%" r="50%">
                    <stop offset="0%" stopColor="#fbbf24" stopOpacity="0.38" />
                    <stop offset="55%" stopColor="#f59e0b" stopOpacity="0.14" />
                    <stop offset="100%" stopColor="#020512" stopOpacity="0" />
                  </radialGradient>
                  <radialGradient id="starHaloCyan" cx="50%" cy="50%" r="50%">
                    <stop offset="0%" stopColor="#ffffff" stopOpacity="1" />
                    <stop offset="32%" stopColor={skyPreset.haloInner} stopOpacity="0.74" />
                    <stop offset="100%" stopColor={skyPreset.haloOuter} stopOpacity="0" />
                  </radialGradient>
                  <radialGradient id="starHaloGold" cx="50%" cy="50%" r="50%">
                    <stop offset="0%" stopColor="#ffffff" stopOpacity="1" />
                    <stop offset="32%" stopColor="#fde047" stopOpacity="0.88" />
                    <stop offset="100%" stopColor="#f59e0b" stopOpacity="0" />
                  </radialGradient>
                  <filter id="starGlow" filterUnits="userSpaceOnUse" x="-2000" y="-2000" width="7000" height="6000">
                    <feGaussianBlur stdDeviation="4.2" result="blur" />
                    <feMerge>
                      <feMergeNode in="blur" />
                      <feMergeNode in="SourceGraphic" />
                    </feMerge>
                  </filter>
                  <filter id="wireGlow" filterUnits="userSpaceOnUse" x="-2000" y="-2000" width="7000" height="6000">
                    <feGaussianBlur stdDeviation="4.5" result="blur" />
                    <feMerge>
                      <feMergeNode in="blur" />
                      <feMergeNode in="SourceGraphic" />
                    </feMerge>
                  </filter>
                </defs>

                {/* Geometria Astronómica Exclusiva do Mundo Atual */}
                {renderWorldBackdropSvg(progression.theme?.backdropType, themeAccent, themeSecondary)}

                {/* Estrela cadente discreta */}
                <g transform="translate(280, 150)">
                  <line
                    x1={0}
                    y1={0}
                    x2={70}
                    y2={30}
                    stroke="rgba(224,242,254,0.75)"
                    strokeWidth={1.6}
                    strokeLinecap="round"
                    className="obs-shooting-star"
                  />
                </g>

              {/* 270 Estrelas distantes */}
              {BACKGROUND_STARS.map((bg) => (
                <g key={bg.id} opacity={bg.opacity}>
                  <circle
                    cx={bg.x}
                    cy={bg.y}
                    r={bg.r}
                    fill={bg.color}
                    className="obs-twinkle"
                    style={{
                      animationDelay: bg.delay,
                      animationDuration: bg.duration,
                    }}
                  />
                  {bg.hasCross && (
                    <path
                      d={`M${bg.x} ${bg.y - 6} L${bg.x} ${bg.y + 6} M${bg.x - 6} ${bg.y} L${bg.x + 6} ${bg.y}`}
                      stroke={bg.color}
                      strokeWidth={0.7}
                      opacity={0.55}
                    />
                  )}
                </g>
              ))}

              {/* Constelações da Galáxia */}
              {constellations.map((con) => {
                const isSelected = selectedConstellation?.id === con.id;
                const isIlluminated = con.status === 'illuminated';
                const isCelebratingCon = celebratingConstellationId === con.id;
                const isCelebrationClimax =
                  isCelebratingCon &&
                  (celebrationPhase === 'supernova' || celebrationPhase === 'triumph');
                const isBirthing = birthAnim?.id === con.id;
                const birthPhase = isBirthing ? birthAnim.phase : null;

                const filmOrdByNode = new Map();
                let filmStepCounter = 0;
                const worldNodes = con.stars.map((s) => {
                  if (s.role === 'movie' || s.role === 'ancestral') {
                    filmStepCounter += 1;
                    filmOrdByNode.set(s.nodeIndex, filmStepCounter);
                  }
                  return {
                    ...s,
                    world: computeSkyNodePoint(con, s),
                  };
                });
                const nodeByIdx = new Map(worldNodes.map((n) => [n.nodeIndex, n]));

                const starsCollapsed = birthPhase === 'implode';
                const hideLines = birthPhase === 'implode' || birthPhase === 'explode';
                const artworkPaths = CONSTELLATION_ARTWORK[con.templateId] || [];

                return (
                  <g key={con.id}>
                    {/* Halo nebuloso */}
                    <circle
                      cx={con.posX}
                      cy={con.posY}
                      r={isCelebratingCon ? 305 : isSelected ? 245 : 205}
                      fill={isIlluminated || isCelebratingCon ? 'url(#obsGoldGlow)' : 'url(#obsNebulaGlow)'}
                      opacity={starsCollapsed ? 0.12 : isCelebratingCon ? 1 : isSelected ? 0.95 : 0.62}
                      style={{ transition: 'opacity 500ms ease, r 400ms ease' }}
                    />

                    {/* Silhueta Astronómica Translúcida */}
                    {!hideLines && artworkPaths.length > 0 && (
                      <g
                        transform={getArtworkTransform(con)}
                        opacity={isCelebrationClimax ? 0.78 : isIlluminated ? 0.36 : isSelected ? 0.22 : 0.13}
                        style={{ transition: 'opacity 600ms ease' }}
                      >
                        {artworkPaths.map((d, pIdx) => (
                          <path
                            key={pIdx}
                            d={d}
                            fill={
                              isIlluminated || isCelebratingCon
                                ? 'rgba(251,191,36,0.14)'
                                : `${skyPreset.silhouette}12`
                            }
                            stroke={isIlluminated || isCelebratingCon ? '#fde68a' : skyPreset.silhouette}
                            strokeWidth={isCelebrationClimax ? 0.95 : 0.55}
                            strokeDasharray="1.8 1.4"
                            strokeLinecap="round"
                            strokeLinejoin="round"
                          />
                        ))}
                      </g>
                    )}

                    {/* Fios Brilhantes conectando as estrelas */}
                    {!hideLines &&
                      (con.edges || []).map(([aIdx, bIdx], eIdx) => {
                        const na = nodeByIdx.get(aIdx);
                        const nb = nodeByIdx.get(bIdx);
                        if (!na || !nb) return null;
                        const aLit = (na.role === 'movie' || na.role === 'ancestral') && na.watched;
                        const bLit = (nb.role === 'movie' || nb.role === 'ancestral') && nb.watched;
                        const aStep = filmOrdByNode.get(na.nodeIndex) || 0;
                        const bStep = filmOrdByNode.get(nb.nodeIndex) || 0;
                        const aCelebLit =
                          isCelebratingCon &&
                          (celebrationPhase !== 'cascade' ||
                            (aStep > 0 && aStep <= celebrationCascadeStep));
                        const bCelebLit =
                          isCelebratingCon &&
                          (celebrationPhase !== 'cascade' ||
                            (bStep > 0 && bStep <= celebrationCascadeStep));
                        const bothLit = (aLit || aCelebLit) && (bLit || bCelebLit);
                        const oneLit = aLit || bLit || aCelebLit || bCelebLit;
                        const edgeGolden = isIlluminated || isCelebrationClimax || bothLit;
                        const glowColor = edgeGolden
                          ? '#fbbf24'
                          : oneLit
                            ? '#fde047'
                            : skyPreset.wire;
                        const coreColor = edgeGolden
                          ? '#fef9c3'
                          : oneLit
                            ? '#fef08a'
                            : skyPreset.wireCore;

                        return (
                          <g key={`${con.id}_e_${eIdx}`} filter="url(#wireGlow)">
                            <line
                              x1={na.world.x}
                              y1={na.world.y}
                              x2={nb.world.x}
                              y2={nb.world.y}
                              stroke={glowColor}
                              strokeWidth={isCelebratingCon ? 9.5 : isIlluminated ? 7.5 : 5.5}
                              opacity={isCelebratingCon ? 0.65 : isIlluminated ? 0.48 : 0.34}
                              strokeLinecap="round"
                            />
                            <line
                              x1={na.world.x}
                              y1={na.world.y}
                              x2={nb.world.x}
                              y2={nb.world.y}
                              stroke={glowColor}
                              strokeWidth={edgeGolden ? 2.6 : 1.9}
                              strokeOpacity={0.95}
                              strokeLinecap="round"
                              className={birthPhase === 'connect' ? 'obs-line-draw' : ''}
                            />
                            <line
                              x1={na.world.x}
                              y1={na.world.y}
                              x2={nb.world.x}
                              y2={nb.world.y}
                              stroke={coreColor}
                              strokeWidth={1.1}
                              strokeOpacity={0.95}
                              strokeLinecap="round"
                            />
                            {isCelebratingCon && oneLit && (
                              <line
                                x1={na.world.x}
                                y1={na.world.y}
                                x2={nb.world.x}
                                y2={nb.world.y}
                                stroke="#ffffff"
                                strokeWidth={2.5}
                                strokeLinecap="round"
                                className="obs-complete-edge-surge"
                              />
                            )}
                            {!birthPhase && !isCelebratingCon && (
                              <line
                                x1={na.world.x}
                                y1={na.world.y}
                                x2={nb.world.x}
                                y2={nb.world.y}
                                stroke="#ffffff"
                                strokeWidth={1.65}
                                strokeOpacity={0.85}
                                strokeLinecap="round"
                                className="obs-wire-shimmer"
                              />
                            )}
                          </g>
                        );
                      })}

                    {/* Estrelas da Constelação (Pendentes + Ancestrais Douradas + Guia) */}
                    {worldNodes.map((node, idx) => {
                      const isFilmStar = node.role === 'movie' || node.role === 'ancestral';
                      const isAncestral = node.role === 'ancestral';
                      const isLit = isAncestral || (node.role === 'movie' && node.watched);
                      const stepOrd = isFilmStar ? (filmOrdByNode.get(node.nodeIndex) || 0) : 0;
                      const isCelebrationStarLit =
                        isCelebratingCon &&
                        isFilmStar &&
                        (celebrationPhase !== 'cascade' ||
                          (stepOrd > 0 && stepOrd <= celebrationCascadeStep));
                      const isCascadeFlash =
                        isCelebratingCon &&
                        celebrationPhase === 'cascade' &&
                        stepOrd === celebrationCascadeStep;
                      const isDisplayLit = isLit || isCelebrationStarLit;
                      const isReadyBeacon = node.role === 'movie' && !isLit && Boolean(node.readyToClaim);
                      const isTargetNode =
                        con.templateId === 'sagittarius' &&
                        Number(con.powerState?.targetNodeIndex) === node.nodeIndex &&
                        !isLit;
                      const isStarSelected = isSelected && selectedNodeIndex === node.nodeIndex;
                      const isStarHovered =
                        hoverStar?.constellationId === con.id &&
                        hoverStar?.nodeIndex === node.nodeIndex;

                      const renderX = starsCollapsed ? con.posX : node.world.x;
                      const renderY = starsCollapsed ? con.posY : node.world.y;

                      return (
                        <g
                          key={`${con.id}_n_${node.nodeIndex}`}
                          data-sky-interactive="true"
                          onMouseEnter={(e) => {
                            if (isFilmStar && !birthPhase) {
                              updateLocalCursorFromEvent(e.clientX, e.clientY);
                              setHoverStar({ constellationId: con.id, nodeIndex: node.nodeIndex });
                            }
                          }}
                          onMouseMove={(e) => {
                            if (isFilmStar && !birthPhase) {
                              updateLocalCursorFromEvent(e.clientX, e.clientY);
                            }
                          }}
                          onMouseLeave={() => {
                            if (isFilmStar) {
                              setHoverStar((prev) =>
                                prev?.nodeIndex === node.nodeIndex && prev?.constellationId === con.id
                                  ? null
                                  : prev
                              );
                            }
                          }}
                          onClick={(e) => {
                            e.stopPropagation();
                            setSelectedConstellationId(con.id);
                            setMissingFilterConId(String(con.id));
                            setSelectedNodeIndex(node.nodeIndex);
                            if (isFilmStar) {
                              const pos = updateLocalCursorFromEvent(e.clientX, e.clientY);
                              setPinnedLocalPos(pos);
                              setPinnedStar({ constellationId: con.id, nodeIndex: node.nodeIndex });
                            }
                          }}
                          style={{
                            transform: starsCollapsed
                              ? `translate(${con.posX}px, ${con.posY}px) scale(0.08)`
                              : `translate(${renderX}px, ${renderY}px) scale(1)`,
                            opacity: starsCollapsed ? 0 : 1,
                            transition:
                              'transform 720ms cubic-bezier(0.16, 1, 0.3, 1), opacity 380ms ease',
                            cursor: isFilmStar ? 'pointer' : 'default',
                          }}
                        >
                          {isFilmStar ? (
                            <>
                              <circle cx={0} cy={0} r={24} fill="transparent" />

                              {isReadyBeacon && (
                                <circle
                                  cx={0}
                                  cy={0}
                                  r={28}
                                  fill="rgba(16,185,129,0.16)"
                                  stroke="#34d399"
                                  strokeWidth={2.2}
                                  className="obs-ready-beacon"
                                />
                              )}

                              {isTargetNode && (
                                <circle
                                  cx={0}
                                  cy={0}
                                  r={27}
                                  fill="none"
                                  stroke="#fbbf24"
                                  strokeWidth={1.8}
                                  strokeDasharray="3 3"
                                  opacity={0.95}
                                />
                              )}

                              {(isCascadeFlash || isCelebrationClimax) && (
                                <circle
                                  cx={0}
                                  cy={0}
                                  r={26}
                                  fill="rgba(253,224,71,0.22)"
                                  stroke="#fde047"
                                  strokeWidth={2.4}
                                  className="obs-node-flash"
                                />
                              )}

                              {(isStarSelected || isStarHovered) && (
                                <circle
                                  cx={0}
                                  cy={0}
                                  r={25}
                                  fill="none"
                                  stroke={isDisplayLit ? '#fde047' : skyPreset.starRay}
                                  strokeWidth={1.6}
                                  strokeDasharray="4 4"
                                  opacity={0.92}
                                />
                              )}

                              <g
                                className="obs-star-pulse"
                                style={{
                                  animationDelay: `${(idx * 0.37).toFixed(2)}s`,
                                  animationDuration: `${(2.1 + (idx % 3) * 0.45).toFixed(2)}s`,
                                }}
                              >
                                <circle
                                  cx={0}
                                  cy={0}
                                  r={isDisplayLit ? 28 : 22}
                                  fill={isDisplayLit ? 'url(#starHaloGold)' : 'url(#starHaloCyan)'}
                                />

                                <g
                                  className="obs-star-spin"
                                  style={{
                                    animationDuration: isDisplayLit ? '7s' : '11s',
                                    animationDelay: `${(-idx * 1.4).toFixed(1)}s`,
                                  }}
                                >
                                  <path
                                    d={
                                      isDisplayLit
                                        ? 'M-14 -14 L14 14 M14 -14 L-14 14'
                                        : 'M-11 -11 L11 11 M11 -11 L-11 11'
                                    }
                                    stroke={isDisplayLit ? '#fef08a' : skyPreset.starRay}
                                    strokeWidth={isDisplayLit ? 1.6 : 1.2}
                                    opacity={isDisplayLit ? 0.85 : 0.65}
                                    strokeLinecap="round"
                                  />
                                  <path
                                    d={
                                      isDisplayLit
                                        ? 'M0 -17 L2 -2 L17 0 L2 2 L0 17 L-2 2 L-17 0 L-2 -2 Z'
                                        : 'M0 -13 L1.6 -1.6 L13 0 L1.6 1.6 L0 13 L-1.6 1.6 L-13 0 L-1.6 -1.6 Z'
                                    }
                                    fill={isDisplayLit ? '#fde047' : skyPreset.starFill}
                                    opacity={0.78}
                                  />
                                </g>

                                <path
                                  d={
                                    isDisplayLit
                                      ? 'M0 -21 L2.7 -2.7 L21 0 L2.7 2.7 L0 21 L-2.7 2.7 L-21 0 L-2.7 -2.7 Z'
                                      : 'M0 -17 L2.1 -2.1 L17 0 L2.1 2.1 L0 17 L-2.1 2.1 L-17 0 L-2.1 -2.1 Z'
                                  }
                                  fill={isDisplayLit ? '#fef9c3' : '#f8fafc'}
                                  stroke={isDisplayLit ? '#f59e0b' : skyPreset.wire}
                                  strokeWidth={0.85}
                                  filter="url(#starGlow)"
                                />

                                <circle cx={0} cy={0} r={isDisplayLit ? 4.4 : 3.4} fill="#ffffff" />
                              </g>
                            </>
                          ) : (
                            <g className="obs-star-pulse" style={{ animationDuration: '3.2s' }}>
                              <circle cx={0} cy={0} r={9} fill={`${skyPreset.wire}28`} />
                              <path
                                d="M0 -6.5 L0 6.5 M-6.5 0 L6.5 0"
                                stroke={isIlluminated ? '#fde68a' : skyPreset.starFill}
                                strokeWidth={0.9}
                                opacity={0.78}
                              />
                              <circle
                                cx={0}
                                cy={0}
                                r={2.8}
                                fill={isIlluminated ? '#fef08a' : '#ffffff'}
                              />
                            </g>
                          )}
                        </g>
                      );
                    })}

                    {/* Placa Discreta da Constelação */}
                    {!starsCollapsed && birthPhase !== 'explode' && (
                      <g
                        data-sky-interactive="true"
                        onClick={(e) => {
                          e.stopPropagation();
                          focusConstellation(con, 1.62);
                          const firstMov = con.stars.find((s) => s.role === 'movie');
                          setSelectedNodeIndex(firstMov ? firstMov.nodeIndex : null);
                        }}
                        style={{ cursor: 'pointer' }}
                      >
                        <rect
                          x={con.posX - 115}
                          y={con.posY + 180}
                          width={230}
                          height={38}
                          rx={12}
                          fill={isSelected ? `${skyPreset.wire}28` : 'rgba(2,6,23,0.74)'}
                          stroke={
                            isIlluminated
                              ? '#fbbf24'
                              : isSelected
                                ? skyPreset.wire
                                : `${skyPreset.wire}48`
                          }
                          strokeWidth={1.15}
                        />
                        <text
                          x={con.posX}
                          y={con.posY + 196}
                          textAnchor="middle"
                          fill="#ffffff"
                          fontSize={12}
                          fontWeight="900"
                        >
                          {con.symbol} {con.name} ({con.litStarsCount}/{con.movieStarsCount})
                        </text>
                        <text
                          x={con.posX}
                          y={con.posY + 210}
                          textAnchor="middle"
                          fill={isIlluminated ? '#fde047' : '#94a3b8'}
                          fontSize={9.5}
                          fontWeight="700"
                        >
                          {con.universeTitle.length > 34
                            ? `${con.universeTitle.slice(0, 33)}…`
                            : con.universeTitle}
                        </text>
                      </g>
                    )}

                    {/* Efeitos de Singularidade & Explosão Astral */}
                    {isBirthing && birthPhase === 'implode' && (
                      <g transform={`translate(${con.posX}, ${con.posY})`}>
                        <g className="obs-core-pulse">
                          <circle cx={0} cy={0} r={30} fill="none" stroke={con.accentColor || '#38bdf8'} strokeWidth={2.5} strokeDasharray="8 6" />
                          <circle cx={0} cy={0} r={12} fill="#ffffff" />
                          <circle cx={0} cy={0} r={22} fill="rgba(56,189,248,0.38)" />
                        </g>
                      </g>
                    )}

                    {isCelebratingCon && (
                      <g transform={`translate(${con.posX}, ${con.posY})`} className="pointer-events-none">
                        {/* Anel harmônico durante a cascata das estrelas */}
                        {celebrationPhase === 'cascade' && (
                          <g className="obs-rune-spin">
                            <circle
                              cx={0}
                              cy={0}
                              r={155}
                              fill="none"
                              stroke="#fde047"
                              strokeWidth={2}
                              strokeDasharray="10 10"
                              opacity={0.75}
                            />
                            <circle
                              cx={0}
                              cy={0}
                              r={122}
                              fill="none"
                              stroke="#38bdf8"
                              strokeWidth={1.2}
                              strokeDasharray="4 8"
                              opacity={0.55}
                            />
                          </g>
                        )}

                        {/* Clímax Supernova Astral 100%: Astrolábio Rúnico, 24 Raios, Ondas Triplas e Poeira Estelar */}
                        {(celebrationPhase === 'supernova' || celebrationPhase === 'triumph') && (
                          <>
                            <circle cx={0} cy={0} r={18} fill="none" stroke="#fde047" className="obs-complete-wave" />
                            <circle
                              cx={0}
                              cy={0}
                              r={14}
                              fill="none"
                              stroke="#38bdf8"
                              className="obs-complete-wave"
                              style={{ animationDelay: '150ms' }}
                            />
                            <circle
                              cx={0}
                              cy={0}
                              r={12}
                              fill="none"
                              stroke="#c084fc"
                              className="obs-complete-wave"
                              style={{ animationDelay: '320ms' }}
                            />

                            <g className="obs-ray-burst">
                              {CELEBRATION_RAYS.map((ray) => (
                                <line
                                  key={ray.id}
                                  x1={ray.x1}
                                  y1={ray.y1}
                                  x2={ray.x2}
                                  y2={ray.y2}
                                  stroke={ray.major ? '#fde047' : '#bae6fd'}
                                  strokeWidth={ray.major ? 2.4 : 1.1}
                                  strokeLinecap="round"
                                  opacity={ray.major ? 0.9 : 0.6}
                                />
                              ))}
                              <circle cx={0} cy={0} r={24} fill="#ffffff" opacity={0.85} />
                            </g>

                            <g className="obs-rune-spin">
                              <circle
                                cx={0}
                                cy={0}
                                r={185}
                                fill="none"
                                stroke="#fde047"
                                strokeWidth={2.2}
                                strokeDasharray="16 8 4 8"
                              />
                              <polygon
                                points="0,-168 118,-118 168,0 118,118 0,168 -118,118 -168,0 -118,-118"
                                fill="none"
                                stroke="#fbbf24"
                                strokeWidth={1.3}
                                opacity={0.78}
                              />
                            </g>

                            <g className="obs-rune-spin-rev">
                              <circle
                                cx={0}
                                cy={0}
                                r={142}
                                fill="none"
                                stroke="#7dd3fc"
                                strokeWidth={1.6}
                                strokeDasharray="6 10"
                              />
                              <circle cx={0} cy={-142} r={5} fill="#fde047" />
                              <circle cx={142} cy={0} r={5} fill="#38bdf8" />
                              <circle cx={0} cy={142} r={5} fill="#fde047" />
                              <circle cx={-142} cy={0} r={5} fill="#38bdf8" />
                            </g>

                            {CELEBRATION_STARDUST.map((sp) => (
                              <circle
                                key={sp.id}
                                cx={0}
                                cy={0}
                                r={sp.size}
                                fill={sp.color}
                                className="obs-spark"
                                style={{
                                  '--tx': `${sp.dx}px`,
                                  '--ty': `${sp.dy}px`,
                                  animationDelay: `${sp.delayMs}ms`,
                                }}
                              />
                            ))}
                          </>
                        )}
                      </g>
                    )}

                    {isBirthing && birthPhase === 'explode' && (
                      <g transform={`translate(${con.posX}, ${con.posY})`}>
                        <circle cx={0} cy={0} r={10} fill="none" stroke="#fde68a" className="obs-shockwave" />
                        <circle cx={0} cy={0} r={8} fill="none" stroke="#38bdf8" className="obs-shockwave" style={{ animationDelay: '95ms' }} />
                        {EXPLOSION_SPARKS.map((sp) => (
                          <circle
                            key={sp.id}
                            cx={0}
                            cy={0}
                            r={sp.size}
                            fill={sp.color}
                            className="obs-spark"
                            style={{
                              '--tx': `${sp.dx}px`,
                              '--ty': `${sp.dy}px`,
                            }}
                          />
                        ))}
                      </g>
                    )}
                  </g>
                );
              })}
            </svg>

          {/* POPOVER DO PÔSTER 2:3 NO MOUSE / CLIQUE */}
          {activePopoverData && (
            <div
              data-sky-interactive="true"
              style={{
                left: `${activePopoverData.left}px`,
                top: `${activePopoverData.top}px`,
              }}
              className={`absolute z-30 w-[148px] rounded-xl border bg-zinc-950/95 backdrop-blur-xl shadow-[0_12px_36px_rgba(0,0,0,0.85)] overflow-hidden transition-opacity duration-150 ${
                activePopoverData.isPinned ? 'pointer-events-auto' : 'pointer-events-none'
              } ${
                activePopoverData.star.watched
                  ? 'border-amber-400/75 shadow-[0_0_24px_rgba(251,191,36,0.35)]'
                  : 'border-cyan-400/65 shadow-[0_0_24px_rgba(34,211,238,0.28)]'
              }`}
            >
              <div className="relative aspect-[2/3] w-full bg-zinc-900 overflow-hidden">
                {activePopoverData.star.posterUrl ? (
                  <img
                    src={activePopoverData.star.posterUrl}
                    alt={activePopoverData.star.title || 'Filme'}
                    className="w-full h-full object-cover"
                  />
                ) : (
                  <div className="w-full h-full flex items-center justify-center text-3xl">
                    {activePopoverData.star.sagaIcon || '🎬'}
                  </div>
                )}
                <div className="absolute inset-0 bg-gradient-to-t from-zinc-950 via-transparent to-transparent" />
                <span
                  className={`absolute top-1.5 left-1.5 px-1.5 py-0.5 rounded-full text-[8.5px] font-black uppercase ${
                    activePopoverData.star.watched
                      ? 'bg-amber-400 text-zinc-950'
                      : 'bg-zinc-950/85 text-cyan-200 border border-cyan-400/45'
                  }`}
                >
                  {activePopoverData.star.role === 'ancestral'
                    ? '✦ Ancestral'
                    : activePopoverData.star.watched
                      ? '✦ Acesa'
                      : `#${activePopoverData.star.order}`}
                </span>
                {activePopoverData.isPinned && (
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      setPinnedStar(null);
                    }}
                    className="absolute top-1.5 right-1.5 w-5 h-5 rounded-full bg-zinc-950/85 hover:bg-zinc-800 border border-zinc-700 text-zinc-200 flex items-center justify-center cursor-pointer"
                  >
                    <X className="w-3 h-3" />
                  </button>
                )}
              </div>

              <div className="p-2 flex flex-col gap-0.5">
                <div className="text-[9px] font-black text-cyan-300 truncate">
                  {activePopoverData.star.sagaIcon} {activePopoverData.star.sagaTitle}
                </div>
                <div className="text-[11px] font-black text-white leading-tight line-clamp-2">
                  {activePopoverData.star.title}{' '}
                  <span className="text-zinc-400 font-mono text-[10px]">({activePopoverData.star.year})</span>
                </div>
                {activePopoverData.star.role === 'movie' && !activePopoverData.star.watched && (
                  <div className="text-[9.5px] font-mono font-bold text-amber-300 mt-0.5">
                    ⚡ +{activePopoverData.star.rewardPreviewXp ?? 10} XP · 🪙 +{activePopoverData.star.rewardPreviewGold ?? 5}
                  </div>
                )}
                {activePopoverData.isPinned &&
                  activePopoverData.star.role === 'movie' &&
                  !activePopoverData.star.watched && (
                    <div className="flex flex-col gap-1 pt-1">
                      {activePopoverData.star.readyToClaim ? (
                        <button
                          type="button"
                          disabled={Boolean(busyAction)}
                          onClick={(e) => {
                            e.stopPropagation();
                            handleHarvestStar(
                              activePopoverData.constellation.id,
                              activePopoverData.star.nodeIndex
                            );
                          }}
                          className="w-full py-1.5 rounded-md bg-gradient-to-r from-emerald-400 to-cyan-300 hover:brightness-110 text-slate-950 text-[10px] font-black cursor-pointer animate-pulse"
                        >
                          ✨ Colher Estrela
                        </button>
                      ) : (
                        <div className="flex flex-col gap-1">
                          <div className="flex items-center gap-1">
                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                onOpenAddMovieForObservatory?.(activePopoverData.star);
                              }}
                              className="flex-1 py-1 rounded-md bg-cyan-400 hover:brightness-110 text-slate-950 text-[9.5px] font-black cursor-pointer"
                            >
                              + Catalogar
                            </button>
                            {showLab && (
                              <button
                                type="button"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  handleTestLightStar(
                                    activePopoverData.constellation.id,
                                    activePopoverData.star.nodeIndex
                                  );
                                }}
                                className="py-1 px-1.5 rounded-md bg-amber-500/20 hover:bg-amber-500/30 border border-amber-400/50 text-amber-200 text-[9.5px] font-bold cursor-pointer"
                              >
                                🌟
                              </button>
                            )}
                          </div>
                          {renderStarSwapNodeButton(
                            activePopoverData.constellation,
                            activePopoverData.star.nodeIndex,
                            { readyToClaim: false, compact: true }
                          )}
                        </div>
                      )}
                    </div>
                  )}
              </div>
            </div>
          )}

          {constellations.length === 0 && !birthAnim && (
            <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center p-6 text-center z-10">
              <div className="max-w-md rounded-3xl bg-zinc-950/75 border border-cyan-500/35 px-6 py-5 backdrop-blur-md shadow-2xl">
                <div className="text-4xl mb-2">{progression.theme?.badgeEmoji || '🌌'}</div>
                <div className="text-base font-black text-white">
                  Galáxia {activeGalaxyNumber} pronta para nascer
                </div>
                <p className="text-xs text-zinc-300 mt-1.5 leading-relaxed">
                  A primeira constelação de cada Galáxia já nasce desbloqueada! Use{' '}
                  <strong className="text-cyan-300">✨ Gerar Constelação (#1/10)</strong> na central acima para acender o céu em Ordem Canônica.
                </p>
              </div>
            </div>
          )}
        </div>

        {/* Trilha Criativa das 10 Constelações da Galáxia (Ativas, Pronta & Bloqueadas com Barra) */}
        {(Array.isArray(progression.ladder) && progression.ladder.length > 0) || constellations.length > 0 ? (
          <div className="border-t border-zinc-800/80 bg-zinc-950/90 px-4 py-3.5 flex flex-col gap-2.5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex flex-wrap items-center gap-2">
                <span className="text-[10.5px] font-black uppercase tracking-wider text-cyan-200">
                  ✨ Constelações da Galáxia {activeGalaxyNumber} ({constellations.length}/10 no céu)
                </span>
                <span className="text-[10px] font-bold text-zinc-400">
                  • Clique nas ativas para focar • Bloqueadas mostram quanto falta para liberar
                </span>
              </div>
              <span className="text-[10.5px] font-mono font-black text-amber-300">
                ★ {progression.litPendingMovies}/{progression.totalPendingMovies} acesas na Galáxia
              </span>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-5 gap-2">
              {(Array.isArray(progression.ladder) && progression.ladder.length > 0
                ? progression.ladder
                : constellations.map((c, idx) => ({
                    slotNumber: idx + 1,
                    isCreated: true,
                    isIlluminated: c.status === 'illuminated',
                    constellationId: c.id,
                    constellationName: c.name,
                    constellationSymbol: c.symbol,
                    universeTitle: c.universeTitle,
                    litStarsCount: c.litStarsCount,
                    movieStarsCount: c.movieStarsCount,
                    readyStarsCount: c.readyStarsCount,
                    constellationProgressPct: c.progressPct,
                  }))
              ).map((step) => (
                <GalaxyConstellationSlotCard
                  key={`track_slot_${step.slotNumber}`}
                  step={step}
                  constellations={constellations}
                  constellationsCount={progression.constellationsCount}
                  litPendingMovies={progression.effectiveUnlockStars ?? progression.litPendingMovies}
                  selectedConstellationId={selectedConstellation?.id}
                  onFocusConstellation={(matched) => {
                    focusConstellation(matched, 1.62);
                    const firstMov = matched.stars.find((s) => s.role === 'movie');
                    setSelectedNodeIndex(firstMov ? firstMov.nodeIndex : null);
                  }}
                  onScrollToDrawHub={() => {
                    document
                      .getElementById('observatory-draw-hub')
                      ?.scrollIntoView({ behavior: 'smooth', block: 'center' });
                  }}
                />
              ))}
            </div>
          </div>
        ) : null}
      </section>

      {/* ====================================================================
          PAINEL INFERIOR: RADAR FÁCIL DE FILMES | CONSTELAÇÃO | HISTÓRICO
         ==================================================================== */}
      {(constellations.length > 0 || recentRewardEvents.length > 0) && (
        <section className="rounded-3xl border border-cyan-500/30 bg-zinc-950/90 p-5 sm:p-6 flex flex-col gap-5">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-zinc-800/80 pb-3.5">
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => setLowerTab('missing')}
                className={`px-4 py-2 rounded-xl text-xs font-black flex items-center gap-2 cursor-pointer transition ${
                  lowerTab === 'missing'
                    ? 'bg-cyan-400 text-slate-950 shadow-lg shadow-cyan-500/20'
                    : 'bg-zinc-900 border border-zinc-800 text-zinc-300 hover:border-cyan-400/40'
                }`}
              >
                <span>📡 Filmes Pendentes na Galáxia</span>
                <span
                  className={`px-1.5 py-0.5 rounded-full text-[10px] font-mono ${
                    lowerTab === 'missing'
                      ? 'bg-slate-950/20 text-slate-950'
                      : 'bg-cyan-500/20 text-cyan-200'
                  }`}
                >
                  {missingMoviesInGalaxy.length}
                </span>
              </button>

              {selectedConstellation && (
                <button
                  type="button"
                  onClick={() => setLowerTab('constellation')}
                  className={`px-4 py-2 rounded-xl text-xs font-black flex items-center gap-2 cursor-pointer transition ${
                    lowerTab === 'constellation'
                      ? 'bg-indigo-400 text-slate-950 shadow-lg shadow-indigo-500/20'
                      : 'bg-zinc-900 border border-zinc-800 text-zinc-300 hover:border-indigo-400/40'
                  }`}
                >
                  <span>
                    {selectedConstellation.symbol} Constelação Focada ({selectedConstellation.name})
                  </span>
                </button>
              )}

              <button
                type="button"
                onClick={() => setLowerTab('history')}
                className={`px-4 py-2 rounded-xl text-xs font-black flex items-center gap-2 cursor-pointer transition ${
                  lowerTab === 'history'
                    ? 'bg-amber-400 text-slate-950 shadow-lg shadow-amber-500/20'
                    : 'bg-zinc-900 border border-zinc-800 text-zinc-300 hover:border-amber-400/40'
                }`}
              >
                <History className="w-3.5 h-3.5" />
                <span>Histórico Sideral</span>
                <span
                  className={`px-1.5 py-0.5 rounded-full text-[10px] font-mono ${
                    lowerTab === 'history'
                      ? 'bg-slate-950/20 text-slate-950'
                      : 'bg-amber-500/20 text-amber-200'
                  }`}
                >
                  {recentRewardEvents.length}
                </span>
              </button>
            </div>

            <div className="text-[11px] font-bold text-zinc-400">
              Assistidos na Galáxia:{' '}
              <span className="text-amber-300 font-mono font-black">
                {progression.litPendingMovies}/{progression.totalPendingMovies} ({progression.galaxyMoviesPct}%)
              </span>
            </div>
          </div>

          {lowerTab === 'missing' ? (
            <div className="flex flex-col gap-4">
              {/* Filtros rápidos por Constelação dentro da Galáxia */}
              {missingMoviesInGalaxy.length > 0 && (
                <div className="flex flex-wrap items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => setMissingFilterConId('all')}
                    className={`px-3 py-1.5 rounded-xl text-[11px] font-black cursor-pointer transition ${
                      missingFilterConId === 'all'
                        ? 'bg-cyan-500/25 border border-cyan-400 text-cyan-100'
                        : 'bg-zinc-900 border border-zinc-800 text-zinc-400 hover:text-zinc-200'
                    }`}
                  >
                    Todos da Galáxia ({missingMoviesInGalaxy.length})
                  </button>
                  {constellations
                    .filter(
                      (c) =>
                        c.movieStarsCount - c.litStarsCount > 0 ||
                        String(missingFilterConId) === String(c.id)
                    )
                    .map((c) => {
                      const rem = c.movieStarsCount - c.litStarsCount;
                      const active = String(missingFilterConId) === String(c.id);
                      return (
                        <button
                          key={c.id}
                          type="button"
                          onClick={() => {
                            setSelectedConstellationId(c.id);
                            setMissingFilterConId(String(c.id));
                          }}
                          className={`px-3 py-1.5 rounded-xl text-[11px] font-bold flex items-center gap-1.5 cursor-pointer transition ${
                            active
                              ? 'bg-cyan-500/25 border border-cyan-400 text-cyan-100'
                              : 'bg-zinc-900 border border-zinc-800 text-zinc-300 hover:border-zinc-600'
                          }`}
                        >
                          <span>{c.symbol}</span>
                          <span>{c.name}</span>
                          <span className="text-[10px] font-mono text-cyan-300">({rem})</span>
                        </button>
                      );
                    })}
                </div>
              )}

              {filteredMissingConstellation && (
                <div className="flex flex-col gap-2">
                  <ConstellationPowerBanner
                    constellation={filteredMissingConstellation}
                    onInspectConstellation={() => setLowerTab('constellation')}
                  />
                  {filteredMissingConstellation.status !== 'illuminated' && (
                    <div className="flex flex-wrap items-center justify-end gap-2">
                      {renderWholeRerollButton(filteredMissingConstellation, true)}
                    </div>
                  )}
                </div>
              )}

              {filteredMissingMovies.length === 0 ? (
                <div className="rounded-2xl border border-amber-400/45 bg-amber-500/10 p-6 text-center flex flex-col items-center gap-2">
                  <div className="text-3xl">✨</div>
                  <div className="text-sm font-black text-amber-200">
                    {missingFilterConId !== 'all' && missingMoviesInGalaxy.length > 0
                      ? 'Esta constelação já está 100% iluminada!'
                      : 'Nenhum filme pendente restante nesta visualização!'}
                  </div>
                  <p className="text-xs text-zinc-300">
                    {missingFilterConId !== 'all' && missingMoviesInGalaxy.length > 0
                      ? `Ainda há ${missingMoviesInGalaxy.length} filme(s) pendente(s) em outras constelações desta Galáxia.`
                      : `Todas as constelações geradas na Galáxia ${activeGalaxyNumber} estão 100% iluminadas.`}
                  </p>
                  {missingFilterConId !== 'all' && missingMoviesInGalaxy.length > 0 && (
                    <button
                      type="button"
                      onClick={() => setMissingFilterConId('all')}
                      className="mt-1 px-4 py-1.5 rounded-xl bg-cyan-400 hover:brightness-110 text-slate-950 text-xs font-black cursor-pointer"
                    >
                      Ver Todos da Galáxia ({missingMoviesInGalaxy.length})
                    </button>
                  )}
                </div>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
                  {filteredMissingMovies.map((item) => {
                    const parentCon = constellations.find((c) => c.id === item.constellationId);
                    const canRerollCygnus =
                      item.templateId === 'cygnus' &&
                      !item.readyToClaim &&
                      !parentCon?.powerState?.rerollUsed;
                    const canGhostPegasus =
                      item.templateId === 'pegasus' &&
                      !item.readyToClaim &&
                      !parentCon?.powerState?.ghostUsed;
                    const canTargetSagittarius = item.templateId === 'sagittarius' && !item.readyToClaim;
                    return (
                      <div
                        key={`${item.constellationId}_${item.nodeIndex}`}
                        className={`rounded-2xl border p-3 flex gap-3 transition ${
                          item.readyToClaim
                            ? 'border-emerald-400/75 bg-gradient-to-br from-emerald-950/40 via-zinc-900/80 to-zinc-950 shadow-[0_0_24px_rgba(16,185,129,0.2)]'
                            : 'border-zinc-800 hover:border-cyan-500/45 bg-zinc-900/65'
                        }`}
                      >
                        {item.posterUrl ? (
                          <img
                            src={item.posterUrl}
                            alt={item.title || 'Filme'}
                            className="w-14 aspect-[2/3] rounded-xl object-cover border border-zinc-700 shrink-0"
                            loading="lazy"
                          />
                        ) : (
                          <div className="w-14 aspect-[2/3] rounded-xl bg-zinc-900 border border-zinc-700 flex items-center justify-center text-xl shrink-0">
                            {item.sagaIcon || <Film className="w-5 h-5 text-zinc-500" />}
                          </div>
                        )}

                        <div className="min-w-0 flex-1 flex flex-col justify-between gap-2">
                          <div>
                            <div className="flex items-center justify-between gap-1">
                              <button
                                type="button"
                                onClick={() => {
                                  const con = constellations.find((c) => c.id === item.constellationId);
                                  if (con) {
                                    focusConstellation(con, 1.72);
                                    setSelectedNodeIndex(item.nodeIndex);
                                  }
                                }}
                                className="text-[10px] font-black text-cyan-300 hover:underline truncate cursor-pointer"
                              >
                                {item.constellationSymbol} {item.constellationName}
                              </button>
                              <span className="text-[10px] font-mono text-zinc-400 shrink-0">
                                #{item.order}/{item.totalInSaga}
                              </span>
                            </div>
                            <div className="text-[10px] font-bold text-indigo-300 truncate mt-0.5">
                              {item.sagaIcon} {item.sagaTitle}
                            </div>
                            <h4 className="text-xs sm:text-sm font-black text-white leading-tight mt-0.5 line-clamp-2">
                              {item.title} <span className="text-zinc-400 font-mono text-[10px]">({item.year})</span>
                            </h4>
                            <div className="flex flex-wrap items-center gap-1 mt-1 text-[10px] font-mono font-bold">
                              <span className="px-1.5 py-0.5 rounded-md bg-indigo-500/15 border border-indigo-400/35 text-indigo-200">
                                ⚡ +{item.rewardPreviewXp ?? 10} XP
                              </span>
                              <span className="px-1.5 py-0.5 rounded-md bg-amber-500/15 border border-amber-400/35 text-amber-200">
                                🪙 +{item.rewardPreviewGold ?? 5}
                              </span>
                              {item.isAstralTarget && (
                                <span className="px-1.5 py-0.5 rounded-md bg-amber-400/20 text-amber-200">
                                  🎯 Alvo
                                </span>
                              )}
                            </div>
                          </div>

                          <div className="flex flex-wrap items-center gap-1.5">
                            {item.readyToClaim ? (
                              <button
                                type="button"
                                disabled={Boolean(busyAction)}
                                onClick={() => handleHarvestStar(item.constellationId, item.nodeIndex)}
                                className="flex-1 py-1.5 px-2.5 rounded-lg bg-gradient-to-r from-emerald-400 to-cyan-300 hover:brightness-110 text-slate-950 text-[10.5px] font-black flex items-center justify-center gap-1 cursor-pointer animate-pulse"
                              >
                                ✨ Colher Agora
                              </button>
                            ) : (
                              <>
                                <button
                                  type="button"
                                  onClick={() => onOpenAddMovieForObservatory?.(item)}
                                  className="flex-1 py-1.5 px-2.5 rounded-lg bg-cyan-400 hover:brightness-110 text-slate-950 text-[10.5px] font-black flex items-center justify-center gap-1 cursor-pointer"
                                >
                                  <Plus className="w-3 h-3" /> Catalogar
                                </button>
                                {showLab && (
                                  <button
                                    type="button"
                                    disabled={Boolean(busyAction)}
                                    onClick={() => handleTestLightStar(item.constellationId, item.nodeIndex)}
                                    title="Acender esta estrela no modo de teste"
                                    className="py-1.5 px-2.5 rounded-lg bg-amber-500/15 hover:bg-amber-500/25 border border-amber-400/40 text-amber-200 text-[10px] font-bold cursor-pointer"
                                  >
                                    🌟
                                  </button>
                                )}
                              </>
                            )}
                            {renderStarSwapNodeButton(parentCon, item.nodeIndex, {
                              readyToClaim: Boolean(item.readyToClaim),
                            })}
                            {canRerollCygnus && (
                              <button
                                type="button"
                                disabled={Boolean(busyAction)}
                                onClick={() =>
                                  handleUseConstellationPower(item.constellationId, 'reroll_star', item.nodeIndex)
                                }
                                title="Asa de Troca (Cisne): re-sortear esta estrela"
                                className="py-1.5 px-2 rounded-lg bg-sky-500/20 hover:bg-sky-500/30 border border-sky-400/45 text-sky-200 text-[10px] font-bold cursor-pointer"
                              >
                                🦢 Trocar
                              </button>
                            )}
                            {canTargetSagittarius && (
                              <button
                                type="button"
                                disabled={Boolean(busyAction)}
                                onClick={() =>
                                  handleUseConstellationPower(item.constellationId, 'set_target', item.nodeIndex)
                                }
                                title="Flecha Certeira (Sagitário): 3× XP e 2× Ouro nesta estrela"
                                className={`py-1.5 px-2 rounded-lg border text-[10px] font-bold cursor-pointer ${
                                  item.isAstralTarget
                                    ? 'bg-amber-400/25 border-amber-300 text-amber-100'
                                    : 'bg-zinc-900 hover:bg-zinc-800 border-amber-400/40 text-amber-200'
                                }`}
                              >
                                🎯 Alvo
                              </button>
                            )}
                            {canGhostPegasus && (
                              <button
                                type="button"
                                disabled={Boolean(busyAction)}
                                onClick={() =>
                                  handleUseConstellationPower(item.constellationId, 'ghost_star', item.nodeIndex)
                                }
                                title="Voo Fantasma (Pégaso): iluminar manualmente (0 XP / 0 🪙, filme segue não-assistido)"
                                className="py-1.5 px-2 rounded-lg bg-violet-500/20 hover:bg-violet-500/30 border border-violet-400/45 text-violet-200 text-[10px] font-bold cursor-pointer"
                              >
                                🪽 Fantasma
                              </button>
                            )}
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          ) : lowerTab === 'constellation' && selectedConstellation ? (
              <div className="flex flex-col gap-4">
                <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 border-b border-zinc-800/80 pb-4">
                  <div className="flex items-start gap-3.5">
                    <div
                      className={`w-12 h-12 rounded-2xl border flex items-center justify-center text-2xl shrink-0 ${
                        selectedConstellation.status === 'illuminated'
                          ? 'bg-amber-500/20 border-amber-400/60 shadow-[0_0_20px_rgba(251,191,36,0.3)]'
                          : 'bg-cyan-500/15 border-cyan-400/45'
                      }`}
                    >
                      {selectedConstellation.symbol}
                    </div>
                    <div>
                      <div className="flex flex-wrap items-center gap-2">
                        <h3 className="text-lg sm:text-xl font-black text-white">
                          Constelação de {selectedConstellation.name}
                        </h3>
                        <span className="text-[10px] font-mono text-zinc-400 uppercase">
                          {selectedConstellation.latinName}
                        </span>
                        <span
                          className={`px-2.5 py-0.5 rounded-full text-[10px] font-black uppercase ${
                            selectedConstellation.status === 'illuminated'
                              ? 'bg-amber-400 text-zinc-950'
                              : 'bg-cyan-500/20 text-cyan-200 border border-cyan-400/40'
                          }`}
                        >
                          {selectedConstellation.status === 'illuminated'
                            ? '✦ 100% Iluminada!'
                            : `${selectedConstellation.litStarsCount}/${selectedConstellation.movieStarsCount} Pendentes Acesas`}
                        </span>
                        {selectedConstellation.ancestralStarsCount > 0 && (
                          <span className="px-2 py-0.5 rounded-full bg-amber-500/15 border border-amber-400/40 text-amber-200 text-[10px] font-bold">
                            ✨ +{selectedConstellation.ancestralStarsCount} Ancestral(is)
                          </span>
                        )}
                      </div>
                      <div className="text-xs font-bold text-indigo-300 mt-0.5">
                        {selectedConstellation.universeIcon} {selectedConstellation.universeTitle}
                      </div>
                      <p className="text-xs text-zinc-400 mt-1 mb-2">{selectedConstellation.lore}</p>
                      <ConstellationPowerBanner constellation={selectedConstellation} />
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-2 shrink-0">
                    <button
                      type="button"
                      onClick={() => focusConstellation(selectedConstellation, 1.7)}
                      className="px-3 py-2 rounded-xl bg-zinc-900 hover:bg-zinc-800 border border-zinc-700 text-zinc-200 text-xs font-bold flex items-center gap-1.5 cursor-pointer"
                    >
                      <Crosshair className="w-3.5 h-3.5 text-cyan-300" /> Focar no Céu
                    </button>
                    {renderWholeRerollButton(selectedConstellation)}
                    {showLab && selectedConstellation.status !== 'illuminated' && (
                      <button
                        type="button"
                        disabled={Boolean(busyAction)}
                        onClick={() => handleTestLightStar(selectedConstellation.id, null)}
                        className="px-3.5 py-2 rounded-xl bg-amber-500/20 hover:bg-amber-500/30 border border-amber-400/50 text-amber-200 text-xs font-black flex items-center gap-1.5 cursor-pointer"
                      >
                        <Eye className="w-3.5 h-3.5" /> Acender Próx. Estrela (Teste)
                      </button>
                    )}
                    {showLab && (
                      <button
                        type="button"
                        disabled={Boolean(busyAction)}
                        onClick={() => handleDeleteConstellation(selectedConstellation.id)}
                        className="px-3 py-2 rounded-xl bg-rose-500/15 hover:bg-rose-500/25 border border-rose-500/40 text-rose-200 text-xs font-bold flex items-center gap-1 cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" /> Remover
                      </button>
                    )}
                  </div>
                </div>

                <div className="flex flex-col gap-1.5">
                  <div className="flex items-center justify-between text-xs text-zinc-400">
                    <span>Iluminação da Constelação (1 estrela por subconjunto sem repetição)</span>
                    <span className="font-mono font-black text-white">
                      {selectedConstellation.progressPct}%
                    </span>
                  </div>
                  <div className="h-2 rounded-full bg-zinc-900 border border-zinc-800 overflow-hidden">
                    <div
                      style={{ width: `${selectedConstellation.progressPct}%` }}
                      className={`h-full transition-all duration-500 ${
                        selectedConstellation.status === 'illuminated'
                          ? 'bg-gradient-to-r from-amber-400 via-yellow-300 to-cyan-300'
                          : 'bg-gradient-to-r from-cyan-400 to-indigo-400'
                      }`}
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3.5">
                  {selectedConstellation.stars
                    .filter((s) => s.role === 'movie' || s.role === 'ancestral')
                    .map((star) => {
                      const isAncestral = star.role === 'ancestral';
                      const isSelectedCard = selectedStar?.nodeIndex === star.nodeIndex;
                      return (
                        <div
                          key={star.nodeIndex}
                          onClick={() => setSelectedNodeIndex(star.nodeIndex)}
                          className={`rounded-2xl border p-3.5 flex gap-3 transition cursor-pointer ${
                            star.watched
                              ? 'border-amber-400/55 bg-gradient-to-br from-amber-950/35 via-zinc-950 to-zinc-950 shadow-[0_0_24px_rgba(251,191,36,0.12)]'
                              : isSelectedCard
                                ? 'border-cyan-400/75 bg-cyan-950/25 shadow-[0_0_24px_rgba(34,211,238,0.16)]'
                                : 'border-zinc-800 bg-zinc-900/60 hover:border-cyan-500/45'
                          }`}
                        >
                          {star.posterUrl ? (
                            <img
                              src={star.posterUrl}
                              alt={star.title || 'Filme'}
                              className="w-16 h-24 rounded-xl object-cover border border-zinc-700 shrink-0"
                              loading="lazy"
                            />
                          ) : (
                            <div className="w-16 h-24 rounded-xl bg-zinc-900 border border-zinc-700 flex items-center justify-center text-2xl shrink-0">
                              {star.sagaIcon || <Film className="w-6 h-6 text-zinc-500" />}
                            </div>
                          )}

                          <div className="min-w-0 flex-1 flex flex-col justify-between gap-2">
                            <div>
                              <div className="flex items-center justify-between gap-1.5">
                                <span
                                  className={`text-[10px] font-black truncate ${
                                    isAncestral ? 'text-amber-300' : 'text-cyan-300'
                                  }`}
                                >
                                  ✦ {isAncestral ? 'Ancestral Pré-acesa' : star.starName}
                                </span>
                                <span className="text-[10px] font-mono text-zinc-400 shrink-0">
                                  #{star.order}/{star.totalInSaga}
                                </span>
                              </div>
                              <div className="text-[10.5px] font-bold text-zinc-400 truncate mt-0.5">
                                {star.sagaIcon} {star.sagaTitle}
                              </div>
                              <h4 className="text-sm font-black text-white leading-tight mt-1 line-clamp-2">
                                {star.title}{' '}
                                <span className="text-zinc-400 font-mono text-xs">({star.year})</span>
                              </h4>
                            </div>

                            {star.watched ? (
                              <div className="flex flex-col gap-1">
                                <div className="inline-flex items-center gap-1.5 text-[11px] font-black text-amber-300">
                                  <CheckCircle2 className="w-3.5 h-3.5 text-amber-400" />
                                  {isAncestral
                                    ? 'Nasceu Iluminada em Ouro!'
                                    : star.ghostSkipped
                                      ? '🪽 Estrela Fantasma (Filme livre no Códice)'
                                      : star.gemMirrorLit
                                        ? '♊ Iluminada por Espelho Gêmeo'
                                        : 'Estrela Acesa no Céu!'}
                                </div>
                                {(star.xpAwarded > 0 || star.goldAwarded > 0) && (
                                  <div className="text-[10px] font-mono text-zinc-300">
                                    ⚡ +{star.xpAwarded || 0} XP · 🪙 +{star.goldAwarded || 0}
                                  </div>
                                )}
                              </div>
                            ) : (
                              <div className="flex flex-col gap-1.5">
                                <div className="text-[10px] font-mono font-bold text-amber-200">
                                  ⚡ +{star.rewardPreviewXp ?? 10} XP · 🪙 +{star.rewardPreviewGold ?? 5}
                                  {star.rewardPreviewNote ? ` (${star.rewardPreviewNote})` : ''}
                                </div>
                                <div className="flex flex-wrap items-center gap-1.5">
                                  {star.readyToClaim ? (
                                    <button
                                      type="button"
                                      disabled={Boolean(busyAction)}
                                      onClick={(e) => {
                                        e.stopPropagation();
                                        handleHarvestStar(selectedConstellation.id, star.nodeIndex);
                                      }}
                                      className="px-2.5 py-1 rounded-lg bg-gradient-to-r from-emerald-400 to-cyan-300 hover:brightness-110 text-slate-950 text-[10.5px] font-black cursor-pointer animate-pulse"
                                    >
                                      ✨ Colher Estrela
                                    </button>
                                  ) : (
                                    <>
                                      <button
                                        type="button"
                                        onClick={(e) => {
                                          e.stopPropagation();
                                          onOpenAddMovieForObservatory?.(star);
                                        }}
                                        className="px-2.5 py-1 rounded-lg bg-cyan-400 hover:brightness-110 text-slate-950 text-[10.5px] font-black flex items-center gap-1 cursor-pointer"
                                      >
                                        <Plus className="w-3 h-3" /> Catalogar
                                      </button>
                                      {showLab && (
                                        <button
                                          type="button"
                                          disabled={Boolean(busyAction)}
                                          onClick={(e) => {
                                            e.stopPropagation();
                                            handleTestLightStar(selectedConstellation.id, star.nodeIndex);
                                          }}
                                          className="px-2 py-1 rounded-lg bg-amber-500/15 hover:bg-amber-500/25 border border-amber-400/40 text-amber-200 text-[10px] font-bold cursor-pointer"
                                        >
                                          🌟 Teste
                                        </button>
                                      )}
                                    </>
                                  )}
                                  {renderStarSwapNodeButton(selectedConstellation, star.nodeIndex, {
                                    readyToClaim: Boolean(star.readyToClaim),
                                  })}
                                  {selectedConstellation.templateId === 'cygnus' &&
                                    !star.readyToClaim &&
                                    !selectedConstellation.powerState?.rerollUsed && (
                                      <button
                                        type="button"
                                        disabled={Boolean(busyAction)}
                                        onClick={(e) => {
                                          e.stopPropagation();
                                          handleUseConstellationPower(
                                            selectedConstellation.id,
                                            'reroll_star',
                                            star.nodeIndex
                                          );
                                        }}
                                        className="px-2 py-1 rounded-lg bg-sky-500/20 hover:bg-sky-500/30 border border-sky-400/45 text-sky-200 text-[10px] font-bold cursor-pointer"
                                      >
                                        🦢 Trocar
                                      </button>
                                    )}
                                  {selectedConstellation.templateId === 'sagittarius' && !star.readyToClaim && (
                                    <button
                                      type="button"
                                      disabled={Boolean(busyAction)}
                                      onClick={(e) => {
                                        e.stopPropagation();
                                        handleUseConstellationPower(
                                          selectedConstellation.id,
                                          'set_target',
                                          star.nodeIndex
                                        );
                                      }}
                                      className="px-2 py-1 rounded-lg bg-amber-500/20 hover:bg-amber-500/30 border border-amber-400/45 text-amber-200 text-[10px] font-bold cursor-pointer"
                                    >
                                      🎯 Alvo 3× XP / 2× 🪙
                                    </button>
                                  )}
                                  {selectedConstellation.templateId === 'pegasus' &&
                                    !star.readyToClaim &&
                                    !selectedConstellation.powerState?.ghostUsed && (
                                      <button
                                        type="button"
                                        disabled={Boolean(busyAction)}
                                        onClick={(e) => {
                                          e.stopPropagation();
                                          handleUseConstellationPower(
                                            selectedConstellation.id,
                                            'ghost_star',
                                            star.nodeIndex
                                          );
                                        }}
                                        className="px-2 py-1 rounded-lg bg-violet-500/20 hover:bg-violet-500/30 border border-violet-400/45 text-violet-200 text-[10px] font-bold cursor-pointer"
                                      >
                                        🪽 Fantasma
                                      </button>
                                    )}
                                </div>
                              </div>
                            )}
                          </div>
                        </div>
                      );
                    })}
                </div>
              </div>
          ) : lowerTab === 'history' ? (
              <div className="flex flex-col gap-3">
                <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                  <span className="font-black text-amber-300 uppercase tracking-wider">
                    📜 Últimas Colheitas, Conclusões 100% &amp; Portais
                  </span>
                  <span className="text-[11px] text-zinc-400 font-mono">
                    Total real: +{Number(obsXpSummary.observatoryEarnedXp || 0).toLocaleString('pt-BR')} XP • +{Number(obsXpSummary.totalGold || 0).toLocaleString('pt-BR')} 🪙
                  </span>
                </div>

                {recentRewardEvents.length === 0 ? (
                  <div className="rounded-2xl border border-zinc-800 bg-zinc-900/60 p-6 text-center text-xs text-zinc-400">
                    Nenhuma colheita registrada ainda neste Observatório. Assim que assistir a um filme pendente de uma constelação e colher a estrela, os registros aparecerão aqui!
                  </div>
                ) : (
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5 max-h-[380px] overflow-y-auto pr-1">
                    {recentRewardEvents.map((ev) => {
                      const icon =
                        ev.eventKind === 'portal_unlock'
                          ? '🚀'
                          : ev.eventKind === 'constellation_bonus'
                            ? '👑'
                            : '⭐';
                      const kindLabel =
                        ev.eventKind === 'portal_unlock'
                          ? 'Abertura de Portal'
                          : ev.eventKind === 'constellation_bonus'
                            ? 'Conclusão 100%'
                            : 'Estrela Colhida';
                      return (
                        <div
                          key={ev.id}
                          className="rounded-2xl border border-zinc-800 bg-zinc-900/75 p-3 flex items-center justify-between gap-3"
                        >
                          <div className="flex items-start gap-2.5 min-w-0">
                            <span className="w-9 h-9 rounded-xl bg-zinc-950 border border-zinc-800 flex items-center justify-center text-lg shrink-0">
                              {icon}
                            </span>
                            <div className="min-w-0">
                              <div className="flex flex-wrap items-center gap-1.5 text-[10px]">
                                <span className="font-black text-cyan-300 uppercase">{kindLabel}</span>
                                <span className="px-1.5 py-0.2 rounded bg-zinc-950 border border-zinc-800 font-mono text-zinc-400">
                                  G{ev.galaxyNumber}
                                </span>
                                <span className="text-zinc-500">
                                  {new Date(ev.createdAt).toLocaleString('pt-BR', {
                                    day: '2-digit',
                                    month: '2-digit',
                                    hour: '2-digit',
                                    minute: '2-digit',
                                  })}
                                </span>
                              </div>
                              <div className="text-xs font-black text-white truncate mt-0.5">
                                {ev.title}
                              </div>
                              {ev.powerRewardLabel && (
                                <div className="text-[10.5px] text-amber-200/90 truncate mt-0.5">
                                  {ev.powerRewardLabel}
                                </div>
                              )}
                            </div>
                          </div>

                          <div className="flex flex-col items-end gap-1 shrink-0 font-mono text-[11px] font-black">
                            {ev.xpAwarded > 0 && <span className="text-cyan-300">+{ev.xpAwarded} XP</span>}
                            {ev.goldAwarded > 0 && <span className="text-amber-300">+{ev.goldAwarded} 🪙</span>}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
          ) : null}
        </section>
      )}
        </>
      )}
      {/* ====================================================================
          MODAL: PRISMA ASTRAL — RE-SORTEAR CONSTELAÇÃO INTEIRA (1×/MÊS)
         ==================================================================== */}
      {rerollConfirmCon && (
        <div
          onClick={() => setRerollConfirmCon(null)}
          className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-center justify-center p-4"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-lg rounded-3xl border border-fuchsia-400/55 bg-gradient-to-b from-fuchsia-950/75 via-zinc-950 to-zinc-950 p-5 shadow-[0_0_50px_rgba(217,70,239,0.28)] flex flex-col gap-4"
          >
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-center gap-3">
                <div className="w-11 h-11 rounded-2xl bg-fuchsia-500/20 border border-fuchsia-400/50 flex items-center justify-center text-2xl shrink-0">
                  🧭
                </div>
                <div>
                  <h3 className="text-base font-black text-white">
                    Prisma Astral • Re-sortear Constelação
                  </h3>
                  <p className="text-[11px] text-fuchsia-200/85 font-bold">
                    Saldo mensal: {astralWallet.constellationPrismsRemaining ?? 0}/{astralWallet.maxPrismsBank ?? 2} • Recarrega todo dia 1º
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setRerollConfirmCon(null)}
                className="p-1.5 rounded-lg bg-zinc-900 hover:bg-zinc-800 border border-zinc-700 text-zinc-300 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="rounded-2xl border border-zinc-800 bg-zinc-900/70 p-3.5 text-xs text-zinc-300 flex flex-col gap-1.5">
              <div>
                Constelação atual:{' '}
                <strong className="text-white">
                  {rerollConfirmCon.symbol} {rerollConfirmCon.name}
                </strong>{' '}
                • <span className="text-indigo-300 font-bold">{rerollConfirmCon.universeTitle}</span>
              </div>
              <p className="text-zinc-400 leading-relaxed">
                O <strong className="text-fuchsia-300">Prisma Astral</strong> consome 1 ficha mensal e transmuta esta constelação por uma{' '}
                <strong className="text-white">nova forma estelar e novo universo pendente aleatório</strong> (mantendo sua posição e slot na Galáxia {rerollConfirmCon.galaxyNumber}).
              </p>
              <div className="text-[11px] font-bold text-cyan-300 pt-1">
                Universos / conjuntos elegíveis disponíveis: {rerollConfirmCon.rerollPoolCount ?? 0}
              </div>
            </div>

            <div className="flex items-center justify-end gap-2">
              <button
                type="button"
                onClick={() => setRerollConfirmCon(null)}
                className="px-4 py-2 rounded-xl bg-zinc-900 hover:bg-zinc-800 border border-zinc-700 text-zinc-300 text-xs font-bold cursor-pointer"
              >
                Cancelar
              </button>
              <button
                type="button"
                disabled={
                  Boolean(busyAction) ||
                  Number(astralWallet.constellationPrismsRemaining ?? 0) < 1 ||
                  Number(rerollConfirmCon.rerollPoolCount ?? 0) === 0
                }
                onClick={() => handleRerollWholeConstellation(rerollConfirmCon.id)}
                className="px-5 py-2 rounded-xl bg-gradient-to-r from-fuchsia-500 to-indigo-500 hover:brightness-110 disabled:opacity-40 text-white text-xs font-black cursor-pointer shadow-lg shadow-fuchsia-500/25"
              >
                {busyAction === `reroll_con_${rerollConfirmCon.id}`
                  ? 'Transmutando...'
                  : '🧭 Confirmar Re-sorteio (1 🧭)'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ====================================================================
          MODAL: CENTELHA ESTELAR — NÓS DISPONÍVEIS NO MESMO UNIVERSO
         ==================================================================== */}
      {starSwapModalData && (
        <div
          onClick={() => setStarSwapModalData(null)}
          className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-center justify-center p-4"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-2xl max-h-[86vh] rounded-3xl border border-violet-400/55 bg-gradient-to-b from-violet-950/75 via-zinc-950 to-zinc-950 p-5 shadow-[0_0_55px_rgba(139,92,246,0.3)] flex flex-col gap-4 overflow-hidden"
          >
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-center gap-3 min-w-0">
                <div className="w-11 h-11 rounded-2xl bg-violet-500/20 border border-violet-400/50 flex items-center justify-center text-2xl shrink-0">
                  ✨
                </div>
                <div className="min-w-0">
                  <h3 className="text-base font-black text-white truncate">
                    Centelha Estelar • Trocar Nó em {starSwapModalData.constellation.universeTitle}
                  </h3>
                  <p className="text-[11px] text-violet-200/85 font-bold">
                    Saldo quinzenal: {astralWallet.starSwapTokensRemaining ?? 0}/{astralWallet.maxStarSwapsBank ?? 4} ✨ (dias 1 e 15) •{' '}
                    {(starSwapModalData.constellation.availableSwapNodes || []).length} nó(s) disponível(is)
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setStarSwapModalData(null)}
                className="p-1.5 rounded-lg bg-zinc-900 hover:bg-zinc-800 border border-zinc-700 text-zinc-300 cursor-pointer shrink-0"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Estrela Atual */}
            <div className="rounded-2xl border border-zinc-800 bg-zinc-900/75 p-3 flex items-center gap-3">
              {starSwapModalData.star.posterUrl ? (
                <img
                  src={starSwapModalData.star.posterUrl}
                  alt={starSwapModalData.star.title || 'Filme'}
                  className="w-11 aspect-[2/3] rounded-lg object-cover border border-zinc-700 shrink-0"
                />
              ) : (
                <div className="w-11 aspect-[2/3] rounded-lg bg-zinc-950 border border-zinc-800 flex items-center justify-center text-lg shrink-0">
                  {starSwapModalData.star.sagaIcon || '🎬'}
                </div>
              )}
              <div className="min-w-0 flex-1">
                <div className="text-[10px] font-black uppercase tracking-wider text-zinc-400">
                  Estrela Atual ({starSwapModalData.star.starName})
                </div>
                <div className="text-xs font-black text-white truncate">
                  {starSwapModalData.star.title}{' '}
                  {starSwapModalData.star.year ? `(${starSwapModalData.star.year})` : ''}
                </div>
                <div className="text-[11px] text-cyan-300 truncate">
                  {starSwapModalData.star.sagaTitle} • #{starSwapModalData.star.order}/{starSwapModalData.star.totalInSaga}
                </div>
              </div>
              {(starSwapModalData.constellation.availableSwapNodes || []).length > 1 && (
                <button
                  type="button"
                  disabled={
                    Boolean(busyAction) ||
                    Number(astralWallet.starSwapTokensRemaining ?? 0) < 1
                  }
                  onClick={() =>
                    handleSwapStarFromUniverse(
                      starSwapModalData.constellation.id,
                      starSwapModalData.star.nodeIndex,
                      null
                    )
                  }
                  className="px-3 py-2 rounded-xl bg-fuchsia-500/20 hover:bg-fuchsia-500/30 disabled:opacity-40 border border-fuchsia-400/50 text-fuchsia-200 text-[11px] font-black cursor-pointer shrink-0"
                >
                  🎲 Sortear Aleatório (1 ✨)
                </button>
              )}
            </div>

            {Number(astralWallet.starSwapTokensRemaining ?? 0) < 1 && (
              <div className="rounded-xl border border-amber-400/40 bg-amber-500/10 px-3 py-2 text-[11px] font-bold text-amber-200">
                ⏳ Você está sem Centelha Estelar no momento (0/{astralWallet.maxStarSwapsBank ?? 4}). Nova recarga em {astralWallet.nextResetLabel}.
              </div>
            )}

            {/* Lista de Nós Disponíveis no Mesmo Universo */}
            <div className="flex-1 overflow-y-auto pr-1 flex flex-col gap-2">
              {(starSwapModalData.constellation.availableSwapNodes || []).length === 0 ? (
                <div className="rounded-2xl border border-zinc-800 bg-zinc-900/60 p-6 text-center text-xs text-zinc-400">
                  Não há mais nós pendentes disponíveis em{' '}
                  <strong className="text-white">{starSwapModalData.constellation.universeTitle}</strong> para substituir esta estrela.
                </div>
              ) : (
                (starSwapModalData.constellation.availableSwapNodes || []).map((nodeOpt) => (
                  <div
                    key={nodeOpt.sagaId}
                    className="rounded-2xl border border-zinc-800 hover:border-violet-400/60 bg-zinc-900/75 p-3 flex items-center justify-between gap-3 transition"
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      {nodeOpt.posterUrl ? (
                        <img
                          src={nodeOpt.posterUrl}
                          alt={nodeOpt.nextTitle}
                          className="w-11 aspect-[2/3] rounded-lg object-cover border border-zinc-700 shrink-0"
                          loading="lazy"
                        />
                      ) : (
                        <div className="w-11 aspect-[2/3] rounded-lg bg-zinc-950 border border-zinc-800 flex items-center justify-center text-lg shrink-0">
                          {nodeOpt.sagaIcon || '🌟'}
                        </div>
                      )}
                      <div className="min-w-0">
                        <div className="text-[10.5px] font-black text-violet-300 truncate">
                          {nodeOpt.sagaIcon} {nodeOpt.sagaTitle} ({nodeOpt.watchedInSaga}/{nodeOpt.totalInSaga} já vistos)
                        </div>
                        <div className="text-xs font-black text-white truncate">
                          #{nodeOpt.nextOrder}/{nodeOpt.totalInSaga} • {nodeOpt.nextTitle}{' '}
                          {nodeOpt.nextYear ? (
                            <span className="text-zinc-400 font-mono text-[10px]">({nodeOpt.nextYear})</span>
                          ) : null}
                        </div>
                        <div className="text-[10.5px] font-bold text-amber-300 mt-0.5">
                          +{nodeOpt.previewXp} XP • +{nodeOpt.previewGold} 🪙
                        </div>
                      </div>
                    </div>

                    <button
                      type="button"
                      disabled={
                        Boolean(busyAction) ||
                        Number(astralWallet.starSwapTokensRemaining ?? 0) < 1
                      }
                      onClick={() =>
                        handleSwapStarFromUniverse(
                          starSwapModalData.constellation.id,
                          starSwapModalData.star.nodeIndex,
                          nodeOpt.sagaId
                        )
                      }
                      className="px-3.5 py-2 rounded-xl bg-gradient-to-r from-violet-400 to-fuchsia-400 hover:brightness-110 disabled:opacity-40 text-slate-950 text-[11px] font-black cursor-pointer shrink-0 shadow"
                    >
                      ✨ Trocar por este
                    </button>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      )}

      {/* ====================================================================
          MODAL: ATLAS DAS 14 CONSTELAÇÕES & REGRAS DO OBSERVATÓRIO
         ==================================================================== */}
      {atlasOpen && (
        <div
          onClick={() => setAtlasOpen(false)}
          className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-4xl max-h-[88vh] rounded-3xl border border-cyan-400/50 bg-gradient-to-b from-[#061026] via-zinc-950 to-zinc-950 p-5 sm:p-6 shadow-[0_0_65px_rgba(34,211,238,0.28)] flex flex-col gap-4 overflow-hidden"
          >
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-zinc-800/90 pb-3">
              <div className="flex items-center gap-3">
                <div className="w-11 h-11 rounded-2xl bg-cyan-500/15 border border-cyan-400/45 flex items-center justify-center text-2xl">
                  📖
                </div>
                <div>
                  <h3 className="text-lg font-black text-white">
                    Atlas do Observatório Astral ({templates.length || 14} Constelações)
                  </h3>
                  <p className="text-[11px] text-zinc-400">
                    Conheça os 14 poderes exclusivos, fichas periódicas e fórmulas de XP &amp; Ouro.
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-2">
                <div className="flex items-center gap-1 bg-zinc-900 border border-zinc-800 rounded-xl p-1 text-xs font-black">
                  <button
                    type="button"
                    onClick={() => setAtlasTab('constellations')}
                    className={`px-3 py-1.5 rounded-lg cursor-pointer transition ${
                      atlasTab === 'constellations'
                        ? 'bg-cyan-400 text-slate-950'
                        : 'text-zinc-300 hover:text-white'
                    }`}
                  >
                    ✨ 14 Constelações
                  </button>
                  <button
                    type="button"
                    onClick={() => setAtlasTab('rules')}
                    className={`px-3 py-1.5 rounded-lg cursor-pointer transition ${
                      atlasTab === 'rules'
                        ? 'bg-indigo-400 text-slate-950'
                        : 'text-zinc-300 hover:text-white'
                    }`}
                  >
                    📐 Regras &amp; Fichas
                  </button>
                </div>

                <button
                  type="button"
                  onClick={() => setAtlasOpen(false)}
                  className="p-2 rounded-xl bg-zinc-900 hover:bg-zinc-800 border border-zinc-700 text-zinc-300 cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>

            {atlasTab === 'constellations' ? (
              <div className="flex-1 overflow-y-auto pr-1 grid grid-cols-1 md:grid-cols-2 gap-3">
                {templates.map((tpl) => {
                  const isCompletion = tpl.power?.kind === 'completion';
                  const discovered = Number(tpl.createdCount || 0) > 0;
                  const completed = Number(tpl.illuminatedCount || 0) > 0;
                  return (
                    <div
                      key={tpl.id}
                      style={{ borderColor: `${tpl.accentColor || '#38bdf8'}55` }}
                      className="rounded-2xl border bg-zinc-900/70 p-3.5 flex flex-col gap-2"
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div className="flex items-center gap-2.5">
                          <span
                            style={{
                              borderColor: `${tpl.accentColor || '#38bdf8'}66`,
                              background: `${tpl.accentColor || '#38bdf8'}1a`,
                            }}
                            className="w-10 h-10 rounded-xl border flex items-center justify-center text-xl shrink-0"
                          >
                            {tpl.symbol}
                          </span>
                          <div>
                            <div className="text-sm font-black text-white flex items-center gap-1.5">
                              <span>{tpl.name}</span>
                              <span className="text-[10px] font-mono text-zinc-400">
                                ({tpl.latinName})
                              </span>
                            </div>
                            <div className="text-[10.5px] font-bold text-zinc-400">
                              {tpl.nodesCount} nós geométricos
                              {completed
                                ? ` • ✨ ${tpl.illuminatedCount}× 100%`
                                : discovered
                                  ? ` • 🌌 No céu (${tpl.createdCount}×)`
                                  : ''}
                            </div>
                          </div>
                        </div>
                        <span
                          className={`px-2 py-0.5 rounded-full text-[9.5px] font-black uppercase shrink-0 ${
                            isCompletion
                              ? 'bg-amber-400/20 border border-amber-300/45 text-amber-200'
                              : 'bg-cyan-400/20 border border-cyan-300/45 text-cyan-200'
                          }`}
                        >
                          {isCompletion ? 'Conclusão 100%' : 'Ativo Interno'}
                        </span>
                      </div>

                      <div className="rounded-xl bg-zinc-950/85 border border-zinc-800/80 px-3 py-2 flex flex-col gap-0.5">
                        <div className="text-xs font-black text-amber-300">
                          {tpl.power?.icon} {tpl.power?.title}
                        </div>
                        <p className="text-[11px] text-zinc-200 leading-snug">
                          {tpl.power?.description}
                        </p>
                      </div>

                      <p className="text-[11px] text-zinc-400 leading-snug">{tpl.lore}</p>
                    </div>
                  );
                })}
              </div>
            ) : (
              <div className="flex-1 overflow-y-auto pr-1 flex flex-col gap-3 text-xs text-zinc-300">
                <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                  <div className="rounded-2xl border border-amber-500/35 bg-amber-950/20 p-3.5 flex flex-col gap-1">
                    <div className="text-sm font-black text-amber-200">🌟 Estrela Gratuita</div>
                    <div className="text-[11px] font-bold text-zinc-300">
                      +1 nos dias 1 e 15 de cada mês (acumula até 4)
                    </div>
                    <p className="text-[11px] text-zinc-400">
                      Para liberar cada nova constelação, colete estrelas assistindo filmes da Galáxia ou usando suas Estrelas Gratuitas dos dias 1 e 15. Ao completar as estrelas do degrau, o botão acende com notificação 1 para gerar gratuitamente!
                    </p>
                  </div>

                  <div className="rounded-2xl border border-fuchsia-500/35 bg-fuchsia-950/20 p-3.5 flex flex-col gap-1">
                    <div className="text-sm font-black text-fuchsia-200">🧭 Prisma Astral</div>
                    <div className="text-[11px] font-bold text-zinc-300">
                      1× por mês todo dia 1º (acumula até 2)
                    </div>
                    <p className="text-[11px] text-zinc-400">
                      Re-sorteia por completo uma constelação inteira que ainda não teve estrelas colhidas (0/N), trocando forma e universo.
                    </p>
                  </div>

                  <div className="rounded-2xl border border-violet-500/35 bg-violet-950/20 p-3.5 flex flex-col gap-1">
                    <div className="text-sm font-black text-violet-200">✨ Centelha Estelar</div>
                    <div className="text-[11px] font-bold text-zinc-300">
                      1× nos dias 1 e 15 (acumula até 4)
                    </div>
                    <p className="text-[11px] text-zinc-400">
                      Lista os nós pendentes ainda livres dentro do mesmo universo da constelação e troca a estrela escolhida.
                    </p>
                  </div>
                </div>

                <div className="rounded-2xl border border-amber-500/35 bg-zinc-900/70 p-4 flex flex-col gap-2">
                  <div className="text-sm font-black text-amber-300">
                    ⚡ Economia Sideral (Opção 2 Equilibrada)
                  </div>
                  <ul className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-[11.5px] text-zinc-300">
                    <li>
                      • <strong className="text-white">Cada Estrela:</strong>{' '}
                      <code className="text-cyan-300">14 + (N × 4) XP</code> e{' '}
                      <code className="text-amber-300">8 + (N × 3) 🪙</code> (<em>N = total de filmes da saga</em>).
                    </li>
                    <li>
                      • <strong className="text-white">Conclusão 100%:</strong> bônus universal de{' '}
                      <code className="text-cyan-300">+(S × 12) XP</code> e{' '}
                      <code className="text-amber-300">+(S × 8) 🪙</code> + efeito da constelação.
                    </li>
                    <li>
                      • <strong className="text-white">Passiva das Galáxias:</strong> G1 <code className="text-zinc-400">0%</code> • G2 <code className="text-emerald-300">+10%</code> • G3 <code className="text-cyan-300">+15%</code> • G4 <code className="text-fuchsia-300">+20%</code> • G5 <code className="text-amber-300">+25%</code> locais.
                    </li>
                    <li>
                      • <strong className="text-white">Relíquia do Bazar:</strong> a <strong className="text-amber-300">🔍 Lupa Eterna (+10% 🪙)</strong> também amplia todo Ouro colhido no Observatório.
                    </li>
                  </ul>
                </div>

                <div className="rounded-2xl border border-zinc-800 bg-zinc-900/60 p-4 flex flex-col gap-1.5 text-[11.5px] text-zinc-300">
                  <div className="font-black text-white">📜 Ordem Canônica, Escada &amp; Portais</div>
                  <p className="text-zinc-400">
                    Cada estrela pendente sempre mostra o próximo filme não assistido da saga em ordem cronológica (ou canônica). Cada Galáxia suporta até 10 constelações liberadas progressivamente conforme você ilumina filmes, e o Portal Intergaláctico abre ao cumprir a meta de constelações 100% ou % de filmes acesos (rendendo 200 a 720 XP + 100 a 360 🪙 base ao abrir o novo Mundo).
                  </p>
                </div>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
