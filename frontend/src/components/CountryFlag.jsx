import React, { useState } from 'react';
import { resolveCountryFlag } from '../utils/countryFlags';

/**
 * Renderiza a bandeira oficial via FlagCDN ou o emblema de fallback quando indisponível.
 */
export default function CountryFlag({
  country,
  size = 'w20',
  imgClassName = 'w-4 h-2.5 object-cover rounded-sm shrink-0',
  fallbackClassName = 'text-[9px] leading-none shrink-0',
  title,
  fallbackRenderer,
}) {
  const meta = resolveCountryFlag(country, size);
  const [failedUrl, setFailedUrl] = useState(null);
  const showImage = Boolean(meta.flagUrl && failedUrl !== meta.flagUrl);

  if (showImage) {
    return (
      <img
        src={meta.flagUrl}
        alt={meta.name}
        title={title ?? meta.name}
        className={imgClassName}
        onError={() => setFailedUrl(meta.flagUrl)}
      />
    );
  }

  if (typeof fallbackRenderer === 'function') {
    return fallbackRenderer(meta);
  }

  return (
    <span className={fallbackClassName} title={title ?? meta.name}>
      {meta.fallbackIcon}
    </span>
  );
}
