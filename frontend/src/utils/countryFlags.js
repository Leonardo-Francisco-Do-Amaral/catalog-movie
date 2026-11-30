import { UN_COUNTRIES_195, HISTORICAL_TERRITORIES } from '../data/unCountries195';
import { resolveValidIsoFlagCode } from '../data/countryRarityTiers';

// Códigos CLDR históricos/reservados que não devem sobrescrever códigos ISO ativos do FlagCDN
const EXCLUDED_CLDR_REGION_CODES = new Set([
  'su', 'dd', 'yu', 'cs', 'an', 'xg', 'xc',
  'bu', 'dy', 'fx', 'hv', 'nh', 'pz', 'rh', 'tp', 'uk', 'vd', 'yd', 'zr',
  'ez', 'qo', 'xa', 'xb', 'zz', 'ac', 'cp', 'dg', 'ea', 'ic', 'ta'
]);

const EXTRA_COUNTRY_ALIASES = [
  ['tchequia', 'cz'],
  ['chequia', 'cz'],
  ['republica tcheca', 'cz'],
  ['suazilandia', 'sz'],
  ['bosnia', 'ba'],
  ['emirados arabes', 'ae'],
  ['cidade do vaticano', 'va'],
  ['barein', 'bh'],
  ['mianmar (birmania)', 'mm'],
  ['myanmar (burma)', 'mm'],
  ['birmania', 'mm'],
  ['territorios palestinos', 'ps'],
  ['palestinian territories', 'ps'],
  ['tadjiquistao', 'tj'],
  ['burquina faso', 'bf'],
  ['republica do congo', 'cg'],
  ['congo - brazzaville', 'cg'],
  ['congo-brazzaville', 'cg'],
  ['congo - kinshasa', 'cd'],
  ['congo-kinshasa', 'cd'],
  ['rd congo', 'cd'],
  ['quiribati', 'ki'],
  ['benin', 'bj'],
  ['coreia', 'kr'],
  ['gra-bretanha', 'gb'],
  ['escocia', 'gb'],
  ['pais de gales', 'gb'],
  ['irlanda do norte', 'gb'],
  ['antigua & barbuda', 'ag'],
  ['st. kitts & nevis', 'kn'],
  ['st. vincent & grenadines', 'vc'],
  ['trinidad & tobago', 'tt'],
  ['bosnia & herzegovina', 'ba'],
  ['cote d’ivoire', 'ci'],
  ["cote d'ivoire", 'ci'],
  ['sao tome & principe', 'st'],
  ['e.u.a.', 'us'],
  ['u.s.a.', 'us'],
  ['u.s.', 'us'],
  ['u.k.', 'gb'],
];

/**
 * Extrai o texto bruto do país (string ou objeto `{ name }`).
 */
export function extractCountryName(countryInput) {
  if (!countryInput) return '';
  if (typeof countryInput === 'object') {
    return String(countryInput.name || '').trim();
  }
  return String(countryInput).trim();
}

/**
 * Normaliza nomes/códigos de países removendo acentos, espaços extras e caixa alta.
 */
export function normalizeCountryKey(countryInput) {
  return extractCountryName(countryInput)
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .trim()
    .toLowerCase();
}

const TMDB_LEGACY_CODE_TO_TERRITORY = {
  xg: 'hist_dd',
  dd: 'hist_dd',
  xc: 'hist_cs',
  su: 'hist_su',
  yu: 'hist_yu',
  cs: 'hist_scg',
  an: 'hist_an',
  uk: 'gb',
};

const COUNTRY_FLAG_MAP = new Map();
const TERRITORY_BY_CODE = new Map();
const TERRITORY_BY_FLAG_CODE = new Map();

function registerCountryEntry(rawKey, flagCode, badgeIcon = null, territoryCode = null) {
  const key = normalizeCountryKey(rawKey);
  if (!key || COUNTRY_FLAG_MAP.has(key)) return;
  COUNTRY_FLAG_MAP.set(key, {
    territoryCode: territoryCode || flagCode || null,
    flagCode: flagCode || null,
    badgeIcon: badgeIcon || null,
  });
}

for (const entry of [...UN_COUNTRIES_195, ...HISTORICAL_TERRITORIES]) {
  const territoryCode = String(entry.code || '').toLowerCase() || null;
  const validCode = resolveValidIsoFlagCode(entry.flagCode, entry.code) || null;
  const fallbackIcon = entry.badgeIcon || (!validCode ? (entry.code === 'hist_su' ? '☭' : '⏳') : null);

  if (territoryCode) {
    const meta = { territoryCode, flagCode: validCode, badgeIcon: fallbackIcon };
    if (!TERRITORY_BY_CODE.has(territoryCode)) {
      TERRITORY_BY_CODE.set(territoryCode, meta);
    }
    if (validCode && !territoryCode.startsWith('hist_') && !TERRITORY_BY_FLAG_CODE.has(validCode)) {
      TERRITORY_BY_FLAG_CODE.set(validCode, meta);
    }
  }

  registerCountryEntry(entry.name, validCode, fallbackIcon, territoryCode);
  if (Array.isArray(entry.aliases)) {
    for (const alias of entry.aliases) {
      registerCountryEntry(alias, validCode, fallbackIcon, territoryCode);
    }
  }
  if (/^[a-z]{2}$/i.test(entry.code || '')) {
    registerCountryEntry(entry.code, validCode, fallbackIcon, territoryCode);
  }
}

for (const [alias, isoCode] of EXTRA_COUNTRY_ALIASES) {
  registerCountryEntry(alias, isoCode, null, isoCode);
}

// Complemento automático via Intl.DisplayNames para territórios ISO extras (ex: Guiana Francesa, Mayotte, Ilhas Cayman)
if (typeof Intl !== 'undefined' && typeof Intl.DisplayNames === 'function') {
  try {
    const ptRegions = new Intl.DisplayNames(['pt-BR'], { type: 'region' });
    const enRegions = new Intl.DisplayNames(['en'], { type: 'region' });

    for (let a = 65; a <= 90; a++) {
      for (let b = 65; b <= 90; b++) {
        const upper = String.fromCharCode(a, b);
        const lower = upper.toLowerCase();
        if (EXCLUDED_CLDR_REGION_CODES.has(lower)) continue;

        const ptName = ptRegions.of(upper);
        const enName = enRegions.of(upper);
        if (ptName && ptName !== upper) {
          registerCountryEntry(lower, lower, null, lower);
          registerCountryEntry(ptName, lower, null, lower);
        }
        if (enName && enName !== upper) {
          registerCountryEntry(enName, lower, null, lower);
        }
      }
    }
  } catch {
    // Fallback silencioso caso o runtime não suporte Intl.DisplayNames('region')
  }
}

function resolveCodeIdentity(codeInput) {
  const clean = String(codeInput || '').trim().toLowerCase();
  if (!clean) return null;

  const mappedCode = TMDB_LEGACY_CODE_TO_TERRITORY[clean] || clean;
  if (TERRITORY_BY_CODE.has(mappedCode)) {
    return TERRITORY_BY_CODE.get(mappedCode);
  }
  if (TERRITORY_BY_FLAG_CODE.has(mappedCode)) {
    return TERRITORY_BY_FLAG_CODE.get(mappedCode);
  }
  if (/^[a-z]{2}$/.test(mappedCode) && !EXCLUDED_CLDR_REGION_CODES.has(mappedCode)) {
    return { territoryCode: mappedCode, flagCode: mappedCode, badgeIcon: null };
  }
  return null;
}

function resolveCountryIdentity(countryInput) {
  const name = extractCountryName(countryInput);
  const key = normalizeCountryKey(name);
  if (!key || key === 'desconhecido') {
    return { key: key || '', territoryCode: null, flagCode: null, isUnknown: true };
  }
  const byName = COUNTRY_FLAG_MAP.get(key);
  if (byName) {
    return {
      key,
      territoryCode: byName.territoryCode || null,
      flagCode: byName.flagCode || null,
      isUnknown: false,
    };
  }
  const byCode = resolveCodeIdentity(key);
  return {
    key,
    territoryCode: byCode?.territoryCode || null,
    flagCode: byCode?.flagCode || null,
    isUnknown: false,
  };
}

function addPriorityIdentity(exactMap, fallbackMap, identity, rank) {
  if (!identity) return;
  if (identity.territoryCode && !exactMap.has(identity.territoryCode)) {
    exactMap.set(identity.territoryCode, rank);
  }
  if (identity.flagCode && !fallbackMap.has(identity.flagCode)) {
    fallbackMap.set(identity.flagCode, rank);
  }
}

/**
 * Ordena os países de um filme priorizando a origem manual do Desafio 195 Países
 * e a ordem original de produção do TMDB/OMDb, mantendo "Desconhecido" por último.
 */
export function sortMovieCountries(movie) {
  const raw = movie?.countries;
  const list = Array.isArray(raw) ? raw : typeof raw === 'string' ? [raw] : [];
  if (list.length <= 1) return list;

  const seenKeys = new Set();
  const uniqueCountries = [];
  for (const item of list) {
    const name = extractCountryName(item);
    const key = normalizeCountryKey(name);
    if (!key || seenKeys.has(key)) continue;
    seenKeys.add(key);
    uniqueCountries.push(item);
  }
  if (uniqueCountries.length <= 1) return uniqueCountries;

  const exactPriority = new Map();
  const fallbackPriority = new Map();

  addPriorityIdentity(exactPriority, fallbackPriority, resolveCodeIdentity(movie?.manual_origin_code), 0);
  addPriorityIdentity(exactPriority, fallbackPriority, resolveCodeIdentity(movie?.manual_pick_code), 1);

  const tmdbCountries = movie?.raw_api_data?.tmdb?.production_countries;
  if (Array.isArray(tmdbCountries)) {
    tmdbCountries.forEach((entry, idx) => {
      const identity =
        resolveCodeIdentity(entry?.iso_3166_1) ||
        resolveCountryIdentity(entry?.name);
      addPriorityIdentity(exactPriority, fallbackPriority, identity, 2 + idx);
    });
  }

  const omdbCountryStr = movie?.raw_api_data?.omdb?.Country;
  if (typeof omdbCountryStr === 'string' && omdbCountryStr.trim() && omdbCountryStr.trim() !== 'N/A') {
    omdbCountryStr
      .split(',')
      .map((part) => part.trim())
      .filter(Boolean)
      .forEach((countryToken, idx) => {
        const identity = resolveCountryIdentity(countryToken);
        if (!identity.isUnknown) {
          addPriorityIdentity(exactPriority, fallbackPriority, identity, 1000 + idx);
        }
      });
  }

  return uniqueCountries
    .map((country, index) => {
      const id = resolveCountryIdentity(country);
      let rank = 2000 + index;

      if (id.isUnknown) {
        rank = Number.MAX_SAFE_INTEGER;
      } else if (id.territoryCode && exactPriority.has(id.territoryCode)) {
        rank = exactPriority.get(id.territoryCode);
      } else if (id.flagCode && fallbackPriority.has(id.flagCode)) {
        rank = fallbackPriority.get(id.flagCode) + 0.5;
      }

      return { country, rank, index };
    })
    .sort((a, b) => (a.rank !== b.rank ? a.rank - b.rank : a.index - b.index))
    .map((entry) => entry.country);
}

/**
 * Resolve código ISO-2, URL do FlagCDN e ícone de fallback para qualquer nome/código de país.
 */
export function resolveCountryFlag(countryInput, size = 'w20') {
  const name = extractCountryName(countryInput);
  const key = normalizeCountryKey(name);

  if (!key || key === 'desconhecido') {
    return {
      name: name || 'Desconhecido',
      flagCode: null,
      flagUrl: null,
      fallbackIcon: '🌐',
      isUnknown: true,
    };
  }

  const resolved = COUNTRY_FLAG_MAP.get(key);
  if (!resolved) {
    return {
      name,
      flagCode: null,
      flagUrl: null,
      fallbackIcon: '🌐',
      isUnknown: false,
    };
  }

  return {
    name,
    flagCode: resolved.flagCode,
    flagUrl: resolved.flagCode ? `https://flagcdn.com/${size}/${resolved.flagCode}.png` : null,
    fallbackIcon: resolved.badgeIcon || '🌐',
    isUnknown: false,
  };
}

/**
 * Retorna a URL da bandeira no FlagCDN ou null se não aplicável.
 */
export function getCountryFlagUrl(countryInput, size = 'w20') {
  return resolveCountryFlag(countryInput, size).flagUrl;
}
