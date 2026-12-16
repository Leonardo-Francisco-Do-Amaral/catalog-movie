import React, { Suspense, useEffect, useState } from 'react';
import axios from 'axios';
import { Sparkles, X } from 'lucide-react';
import { API_BASE_URL, resolveBackendAssetUrl } from '../../utils/apiConfig';
import SealedVaultLockVisual from './SealedVaultLockVisual';

const FutureCapsuleDuelModal = React.lazy(() => import('./FutureCapsuleDuelModal'));

/**
 * Portal flutuante global exibido quando um filme recém-cadastrado no catálogo
 * dá match com uma Cápsula do Futuro lacrada: oferece o botão "Romper o Selo"
 * diretamente na tela e inicia o ritual frontal + duelo valor por valor.
 */
export default function FutureCapsuleMatchedToast() {
  const [matchedCapsule, setMatchedCapsule] = useState(null);
  const [revealing, setRevealing] = useState(false);
  const [duelState, setDuelState] = useState({
    open: false,
    capsule: null,
    newlyClaimedBelts: [],
  });

  useEffect(() => {
    const handleSync = (event) => {
      const detail = event?.detail;
      if (!detail) return;
      if (detail.id && detail.status === 'ready_to_reveal') {
        setMatchedCapsule(detail);
        return;
      }
      if (detail.revealedCapsuleId) {
        setMatchedCapsule((prev) =>
          prev && Number(prev.id) === Number(detail.revealedCapsuleId) ? null : prev
        );
      } else if (typeof detail.readyCount === 'number' && detail.readyCount === 0) {
        setMatchedCapsule(null);
      }
    };

    window.addEventListener('cine-future-capsules-sync', handleSync);
    return () => window.removeEventListener('cine-future-capsules-sync', handleSync);
  }, []);

  const handleBreakSeal = async () => {
    if (!matchedCapsule?.id || revealing) return;
    setRevealing(true);
    try {
      const res = await axios.post(`${API_BASE_URL}/future-capsules/${matchedCapsule.id}/reveal`);
      if (res.data?.success && res.data?.data) {
        const { capsule, newlyClaimedBelts = [], dashboard: nextDash } = res.data.data;
        setMatchedCapsule(null);
        setDuelState({
          open: true,
          capsule,
          newlyClaimedBelts,
        });
        window.dispatchEvent(
          new CustomEvent('cine-future-capsules-sync', {
            detail: {
              readyCount: nextDash?.readyCount,
              revealedCapsuleId: matchedCapsule.id,
            },
          })
        );
      }
    } catch (err) {
      alert(err.response?.data?.error || 'Falha ao romper o selo da cápsula.');
    } finally {
      setRevealing(false);
    }
  };

  return (
    <>
      {matchedCapsule && (
        <div className="fixed bottom-5 right-5 z-[95] w-[calc(100vw-2.5rem)] max-w-sm rounded-2xl border-2 border-fuchsia-400/75 bg-gradient-to-br from-[#1f0a34] via-zinc-950 to-black p-3.5 shadow-[0_20px_60px_rgba(217,70,239,0.45)] flex items-center gap-3.5 duel-slide-right">
          <SealedVaultLockVisual
            posterUrl={resolveBackendAssetUrl(
              matchedCapsule.realSnapshot?.posterUrl || matchedCapsule.posterUrl
            )}
            title={matchedCapsule.title}
            size="sm"
            sealState="ready"
            hideBottomLabel
          />

          <div className="min-w-0 flex-1 flex flex-col gap-1.5">
            <div className="flex items-start justify-between gap-2">
              <div className="min-w-0">
                <span className="text-[9.5px] font-black uppercase tracking-widest text-fuchsia-300 block">
                  🔮 Cápsula Encontrada!
                </span>
                <h4 className="text-sm font-black text-white truncate">{matchedCapsule.title}</h4>
              </div>
              <button
                type="button"
                onClick={() => setMatchedCapsule(null)}
                title="Fechar aviso"
                className="p-1 rounded-lg text-zinc-400 hover:text-white hover:bg-white/10 cursor-pointer shrink-0"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <button
              type="button"
              disabled={revealing}
              onClick={handleBreakSeal}
              className="w-full px-3 py-2 rounded-xl bg-gradient-to-r from-fuchsia-500 via-purple-500 to-amber-500 hover:brightness-110 disabled:opacity-60 text-white text-xs font-black uppercase tracking-wider inline-flex items-center justify-center gap-1.5 cursor-pointer shadow-[0_0_20px_rgba(217,70,239,0.5)]"
            >
              <Sparkles className="w-3.5 h-3.5" />
              <span>{revealing ? 'Rompendo Selo...' : 'Romper o Selo'}</span>
            </button>
          </div>
        </div>
      )}

      {duelState.open && (
        <Suspense fallback={null}>
          <FutureCapsuleDuelModal
            isOpen={duelState.open}
            capsule={duelState.capsule}
            newlyClaimedBelts={duelState.newlyClaimedBelts}
            playSealBreak
            onClose={() =>
              setDuelState({
                open: false,
                capsule: null,
                newlyClaimedBelts: [],
              })
            }
          />
        </Suspense>
      )}
    </>
  );
}
