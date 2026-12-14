// ============================================================================
// Boulevard dos Estúdios — Catálogo de fachadas
// Coordenadas dos "slots" em % relativos à imagem da fachada (medidas em pixels
// na imagem original e convertidas). Para adicionar um novo estúdio basta
// registrar a imagem e as áreas brancas aqui.
// ============================================================================

export const STUDIO_LEVELS = [
  { level: 1, label: 'Bilheteria Tímida', short: 'Nível 1', description: 'Luzes baixas, fachada discreta.' },
  { level: 2, label: 'Letreiro Aceso', short: 'Nível 2', description: 'Neon totalmente aceso e vitrines iluminadas.' },
  { level: 3, label: 'Atmosfera Viva', short: 'Nível 3', description: 'Efeitos atmosféricos temáticos ao redor da fachada.' },
  { level: 4, label: 'Estreia de Gala', short: 'Nível 4', description: 'Holofotes, neon no máximo e selo de estúdio dominado.' },
];

export const STUDIOS = [
  {
    id: 'blumhouse',
    name: 'Blumhouse',
    fullName: 'Blumhouse Productions',
    tagline: 'Pesadelos de baixo orçamento, sustos de alto impacto.',
    image: '/images/blumhouse-facade.png',
    imageWidth: 1100,
    imageHeight: 1259,
    // Nomes de produtora (case-insensitive) e IDs de companhia no TMDB
    matchers: [/blumhouse/i, /\bbh tilt\b/i],
    tmdbCompanyIds: [3172],
    tmdbMatch: 'Blumhouse',
    // Quantidade mínima de filmes assistidos para cada nível (1..4)
    levelThresholds: [0, 4, 8, 15],
    atmosphere: 'horror',
    theme: {
      neon: '#ff2a3d',
      neonHot: '#ff6a4d',
      neonDeep: '#9b0a1a',
      amber: '#ffb347',
      ember: '#7a2a0c',
      glowRgb: '255, 42, 61',
      amberRgb: '255, 170, 80',
    },
    slots: {
      marquee: { left: 22.45, top: 45.19, width: 55.27, height: 8.02 },
      posterLeft: { left: 21.82, top: 70.06, width: 9.73, height: 13.74 },
      posterRight: { left: 68.64, top: 70.06, width: 9.73, height: 13.74 },
      door: { left: 39.73, top: 70.21, width: 20.73, height: 22.4 },
    },
  },
];

export function getStudioLevel(studio, watchedCount) {
  const t = studio?.levelThresholds || [0, 4, 8, 15];
  let level = 1;
  for (let i = 0; i < t.length; i++) if (watchedCount >= t[i]) level = i + 1;
  return Math.min(4, Math.max(1, level));
}

const normalizeName = (s) => String(s || '').trim();

/**
 * Filtra os filmes assistidos (linhas de movie_views) que pertencem ao estúdio.
 * Usa a lista de estúdios do banco (movie.studios) e as production_companies
 * cruas do TMDB (por ID ou nome). Deduplica por filme mantendo a visualização
 * mais recente (a lista já chega ordenada da mais recente para a mais antiga).
 */
export function getStudioMovies(studio, movies) {
  if (!studio || !Array.isArray(movies)) return [];
  const ids = new Set(studio.tmdbCompanyIds || []);
  const byMovie = new Map();
  for (const m of movies) {
    const names = (m.studios || []).map(normalizeName);
    const companies = m.raw_api_data?.tmdb?.production_companies || [];
    const hit =
      names.some((n) => studio.matchers.some((rx) => rx.test(n))) ||
      companies.some(
        (c) => ids.has(Number(c?.id)) || studio.matchers.some((rx) => rx.test(normalizeName(c?.name)))
      );
    if (!hit) continue;
    const key = m.movie_id ?? m.tmdb_id ?? `${m.title}::${m.release_year}`;
    if (!byMovie.has(key)) byMovie.set(key, m);
  }
  return [...byMovie.values()].sort(
    (a, b) => (Number(b.user_rating) || 0) - (Number(a.user_rating) || 0)
  );
}
