const TIER_PRIORITY = {
  top1: 0,
  oscar_won: 1,
  top2: 2,
  top3: 3,
  stuck: 4,
  unlocked: 5,
  oscar_nominated: 6,
  album_member: 7,
};

function classifyCastStarEntry(star) {
  const rank = star?.userRanking?.rankInActorFilms || null;
  const oscarStatus = star?.oscarInFilm?.status || null;
  const oscarWon = oscarStatus === 'won';
  const oscarNominated = oscarStatus === 'nominated';
  const personalRank = rank ? Number(rank) : 9999;
  const albumPct = Number(star?.percentage || 0);

  const baseName = String(star?.name || 'Estrela');
  const role = star?.roleLabel ? ` (${star.roleLabel})` : '';
  const extraParts = [];
  if (rank) extraParts.push(`Top #${rank}`);
  if (oscarWon) extraParts.push('Ganhou Oscar neste filme');
  else if (oscarNominated) extraParts.push('Indicado(a) ao Oscar neste filme');
  if (star?.isStuck) extraParts.push('Colada no Álbum');
  else if (star?.isStickerUnlocked) extraParts.push('Liberada no Álbum');
  else extraParts.push(`No Álbum • ${Number(star?.watchedCount || 0)}/${Number(star?.ceiling || 0)}`);

  const tooltip = `${baseName}${role} • ${extraParts.join(' • ')}`;

  const makeEntry = (fields) => ({
    key: String(star.targetStarId || star.starId || baseName),
    name: baseName,
    personalRank,
    albumPct,
    ...fields,
    tooltip,
  });

  if (rank === 1) {
    return makeEntry({
      tier: 'top1',
      priority: TIER_PRIORITY.top1,
      isRgb: true,
      hasGoldRing: oscarWon,
      color: '#38bdf8',
      glow: oscarWon ? '0 0 6px rgba(250, 204, 21, 0.9)' : '0 0 5px rgba(56, 189, 248, 0.65)',
      shortTag: oscarWon ? 'Top #1 • Oscar' : 'Top #1',
    });
  }

  if (oscarWon) {
    return makeEntry({
      tier: 'oscar_won',
      priority: TIER_PRIORITY.oscar_won,
      isRgb: false,
      hasGoldRing: true,
      color: '#fde047',
      glow: '0 0 5px rgba(250, 204, 21, 0.78)',
      shortTag: rank === 2 ? 'Oscar • Top #2' : rank === 3 ? 'Oscar • Top #3' : 'Oscar',
    });
  }

  if (rank === 2) {
    return makeEntry({
      tier: 'top2',
      priority: TIER_PRIORITY.top2,
      isRgb: false,
      hasGoldRing: false,
      color: '#e2e8f0',
      glow: '0 0 4px rgba(226, 232, 240, 0.58)',
      shortTag: 'Top #2',
    });
  }

  if (rank === 3) {
    return makeEntry({
      tier: 'top3',
      priority: TIER_PRIORITY.top3,
      isRgb: false,
      hasGoldRing: false,
      color: '#e08b49',
      glow: '0 0 4px rgba(224, 139, 73, 0.58)',
      shortTag: 'Top #3',
    });
  }

  if (star?.isStuck) {
    return makeEntry({
      tier: 'stuck',
      priority: TIER_PRIORITY.stuck,
      isRgb: false,
      hasGoldRing: oscarNominated,
      color: '#34d399',
      glow: '0 0 4px rgba(52, 211, 153, 0.5)',
      shortTag: 'Colada',
    });
  }

  if (star?.isStickerUnlocked) {
    return makeEntry({
      tier: 'unlocked',
      priority: TIER_PRIORITY.unlocked,
      isRgb: false,
      hasGoldRing: oscarNominated,
      color: '#f59e0b',
      glow: '0 0 4px rgba(245, 158, 11, 0.5)',
      shortTag: 'Liberada',
    });
  }

  if (oscarNominated) {
    return makeEntry({
      tier: 'oscar_nominated',
      priority: TIER_PRIORITY.oscar_nominated,
      isRgb: false,
      hasGoldRing: false,
      color: '#fcd34d',
      glow: '0 0 4px rgba(252, 211, 77, 0.45)',
      shortTag: 'Indic. Oscar',
    });
  }

  return makeEntry({
    tier: 'album_member',
    priority: TIER_PRIORITY.album_member,
    isRgb: false,
    hasGoldRing: false,
    color: '#9ca3af',
    glow: null,
    shortTag: 'Bloqueada',
  });
}

/**
 * Consolida as estrelas do elenco (Álbum da Fama) e Oscars gerais do item assistido.
 */
export function buildShelfCastAndOscarSummary(item) {
  if (!item || item.anyCapsuleLocked) {
    return { castStars: [], oscarWins: 0, oscarNominations: 0 };
  }

  const films = Array.isArray(item.films) ? item.films : [];
  const sourceFilms = item.isBoxSet
    ? films.filter((f) => !f.capsuleLocked && f.watched)
    : films.filter((f) => !f.capsuleLocked);

  let oscarWins = 0;
  let oscarNominations = 0;
  const bestByStar = new Map();

  for (const film of sourceFilms) {
    oscarWins += Number(film?.oscarWins || 0);
    oscarNominations += Number(film?.oscarNominations || 0);

    const dossier = Array.isArray(film?.albumDossier) ? film.albumDossier : [];
    for (let idx = 0; idx < dossier.length; idx += 1) {
      const classified = classifyCastStarEntry(dossier[idx]);
      classified.orderIdx = idx;
      const prev = bestByStar.get(classified.key);
      if (!prev || classified.priority < prev.priority) {
        bestByStar.set(classified.key, classified);
      }
    }
  }

  const castStars = Array.from(bestByStar.values()).sort((a, b) => {
    if (a.priority !== b.priority) return a.priority - b.priority;
    if (a.personalRank !== b.personalRank) return a.personalRank - b.personalRank;
    if (a.albumPct !== b.albumPct) return b.albumPct - a.albumPct;
    return (a.orderIdx ?? 0) - (b.orderIdx ?? 0);
  });

  return { castStars, oscarWins, oscarNominations };
}
