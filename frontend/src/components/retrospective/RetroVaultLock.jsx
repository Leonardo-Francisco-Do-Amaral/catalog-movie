import React, { useEffect, useState } from 'react';
import { Calendar, Eye, Film, Lock, Sparkles } from 'lucide-react';
import { HarlequinAvatarCard } from '../HarlequinAvatarVisuals';

function computeCountdown(targetYear) {
  const now = new Date();
  const unlockAt = new Date(Number(targetYear), 11, 31, 0, 0, 0);
  const diffMs = Math.max(0, unlockAt.getTime() - now.getTime());

  const totalSec = Math.floor(diffMs / 1000);
  const days = Math.floor(totalSec / 86400);
  const hours = Math.floor((totalSec % 86400) / 3600);
  const minutes = Math.floor((totalSec % 3600) / 60);
  const seconds = totalSec % 60;

  return { days, hours, minutes, seconds };
}

function pad2(n) {
  return String(n).padStart(2, '0');
}

const HARLEQUIN_WHISPERS = [
  '“Shhh... ainda estou embaralhando suas notas mais polêmicas.”',
  '“Cada filme que você vê entra direto no meu roteiro secreto de 31/12!”',
  '“Paciência, cinéfilo... o grande espetáculo só abre as cortinas no último dia do ano.”',
  '“Já escolhi minhas cartas para rir dos seus tropeços e aplaudir seus acertos.”',
];

export default function RetroVaultLock({
  selectedYear,
  filmsCount = 0,
  unlockedPastYears = [],
  onSelectYear,
}) {
  const [countdown, setCountdown] = useState(() => computeCountdown(selectedYear));
  const [tapCount, setTapCount] = useState(0);

  useEffect(() => {
    setCountdown(computeCountdown(selectedYear));
    const timer = setInterval(() => {
      setCountdown(computeCountdown(selectedYear));
    }, 1000);
    return () => clearInterval(timer);
  }, [selectedYear]);

  const timeUnits = [
    { label: 'Dias', value: String(countdown.days) },
    { label: 'Horas', value: pad2(countdown.hours) },
    { label: 'Minutos', value: pad2(countdown.minutes) },
    { label: 'Segundos', value: pad2(countdown.seconds) },
  ];

  const whisper = HARLEQUIN_WHISPERS[tapCount % HARLEQUIN_WHISPERS.length];

  return (
    <section className="relative overflow-hidden rounded-3xl border-2 border-purple-500/40 bg-gradient-to-br from-[#140920] via-[#090910] to-black p-5 sm:p-8 shadow-[0_25px_70px_rgba(0,0,0,0.85)] flex flex-col gap-6">
      {/* Feixes decorativos */}
      <div className="pointer-events-none absolute -top-24 left-1/2 -translate-x-1/2 w-96 h-52 rounded-full bg-purple-500/15 blur-3xl" />
      <div className="pointer-events-none absolute -bottom-24 right-1/4 w-72 h-44 rounded-full bg-amber-500/12 blur-3xl" />

      {/* Selo de Bastidores */}
      <div className="relative z-10 flex flex-wrap items-center justify-center sm:justify-between gap-2">
        <span className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full border border-purple-400/45 bg-purple-500/15 text-[11px] font-black uppercase tracking-widest text-purple-200 shadow-lg">
          <Sparkles className="w-3.5 h-3.5 text-amber-300" />
          <span>Bastidores do Arlequim • Abertura em 31/12/{selectedYear}</span>
        </span>

        <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full border border-amber-400/35 bg-amber-500/10 text-[10.5px] font-mono font-bold text-amber-200">
          <Lock className="w-3 h-3" />
          <span>Abre somente no último dia do ano</span>
        </span>
      </div>

      {/* Palco Central: Arlequim à esquerda + Mensagem & Contagem à direita */}
      <div className="relative z-10 grid grid-cols-1 lg:grid-cols-12 gap-6 items-center">
        {/* O Arlequim guardando o espetáculo */}
        <div className="lg:col-span-4 flex flex-col items-center gap-2.5">
          <HarlequinAvatarCard
            poseId={tapCount % 2 === 1 ? 'happy' : 'neutral'}
            viewMode="card"
            sizeClass="w-36 sm:w-44"
            interactive
            onTap={() => setTapCount((c) => c + 1)}
            subtitleLabel={`Arlequim • Edição ${selectedYear}`}
          />
          <div className="max-w-[230px] text-center rounded-xl border border-purple-400/25 bg-black/60 px-3 py-2 text-[11px] italic text-purple-200 leading-snug">
            {whisper}
          </div>
          <span className="text-[10px] font-mono text-zinc-500 flex items-center gap-1">
            <Eye className="w-3 h-3 text-purple-400" />
            <span>Clique no Arlequim para provocá-lo</span>
          </span>
        </div>

        {/* Texto criativo + Contagem Regressiva */}
        <div className="lg:col-span-8 flex flex-col gap-4 text-center lg:text-left">
          <div className="flex flex-col gap-2">
            <h3 className="text-2xl sm:text-3xl font-black text-white tracking-tight leading-tight">
              Psiu! O Arlequim Está Preparando o Grande Espetáculo de {selectedYear}
            </h3>
            <p className="text-xs sm:text-sm text-zinc-300 leading-relaxed">
              A retrospectiva deste ano{' '}
              <strong className="text-amber-300">só vai ser aberta no último dia do ano (31 de Dezembro)</strong> —
              um ritual fixo de todo fim de temporada! Enquanto a data não chega, o{' '}
              <strong className="text-purple-300">Arlequim</strong> está de olho em cada filme que você assiste,
              anotando tudo nos bastidores para montar uma estreia épica. Por enquanto, acompanhe quantos dias faltam
              para acabar o ano:
            </p>
          </div>

          {/* Contagem Regressiva ao Vivo */}
          <div className="rounded-2xl border border-amber-400/25 bg-black/55 p-4 sm:p-5 flex flex-col gap-3">
            <div className="text-[10.5px] font-mono uppercase tracking-[0.22em] text-amber-300 flex items-center justify-center lg:justify-start gap-2">
              <Sparkles className="w-3.5 h-3.5" />
              <span>Contagem Regressiva para Acabar {selectedYear}</span>
            </div>

            <div className="grid grid-cols-4 gap-2 sm:gap-3">
              {timeUnits.map((u) => (
                <div
                  key={u.label}
                  className="rounded-xl border border-white/10 bg-zinc-950/90 py-3 px-2 flex flex-col items-center justify-center shadow-inner"
                >
                  <span className="text-2xl sm:text-3xl font-mono font-black text-amber-300 tabular-nums">
                    {u.value}
                  </span>
                  <span className="text-[10px] font-bold uppercase tracking-wider text-zinc-400 mt-0.5">
                    {u.label}
                  </span>
                </div>
              ))}
            </div>

            <div className="text-xs font-mono text-zinc-300 flex items-center justify-center lg:justify-start gap-2 pt-1">
              <Film className="w-3.5 h-3.5 text-purple-300 shrink-0" />
              <span>
                🎭 O Arlequim já anotou <strong className="text-white">{filmsCount}</strong>{' '}
                {filmsCount === 1 ? 'filme' : 'filmes'} na sua temporada de {selectedYear}.
              </span>
            </div>
          </div>

          {/* Atalho para testar / rever anos passados */}
          {unlockedPastYears.length > 0 && (
            <div className="pt-2 border-t border-white/10 flex flex-col gap-2.5">
              <div className="text-[11px] font-bold uppercase tracking-wider text-zinc-400 flex items-center justify-center lg:justify-start gap-1.5">
                <Calendar className="w-3.5 h-3.5 text-emerald-400" />
                <span>Enquanto 31/12 não chega, teste ou reviva os anos anteriores:</span>
              </div>

              <div className="flex flex-wrap items-center justify-center lg:justify-start gap-2">
                {unlockedPastYears.map((yr) => (
                  <button
                    key={yr}
                    type="button"
                    onClick={() => onSelectYear?.(yr)}
                    className="px-4 py-2 rounded-xl border border-emerald-400/45 bg-emerald-500/15 hover:bg-emerald-500/25 text-emerald-200 text-xs font-black tracking-wider transition-all cursor-pointer shadow-md"
                  >
                    🎞️ Abrir Retrospectiva {yr}
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
