import React, { useEffect, useState } from 'react';
import axios from 'axios';
import {
  CheckCircle2,
  Film,
  LockOpen,
  RotateCcw,
  Send,
  Swords,
  Tag,
  Ticket,
  Trash2,
  Trophy,
  X,
} from 'lucide-react';
import { API_BASE_URL, resolveBackendAssetUrl } from '../../utils/apiConfig';
import {
  PERSONAL_CAPSULE_TAGS_META,
  resolveCriticCategoryClient,
} from '../../utils/retrospectiveHelpers';
import CapsuleStarRating from './CapsuleStarRating';

export default function FutureCapsuleSummaryModal({
  isOpen,
  capsule,
  labOpen = false,
  labBusy = false,
  onOpenDuel = null,
  onLabRewind = null,
  onDelete = null,
  onCapsuleUpdated = null,
  onClose,
}) {
  const duel = capsule?.duelResult || null;
  const pred = capsule?.predictions || {};
  const real = capsule?.realSnapshot || {};
  const capsuleId = capsule?.id || null;

  const [replyDraft, setReplyDraft] = useState('');
  const [savedReply, setSavedReply] = useState('');
  const [savedRepliedAt, setSavedRepliedAt] = useState(null);
  const [replySaving, setReplySaving] = useState(false);
  const [replyNotice, setReplyNotice] = useState('');
  const [replyError, setReplyError] = useState('');

  useEffect(() => {
    if (!isOpen || !capsuleId) return;
    const initial = capsule?.replyFromFuture || '';
    setReplyDraft(initial);
    setSavedReply(initial);
    setSavedRepliedAt(capsule?.repliedAt || null);
    setReplyNotice('');
    setReplyError('');
  }, [isOpen, capsuleId, capsule?.replyFromFuture, capsule?.repliedAt]);

  if (!isOpen || !capsule || !duel) return null;

  const posterUrl = resolveBackendAssetUrl(real.posterUrl || capsule.posterUrl);
  const userJudge = duel.userJudge || {
    predicted: pred.userRating,
    real: real.userRating,
    diff: duel.userDiff,
    signedDelta: duel.userSignedDelta,
    score: duel.userScore,
  };
  const critics = duel.critics || {};
  const predCriticCat =
    critics.predictedCategory || resolveCriticCategoryClient(critics.predictedAvg);
  const realCriticCat =
    critics.realCategory || resolveCriticCategoryClient(critics.realAvg);
  const bridge = duel.temporalBridge || null;
  const sealBridge = duel.sealBridge || null;

  const handleSaveReply = async (e) => {
    e.preventDefault();
    if (!capsuleId || replySaving) return;
    setReplySaving(true);
    setReplyError('');
    setReplyNotice('');
    try {
      const res = await axios.post(`${API_BASE_URL}/future-capsules/${capsuleId}/reply`, {
        replyFromFuture: replyDraft,
      });
      const payload = res.data?.data || {};
      const updatedCap = payload.capsule || null;
      const nextSaved =
        typeof updatedCap?.replyFromFuture === 'string'
          ? updatedCap.replyFromFuture
          : replyDraft.trim();
      setSavedReply(nextSaved);
      setReplyDraft(nextSaved);
      setSavedRepliedAt(updatedCap?.repliedAt || new Date().toISOString());
      setReplyNotice(nextSaved ? 'Resposta salva na cápsula!' : 'Resposta removida.');
      if (typeof onCapsuleUpdated === 'function') {
        onCapsuleUpdated(updatedCap, payload.dashboard || null);
      }
      window.dispatchEvent(
        new CustomEvent('cine-future-capsules-sync', {
          detail: { readyCount: payload.dashboard?.readyCount },
        })
      );
    } catch (err) {
      setReplyError(err.response?.data?.error || 'Não foi possível salvar a resposta.');
    } finally {
      setReplySaving(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-[110] bg-black/90 backdrop-blur-lg flex items-center justify-center p-2 sm:p-4"
      onClick={onClose}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-4xl max-h-[92vh] overflow-hidden rounded-3xl border border-amber-400/35 bg-[radial-gradient(ellipse_at_top,#1c102b_0%,#090910_60%,#040407_100%)] shadow-[0_28px_100px_rgba(0,0,0,0.95)] flex flex-col"
      >
        {/* Cabeçalho Resumido */}
        <div className="shrink-0 px-4 sm:px-6 py-4 border-b border-white/10 bg-black/55 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3.5 min-w-0">
            <div className="w-12 h-18 rounded-xl overflow-hidden border border-amber-400/50 bg-zinc-900 shrink-0 shadow">
              {posterUrl ? (
                <img src={posterUrl} alt={capsule.title} className="w-full h-full object-cover" />
              ) : (
                <div className="w-full h-full flex items-center justify-center text-zinc-600">
                  <Film className="w-5 h-5" />
                </div>
              )}
            </div>

            <div className="min-w-0">
              <div className="flex items-center gap-2 flex-wrap">
                <h3 className="text-base sm:text-lg font-black text-white truncate">
                  {capsule.title} {capsule.releaseYear ? `(${capsule.releaseYear})` : ''}
                </h3>
                {capsule.isLab && (
                  <span className="px-1.5 py-0.5 rounded bg-cyan-500/20 border border-cyan-400/40 text-[9px] font-black text-cyan-200">
                    LAB
                  </span>
                )}
              </div>

              <div className="flex items-center gap-2.5 mt-1 flex-wrap">
                <CapsuleStarRating accuracy={duel.accuracy} size="md" />
                <span className="px-2 py-0.5 rounded-full bg-white/10 border border-white/15 text-xs font-mono font-black text-amber-200">
                  {duel.accuracy}%
                </span>
                <span className="text-[11px] font-mono text-zinc-400">
                  {duel.waitDays} dia{duel.waitDays === 1 ? '' : 's'} no cofre
                </span>
              </div>
            </div>
          </div>

          <div className="flex items-center gap-1.5 flex-wrap">
            {onOpenDuel && (
              <button
                type="button"
                onClick={() => onOpenDuel(capsule)}
                className="px-3 py-1.5 rounded-xl bg-fuchsia-500/20 hover:bg-fuchsia-500/30 border border-fuchsia-400/45 text-[11px] font-black uppercase tracking-wider text-fuchsia-100 inline-flex items-center gap-1.5 cursor-pointer"
              >
                <Swords className="w-3.5 h-3.5" />
                <span>Rever Duelo</span>
              </button>
            )}

            {labOpen && onLabRewind && (
              <button
                type="button"
                disabled={labBusy}
                onClick={() => onLabRewind(capsule.id, 'ready_to_reveal')}
                title="Rebobinar para 'Pronta para Revelar' (Lab)"
                className="p-2 rounded-xl border border-cyan-400/40 bg-cyan-500/15 text-cyan-200 hover:bg-cyan-500/25 cursor-pointer"
              >
                <RotateCcw className="w-4 h-4" />
              </button>
            )}

            {onDelete && (
              <button
                type="button"
                onClick={() => onDelete(capsule.id)}
                title="Excluir cápsula"
                className="p-2 rounded-xl border border-zinc-800 text-zinc-400 hover:text-rose-300 hover:border-rose-500/40 cursor-pointer"
              >
                <Trash2 className="w-4 h-4" />
              </button>
            )}

            <button
              type="button"
              onClick={onClose}
              className="p-1.5 rounded-xl text-zinc-400 hover:text-white hover:bg-zinc-800 transition cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Conteúdo Resumido Scrollável */}
        <div className="flex-1 overflow-y-auto p-4 sm:p-6 flex flex-col gap-4">
          {/* Grade dos 5 Atributos Comparados */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
            {/* 1. Minha Nota */}
            <div className="rounded-2xl border border-emerald-400/30 bg-emerald-950/15 p-3.5 flex flex-col gap-2">
              <div className="flex items-center justify-between text-[10px] font-black uppercase tracking-wider text-emerald-300">
                <span>⭐ Minha Nota</span>
                <span className="font-mono">{userJudge.score}%</span>
              </div>
              <div className="flex items-center justify-between font-mono text-sm">
                <div>
                  <div className="text-[9px] text-fuchsia-300 uppercase font-sans font-bold">Passado</div>
                  <div className="text-lg font-black text-white">
                    {Number(userJudge.predicted).toFixed(2)}
                  </div>
                </div>
                <span className="text-zinc-500 font-black">➔</span>
                <div className="text-right">
                  <div className="text-[9px] text-emerald-300 uppercase font-sans font-bold">Real</div>
                  <div className="text-lg font-black text-white">
                    {Number(userJudge.real).toFixed(2)}
                  </div>
                </div>
              </div>
              <div
                className={`text-[11px] font-mono font-bold ${
                  Number(userJudge.signedDelta) >= 0 ? 'text-cyan-300' : 'text-rose-300'
                }`}
              >
                Diferença: {Number(userJudge.signedDelta) >= 0 ? '+' : ''}
                {Number(userJudge.signedDelta).toFixed(2)} pts
              </div>
            </div>

            {/* 2. Média Crítica */}
            <div className="rounded-2xl border border-sky-400/30 bg-sky-950/15 p-3.5 flex flex-col gap-2">
              <div className="flex items-center justify-between text-[10px] font-black uppercase tracking-wider text-sky-300">
                <span>🍅 Crítica</span>
                <span className="font-mono">{critics.active ? `${critics.score}%` : '—'}</span>
              </div>
              <div className="flex items-center justify-between font-mono text-sm">
                <div>
                  <div className="text-[9px] text-fuchsia-300 uppercase font-sans font-bold">Passado</div>
                  <div className="text-lg font-black text-white">
                    {critics.predictedAvg != null ? `${critics.predictedAvg}%` : '—'}
                  </div>
                  {predCriticCat && (
                    <div className="text-[9.5px] font-sans text-zinc-400 truncate max-w-[115px]">
                      {predCriticCat.icon} {predCriticCat.label}
                    </div>
                  )}
                </div>
                <span className="text-zinc-500 font-black">➔</span>
                <div className="text-right">
                  <div className="text-[9px] text-sky-300 uppercase font-sans font-bold">Real</div>
                  <div className="text-lg font-black text-white">
                    {critics.active ? `${critics.realAvg}%` : 'Sem notas'}
                  </div>
                  {realCriticCat && (
                    <div className="text-[9.5px] font-sans text-zinc-400 truncate max-w-[115px]">
                      {realCriticCat.icon} {realCriticCat.label}
                    </div>
                  )}
                </div>
              </div>
              {critics.breakdown && (
                <div className="text-[10px] font-mono text-zinc-400 flex items-center justify-between border-t border-white/10 pt-1.5">
                  <span>IMDb {critics.breakdown.imdbRating ?? '—'}</span>
                  <span>Meta {critics.breakdown.metacriticScore ?? '—'}</span>
                  <span>
                    Rotten{' '}
                    {critics.breakdown.rottenTomatoesScore != null
                      ? `${critics.breakdown.rottenTomatoesScore}%`
                      : '—'}
                  </span>
                </div>
              )}
            </div>

            {/* 3. Telona & Marcos */}
            <div className="rounded-2xl border border-purple-400/30 bg-purple-950/15 p-3.5 flex flex-col justify-between gap-2.5 sm:col-span-2 lg:col-span-1">
              <div className="flex items-center justify-between text-[10px] font-black uppercase tracking-wider text-purple-300">
                <span className="inline-flex items-center gap-1">
                  <Ticket className="w-3.5 h-3.5" /> Sessão &amp; Marcos
                </span>
                <span className="font-mono">
                  {duel.cinema.hit ? '✅ Sessão' : '❌ Sessão'}
                </span>
              </div>

              <div className="grid grid-cols-2 gap-2 text-[11px]">
                <div className="rounded-xl bg-black/50 border border-white/10 px-2.5 py-1.5">
                  <div className="text-[9px] text-zinc-400 uppercase font-bold">Chute Sessão</div>
                  <div className="font-bold text-white truncate">
                    {duel.cinema.predicted ? '🍿 Cinema' : '📺 Outro'}
                  </div>
                </div>
                <div className="rounded-xl bg-black/50 border border-white/10 px-2.5 py-1.5">
                  <div className="text-[9px] text-zinc-400 uppercase font-bold">Onde Viu</div>
                  <div className="font-bold text-white truncate">
                    {duel.cinema.real ? '🍿 Cinema' : real.platform || 'Outro'}
                  </div>
                </div>
              </div>

              <div className="flex items-center justify-between text-[11px] font-mono rounded-xl bg-black/50 border border-white/10 px-2.5 py-1.5">
                <span className="text-zinc-300 inline-flex items-center gap-1">
                  <Trophy className="w-3.5 h-3.5 text-amber-300" />
                  Troféus: {duel.milestones.predictedTrophies}➔{duel.milestones.realTrophies}
                </span>
                <span className="text-zinc-300">
                  🌟 Álbum: {duel.milestones.predictedAlbum}➔{duel.milestones.realAlbum}
                </span>
              </div>
            </div>
          </div>

          {/* 4. Tags Pessoais */}
          <div className="rounded-2xl border border-amber-400/25 bg-black/45 p-3.5 flex flex-col gap-2">
            <div className="flex items-center justify-between text-[10px] font-black uppercase tracking-wider text-amber-300">
              <span className="inline-flex items-center gap-1.5">
                <Tag className="w-3.5 h-3.5" /> Tags Pessoais ({duel.tags.hits.length} acerto(s))
              </span>
              <span className="font-mono">{duel.tags.score}%</span>
            </div>
            <div className="flex flex-wrap gap-1.5">
              {PERSONAL_CAPSULE_TAGS_META.map((t) => {
                const isPred = duel.tags.predicted.includes(t.name);
                const isReal = duel.tags.real.includes(t.name);
                if (!isPred && !isReal) return null;
                const cls =
                  isPred && isReal
                    ? 'border-emerald-400/60 bg-emerald-500/20 text-emerald-100'
                    : isReal
                      ? 'border-cyan-400/50 bg-cyan-500/15 text-cyan-100'
                      : 'border-rose-400/45 bg-rose-500/15 text-rose-200 line-through opacity-75';
                return (
                  <span
                    key={t.name}
                    className={`px-2.5 py-1 rounded-lg border text-[11px] font-bold inline-flex items-center gap-1 ${cls}`}
                  >
                    <span>{t.icon}</span>
                    <span>{t.name}</span>
                    {isPred && isReal && <span>✓</span>}
                  </span>
                );
              })}
              {duel.tags.predicted.length === 0 && duel.tags.real.length === 0 && (
                <span className="text-xs text-zinc-500">Nenhuma tag pessoal marcada.</span>
              )}
            </div>
          </div>

          {/* Pontes do Tempo (Cronologia sem pontos) */}
          {(bridge || sealBridge) && (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
              {bridge && (
                <div className="rounded-2xl border border-cyan-400/25 bg-cyan-950/15 px-3.5 py-2.5 flex flex-col gap-1">
                  <div className="flex items-center justify-between text-[10px] font-black uppercase text-cyan-300">
                    <span>🎬 Lançamento ➔ Sessão</span>
                    <span className="font-mono">{bridge.diffText}</span>
                  </div>
                  <div className="text-xs font-bold text-white">
                    {bridge.releaseLabel} ➔ {bridge.watchedLabel}
                  </div>
                  <div className="text-[11px] text-cyan-100/80 italic">
                    {bridge.icon} {bridge.phrase}
                  </div>
                </div>
              )}
              {sealBridge && (
                <div className="rounded-2xl border border-purple-400/25 bg-purple-950/15 px-3.5 py-2.5 flex flex-col gap-1">
                  <div className="flex items-center justify-between text-[10px] font-black uppercase text-purple-300">
                    <span>🔮 Selo ➔ Sessão</span>
                    <span className="font-mono">{sealBridge.diffText}</span>
                  </div>
                  <div className="text-xs font-bold text-white">
                    {sealBridge.sealedLabel} ➔ {sealBridge.watchedLabel}
                  </div>
                  <div className="text-[11px] text-purple-100/80 italic">
                    {sealBridge.icon} {sealBridge.phrase}
                  </div>
                </div>
              )}
            </div>
          )}

          {/* Bilhete do Passado + Resposta do Futuro */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            <div className="rounded-2xl border border-dashed border-amber-300/40 bg-amber-950/15 p-3.5 flex flex-col gap-1.5">
              <div className="text-[10px] font-black uppercase tracking-widest text-amber-300 flex items-center gap-1.5">
                <LockOpen className="w-3.5 h-3.5" />
                <span>✉️ Bilhete do Eu do Passado</span>
              </div>
              <p className="text-xs sm:text-sm text-zinc-100 italic leading-relaxed">
                {pred.noteToFuture
                  ? `“${pred.noteToFuture}”`
                  : 'Você não deixou nenhum recado escrito nesta cápsula.'}
              </p>
            </div>

            <form
              onSubmit={handleSaveReply}
              className="rounded-2xl border border-cyan-400/35 bg-cyan-950/15 p-3.5 flex flex-col gap-2"
            >
              <div className="flex items-center justify-between gap-2">
                <span className="text-[10px] font-black uppercase tracking-widest text-cyan-300 inline-flex items-center gap-1.5">
                  <span>💬 Resposta do Eu do Futuro</span>
                  {savedReply && (
                    <span className="px-2 py-0.5 rounded-full bg-emerald-500/20 border border-emerald-400/40 text-[9.5px] font-bold text-emerald-200 inline-flex items-center gap-1">
                      <CheckCircle2 className="w-3 h-3" />
                      <span>Registrada</span>
                    </span>
                  )}
                </span>
              </div>

              <textarea
                value={replyDraft}
                onChange={(e) => {
                  setReplyDraft(e.target.value);
                  setReplyNotice('');
                  setReplyError('');
                }}
                rows={2}
                maxLength={1200}
                placeholder="Escreva aqui o que você sentiu ao assistir o filme de verdade..."
                className="w-full rounded-xl bg-black/75 border border-white/15 focus:border-cyan-400/60 focus:outline-none px-3 py-2 text-xs sm:text-sm text-zinc-100 placeholder:text-zinc-500 resize-y"
              />

              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="text-[10.5px] flex items-center gap-2">
                  <span className="font-mono text-zinc-500">{replyDraft.length}/1200</span>
                  {replyNotice && <span className="text-emerald-300 font-bold">{replyNotice}</span>}
                  {replyError && <span className="text-rose-300 font-bold">{replyError}</span>}
                  {!replyNotice && !replyError && savedRepliedAt && (
                    <span className="text-zinc-400">
                      Salvo em {new Date(savedRepliedAt).toLocaleDateString('pt-BR')}
                    </span>
                  )}
                </div>

                <button
                  type="submit"
                  disabled={replySaving || replyDraft.trim() === savedReply.trim()}
                  className="px-3 py-1.5 rounded-xl bg-gradient-to-r from-cyan-500 to-emerald-500 hover:brightness-110 disabled:opacity-45 disabled:cursor-not-allowed text-slate-950 text-[10.5px] font-black uppercase tracking-wider inline-flex items-center gap-1.5 cursor-pointer shadow"
                >
                  <Send className="w-3 h-3" />
                  <span>{replySaving ? 'Salvando...' : 'Salvar Resposta'}</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      </div>
    </div>
  );
}
