import React, { useEffect, useState } from 'react';
import { Disc3, PackageOpen, X } from 'lucide-react';
import { resolveBackendAssetUrl } from '../../utils/apiConfig';
import { SHELF_MEDIA_FORMATS } from './shelfMediaFormats';

export const SHELF_PENDING_OPEN_STORAGE_KEY = 'cine_physical_shelf_open_case_v1';

/**
 * Portal flutuante global exibido quando um filme cadastrado no catálogo existe na Estante Física:
 * avisa que o filme está na estante e leva o usuário direto para "Abrir Caixinha" para guardar o disco.
 */
export default function PhysicalShelfMatchedToast({ onOpenShelfCase = () => {} }) {
  const [matchedInfo, setMatchedInfo] = useState(null);
  const [harlequinVisible, setHarlequinVisible] = useState(false);

  useEffect(() => {
    const onHarlequinVis = (ev) => {
      setHarlequinVisible(Boolean(ev?.detail?.visible));
    };
    window.addEventListener('cine-harlequin-popup-visibility', onHarlequinVis);
    return () => window.removeEventListener('cine-harlequin-popup-visibility', onHarlequinVis);
  }, []);

  useEffect(() => {
    const handleSync = (event) => {
      const detail = event?.detail;
      if (!detail) return;
      if (detail.matched?.primary) {
        setMatchedInfo(detail.matched);
        return;
      }
      if (detail.completedItemId) {
        setMatchedInfo((prev) =>
          prev?.primary?.itemId === detail.completedItemId ? null : prev
        );
      }
      if (typeof detail.pendingCount === 'number' && detail.pendingCount === 0) {
        setMatchedInfo(null);
      }
    };

    window.addEventListener('cine-physical-shelf-sync', handleSync);
    return () => window.removeEventListener('cine-physical-shelf-sync', handleSync);
  }, []);

  if (!matchedInfo?.primary) return null;

  const primary = matchedInfo.primary;
  const fmtMeta =
    SHELF_MEDIA_FORMATS.find((f) => f.id === primary.category) || SHELF_MEDIA_FORMATS[0];
  const posterUrl = resolveBackendAssetUrl(primary.posterUrl);
  const extraCount = Math.max(0, Number(matchedInfo.count || 1) - 1);

  const handleOpenBox = () => {
    const req = {
      itemId: primary.itemId,
      tmdbId: primary.tmdbId || null,
      mode: 'tray',
    };
    try {
      window.sessionStorage.setItem(SHELF_PENDING_OPEN_STORAGE_KEY, JSON.stringify(req));
    } catch {
      // ignore sessionStorage error
    }
    setMatchedInfo(null);
    onOpenShelfCase(req);
    if (typeof window !== 'undefined') {
      window.dispatchEvent(new CustomEvent('cine-physical-shelf-open-case', { detail: req }));
    }
  };

  return (
    <div
      className={`fixed left-5 sm:left-6 z-[94] w-[calc(100vw-2.5rem)] max-w-sm rounded-2xl border-2 border-sky-400/75 bg-gradient-to-br from-[#081b2e] via-zinc-950 to-black p-3.5 shadow-[0_20px_60px_rgba(14,165,233,0.42)] flex items-center gap-3.5 duel-slide-right transition-all duration-300 ${
        harlequinVisible ? 'bottom-[178px] sm:bottom-[190px]' : 'bottom-5'
      }`}
    >
      {/* Mini Disco Ótico Girando */}
      <div className="relative w-14 h-14 shrink-0 flex items-center justify-center">
        <div
          className="relative w-14 h-14 rounded-full overflow-hidden border-2 border-sky-300/80 shadow-[0_0_20px_rgba(56,189,248,0.5)]"
          style={{ animation: 'vinylLpSpin 5s linear infinite' }}
        >
          {posterUrl ? (
            <img src={posterUrl} alt={primary.displayTitle} className="w-full h-full object-cover" />
          ) : (
            <div className="w-full h-full bg-zinc-900 flex items-center justify-center">
              <Disc3 className="w-6 h-6 text-sky-300" />
            </div>
          )}
          <div
            className="absolute inset-0 pointer-events-none"
            style={{
              background:
                'conic-gradient(from 40deg, rgba(255,255,255,0.28), transparent 22%, rgba(56,189,248,0.25) 45%, transparent 68%, rgba(255,255,255,0.22) 85%, transparent)',
            }}
          />
          <div className="absolute inset-0 m-auto w-4 h-4 rounded-full bg-zinc-950/85 border-2 border-white/40" />
        </div>
      </div>

      <div className="min-w-0 flex-1 flex flex-col gap-1.5">
        <div className="flex items-start justify-between gap-2">
          <div className="min-w-0">
            <span className="text-[9.5px] font-black uppercase tracking-widest text-sky-300 block">
              💿 Foi para a Bandeja! ({fmtMeta.shortLabel})
            </span>
            <h4 className="text-sm font-black text-white truncate">
              {primary.displayTitle}
              {extraCount > 0 ? ` (+${extraCount})` : ''}
            </h4>
            <p className="text-[10px] text-zinc-400">
              Assistiu na vida real? Vá até a bandeja retirar o CD e guardá-lo no estojo.
            </p>
          </div>
          <button
            type="button"
            onClick={() => setMatchedInfo(null)}
            title="Fechar aviso"
            className="p-1 rounded-lg text-zinc-400 hover:text-white hover:bg-white/10 cursor-pointer shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <button
          type="button"
          onClick={handleOpenBox}
          className="w-full px-3 py-2 rounded-xl bg-gradient-to-r from-sky-400 via-cyan-400 to-amber-300 hover:brightness-110 text-slate-950 text-xs font-black uppercase tracking-wider inline-flex items-center justify-center gap-1.5 cursor-pointer shadow-[0_0_20px_rgba(56,189,248,0.45)]"
        >
          <PackageOpen className="w-3.5 h-3.5" />
          <span>Ir p/ Bandeja &amp; Retirar</span>
        </button>
      </div>
    </div>
  );
}
