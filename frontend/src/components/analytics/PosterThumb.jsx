import React from 'react';
import { Film } from 'lucide-react';
import { resolvePosterUrl } from '../../utils/analyticsEngine';

/**
 * Miniatura padrão de pôster com fallback visual para cards e tabelas analíticas.
 */
export default function PosterThumb({ url, title, className = 'w-12 h-16 rounded-lg' }) {
  const resolved = resolvePosterUrl(url);
  if (!resolved) {
    return (
      <div
        className={`${className} bg-zinc-900 border border-zinc-800 flex items-center justify-center shrink-0`}
      >
        <Film className="w-4 h-4 text-zinc-600" />
      </div>
    );
  }
  return (
    <img
      src={resolved}
      alt={title || 'Pôster'}
      loading="lazy"
      className={`${className} object-cover border border-white/15 shrink-0 bg-zinc-900`}
    />
  );
}
