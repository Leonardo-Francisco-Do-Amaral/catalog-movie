import { query } from '../config/database';
import { WALK_OF_FAME_STARS, computeWalkXpSplit } from '../data/walkOfFameData';
import { buildWorldChallengePayload } from './worldChallengeService';
import {
  COUNTRY_XP_BY_RARITY,
  getQuickXpSnapshot,
  isMovieCoproduction,
  TROPHY_XP_BY_TIER,
  TROPHY_XP_PER_EXTRA_STAR,
  XP_PER_MOVIE,
} from './xpService';
import {
  ensureRetrospectiveTables,
  getSaoPauloYear,
  readRetrospectiveSnapshot,
  upsertRetrospectiveSnapshot,
} from './retrospectiveLedger';

const TIER_RANK_ORDER: Record<string, number> = {
  platinum: 7,
  adamantium: 7,
  diamond: 7,
  infinite: 6,
  mythic: 5,
  gold: 4,
  epic: 3,
  silver: 2,
  bronze: 1,
};

const TROPHY_CATEGORY_LABELS: Record<string, { label: string; icon: string }> = {
  volta_ao_mundo: { label: 'Volta ao Mundo', icon: '🌍' },
  dna_cinefilo: { label: 'DNA Cinéfilo', icon: '🧬' },
  anatomia_cinema: { label: 'Anatomia do Cinema', icon: '🎬' },
  data_limite: { label: 'Data Limite', icon: '📅' },
  mafia_hollywood: { label: 'A Máfia de Hollywood', icon: '🕴️' },
  tribunal_critica: { label: 'Tribunal da Crítica', icon: '⚖️' },
  ritual_cinefilo: { label: 'O Ritual do Cinéfilo', icon: '🍿' },
};

const DIFFICULTY_RANK_ORDER: Record<string, number> = {
  exotic: 5,
  very_hard: 4,
  hard: 3,
  medium: 2,
  common: 1,
};

const starMetaById = new Map(WALK_OF_FAME_STARS.map((s) => [s.id, s]));

function isInTargetYear(dateVal: unknown, targetYear: number): boolean {
  if (!dateVal) return false;
  const d = dateVal instanceof Date ? dateVal : new Date(String(dateVal));
  if (Number.isNaN(d.getTime())) return false;
  return getSaoPauloYear(d) === targetYear;
}

export async function getRetrospectiveMetaForYear(rawYear: number): Promise<any> {
  const targetYear = Number(rawYear) || getSaoPauloYear(new Date());
  await ensureRetrospectiveTables();

  const [
    worldData,
    movieViewsRes,
    picksRes,
    roundsRes,
    chimerasRes,
    bingosRes,
    packsRes,
    walkAlbumRes,
    walkCacheRes,
    trophiesRes,
    uniCheckpointsRes,
    uniCompletionsRes,
    uniSagasRes,
    uniMegaSagasRes,
    ledgerRes,
    bazaarRowRes,
    existingSnapshot,
    obsRewardsRes,
  ] = await Promise.all([
    buildWorldChallengePayload(),
    query(`
      SELECT mv.id AS view_id, mv.movie_id, mv.year_seen, mv.user_rating,
             m.title, m.poster_url, m.release_year, m.vote_count,
             COALESCE(m.catalog_gold_awarded, 0) AS catalog_gold_awarded,
             m.created_at AS movie_created_at
      FROM movie_views mv
      JOIN movies m ON mv.movie_id = m.id
    `).catch(() => ({ rows: [] as any[] })),
    query(`
      SELECT id, status, difficulty, xp_awarded, gold_awarded, reward_mode,
             card_json, completed_movie_id, picked_at, completed_at, declined_at
      FROM secret_draw_picks
    `).catch(() => ({ rows: [] as any[] })),
    query(`
      SELECT id, mode, cards_json, created_at
      FROM secret_draw_rounds
      WHERE mode <> 'lab_special_test'
    `).catch(() => ({ rows: [] as any[] })),
    query(`
      SELECT id, status, matched_movie_id, matched_movie_json, recipe_json,
             xp_awarded, gold_awarded, created_at, matched_at, claimed_at
      FROM chimera_contracts
    `).catch(() => ({ rows: [] as any[] })),
    query(`
      SELECT id, month_key, status, xp_awarded, gold_awarded, created_at, completed_at
      FROM bingo_boards
    `).catch(() => ({ rows: [] as any[] })),
    query(`
      SELECT id, star_id, pack_type, from_tier, to_tier, from_pct, to_pct,
             extra_stars_unlocked, trigger_movie_title, status, created_at, opened_at
      FROM walk_of_fame_packs
    `).catch(() => ({ rows: [] as any[] })),
    query(`
      SELECT star_id, selected_skin_url, custom_skin_url
      FROM walk_of_fame_album_state
    `).catch(() => ({ rows: [] as any[] })),
    query(`
      SELECT cache_key, wiki_thumbnail
      FROM walk_of_fame_person_cache
    `).catch(() => ({ rows: [] as any[] })),
    query(`
      SELECT t.id, t.kind, t.category, t.categories, t.tier, t.title, t.icon, t.ranks_config,
             ut.is_unlocked, ut.unlocked_at, ut.updated_at, ut.ranks_state, COALESCE(ut.extra_stars, 0) AS extra_stars
      FROM trophies t
      LEFT JOIN user_trophies ut ON ut.trophy_id = t.id
    `).catch(() => ({ rows: [] as any[] })),
    query(`
      SELECT saga_id, threshold, xp_awarded, unlocked_at
      FROM user_universe_checkpoints
    `).catch(() => ({ rows: [] as any[] })),
    query(`
      SELECT entity_type, entity_id, tier, xp_awarded, unlocked_at
      FROM user_universe_completions
    `).catch(() => ({ rows: [] as any[] })),
    query(`SELECT id, title, icon FROM universe_sagas`).catch(() => ({ rows: [] as any[] })),
    query(`SELECT id, title, icon FROM universe_mega_sagas`).catch(() => ({ rows: [] as any[] })),
    query(
      `SELECT source, kind, amount, label, created_at
       FROM retrospective_gold_ledger
       WHERE year = $1
       ORDER BY created_at DESC`,
      [targetYear]
    ).catch(() => ({ rows: [] as any[] })),
    query(
      `SELECT bonus_coins, spent_coins, lootbox_gold_earned, lootbox_history
       FROM guild_bazaar_profile
       WHERE id = 1`
    ).catch(() => ({ rows: [] as any[] })),
    readRetrospectiveSnapshot(targetYear).catch(() => null),
    query(
      `SELECT event_kind, galaxy_number, xp_awarded, gold_awarded, created_at
       FROM observatory_reward_events
       WHERE COALESCE(is_lab, FALSE) = FALSE`
    ).catch(() => ({ rows: [] as any[] })),
  ]);

  const xpSnapshot = await getQuickXpSnapshot({ worldData });

  // 1. Filmes vistos no ano (XP) & Ouro de catálogo criado no ano
  const uniqueMovieIdsInYear = new Set<number>();
  const minYearByMovieId = new Map<number, number>();
  const ratingByMovieId = new Map<number, number>();
  const minYearByReleaseYear = new Map<
    number,
    { firstSeenYear: number; title: string; poster: string | null; rating: number | null }
  >();
  const awardedMoviesSeen = new Set<number>();
  let moviesGoldYear = 0;
  let moviesGoldCount = 0;

  for (const r of movieViewsRes.rows || []) {
    const mid = Number(r.movie_id);
    const ys = r.year_seen != null ? Number(r.year_seen) : null;
    const ry = Number(r.release_year || 0);
    const ur = r.user_rating != null ? Number(r.user_rating) : null;

    if (ur != null && Number.isFinite(ur) && ur > 0) {
      const prevUr = ratingByMovieId.get(mid) ?? -1;
      if (ur > prevUr) ratingByMovieId.set(mid, ur);
    }

    if (ys !== null && Number.isFinite(ys)) {
      const prevMin = minYearByMovieId.get(mid);
      if (prevMin === undefined || ys < prevMin) {
        minYearByMovieId.set(mid, ys);
      }
      if (ys === targetYear) {
        uniqueMovieIdsInYear.add(mid);
      }
      if (ry > 1880) {
        const prevRy = minYearByReleaseYear.get(ry);
        if (!prevRy || ys < prevRy.firstSeenYear) {
          minYearByReleaseYear.set(ry, {
            firstSeenYear: ys,
            title: String(r.title || ''),
            poster: r.poster_url || null,
            rating: ur && Number.isFinite(ur) ? ur : null,
          });
        } else if (prevRy.firstSeenYear === ys && prevRy.rating == null && ur && Number.isFinite(ur)) {
          prevRy.rating = ur;
        }
      }
    }

    const catGold = Math.max(0, Number(r.catalog_gold_awarded || 0));
    if (catGold > 0 && !awardedMoviesSeen.has(mid)) {
      const createdInTarget = r.movie_created_at
        ? isInTargetYear(r.movie_created_at, targetYear)
        : ys === targetYear;
      if (createdInTarget) {
        awardedMoviesSeen.add(mid);
        moviesGoldYear += catGold;
        moviesGoldCount += 1;
      }
    }
  }

  const moviesXpYear = uniqueMovieIdsInYear.size * XP_PER_MOVIE;

  // 2. Cartas Secretas concluídas & Cartas Especiais ativadas no ano
  const byDifficulty: Record<string, number> = {
    common: 0,
    medium: 0,
    hard: 0,
    very_hard: 0,
    exotic: 0,
  };
  const byDifficultyDetail: Record<string, { count: number; xp: number; gold: number }> = {
    common: { count: 0, xp: 0, gold: 0 },
    medium: { count: 0, xp: 0, gold: 0 },
    hard: { count: 0, xp: 0, gold: 0 },
    very_hard: { count: 0, xp: 0, gold: 0 },
    exotic: { count: 0, xp: 0, gold: 0 },
  };
  const byRewardMode = { xp: 0, gold: 0 };
  let cardsCompletedCount = 0;
  let cardsDeclinedCount = 0;
  let cardsXpYear = 0;
  let cardsGoldYear = 0;
  const cardHighlights: any[] = [];

  for (const p of picksRes.rows || []) {
    if (p.status === 'completed' && isInTargetYear(p.completed_at || p.picked_at, targetYear)) {
      cardsCompletedCount += 1;
      const diff = String(p.difficulty || 'common');
      byDifficulty[diff] = (byDifficulty[diff] || 0) + 1;
      const xpA = Math.max(0, Number(p.xp_awarded || 0));
      const goldA = Math.max(0, Number(p.gold_awarded || 0));
      if (!byDifficultyDetail[diff]) byDifficultyDetail[diff] = { count: 0, xp: 0, gold: 0 };
      byDifficultyDetail[diff].count += 1;
      byDifficultyDetail[diff].xp += xpA;
      byDifficultyDetail[diff].gold += goldA;
      const rMode = p.reward_mode === 'gold' || goldA > 0 ? 'gold' : 'xp';
      byRewardMode[rMode] += 1;
      cardsXpYear += xpA;
      cardsGoldYear += goldA;
      const card = p.card_json || {};
      const resolved = card.resolved || {};
      cardHighlights.push({
        id: Number(p.id),
        title: String(resolved.title || card.title || `Carta #${p.id}`),
        releaseYear: resolved.releaseYear || card.releaseYear || null,
        posterUrl: resolved.posterUrl || resolved.poster_url || card.poster_url || null,
        difficulty: diff,
        xpAwarded: xpA,
        goldAwarded: goldA,
        rewardMode: rMode,
        completedAt: p.completed_at || p.picked_at,
      });
    } else if (p.status === 'declined' && isInTargetYear(p.declined_at || p.picked_at, targetYear)) {
      cardsDeclinedCount += 1;
    }
  }
  cardHighlights.sort(
    (a, b) =>
      (DIFFICULTY_RANK_ORDER[b.difficulty] || 0) - (DIFFICULTY_RANK_ORDER[a.difficulty] || 0) ||
      b.xpAwarded + b.goldAwarded * 2 - (a.xpAwarded + a.goldAwarded * 2)
  );

  // Cartas Especiais do Arlequim ativadas no ano (somente partidas reais)
  const specialEvents: any[] = [];
  for (const r of roundsRes.rows || []) {
    const cardsArr = Array.isArray(r.cards_json) ? r.cards_json : [];
    for (const c of cardsArr) {
      const se = c?.specialEvent;
      if (se?.id && se.triggered && isInTargetYear(se.triggeredAt || r.created_at, targetYear)) {
        specialEvents.push({
          id: `${r.id}_${c.seat || se.id}_${se.id}`,
          specialId: String(se.id),
          title: String(se.harlequinTitle || se.title || se.id),
          originalTitle: String(se.title || ''),
          icon: String(se.icon || '🃏'),
          rarity: String(se.rarity || 'common'),
          shortTag: String(se.shortTag || ''),
          resultSummary: se.resultSummary ? String(se.resultSummary) : '',
          imageUrl: se.imageUrl || (Array.isArray(se.images) ? se.images[0] : null) || null,
          triggeredAt: se.triggeredAt || r.created_at,
        });
      }
    }
  }
  specialEvents.sort((a, b) => new Date(b.triggeredAt || 0).getTime() - new Date(a.triggeredAt || 0).getTime());

  // 3. Quimeras concluídas/resgatadas no ano
  let chimerasClaimedCount = 0;
  let chimerasXpYear = 0;
  let chimerasGoldYear = 0;
  const chimeraHighlights: any[] = [];

  for (const ch of chimerasRes.rows || []) {
    if (ch.status === 'claimed' && isInTargetYear(ch.claimed_at || ch.matched_at || ch.created_at, targetYear)) {
      chimerasClaimedCount += 1;
      const xpA = Math.max(0, Number(ch.xp_awarded || 0));
      const goldA = Math.max(0, Number(ch.gold_awarded || 0));
      chimerasXpYear += xpA;
      chimerasGoldYear += goldA;
      const mm = ch.matched_movie_json || {};
      const recipe = ch.recipe_json || {};
      chimeraHighlights.push({
        id: Number(ch.id),
        title: String(mm.title || `Quimera #${ch.id}`),
        posterUrl: mm.poster_url || null,
        releaseYear: mm.release_year || null,
        recipeLabel: recipe.title || recipe.label || null,
        xpAwarded: xpA,
        goldAwarded: goldA,
        claimedAt: ch.claimed_at || ch.matched_at || ch.created_at,
      });
    }
  }
  chimeraHighlights.sort((a, b) => b.xpAwarded + b.goldAwarded * 2 - (a.xpAwarded + a.goldAwarded * 2));

  // 4. Bingos no ano
  let bingosCompletedCount = 0;
  let bingosXpYear = 0;
  let bingosGoldYear = 0;
  const bingoItems: any[] = [];

  for (const b of bingosRes.rows || []) {
    const mkYear = Number(String(b.month_key || '').slice(0, 4));
    const hasActivityInYear =
      (b.completed_at && isInTargetYear(b.completed_at, targetYear)) ||
      (!b.completed_at && mkYear === targetYear && (Number(b.xp_awarded || 0) > 0 || Number(b.gold_awarded || 0) > 0));
    if (hasActivityInYear) {
      if (b.status === 'completed' || b.status === 'archived' || Number(b.xp_awarded || 0) > 0) {
        bingosCompletedCount += 1;
      }
      const bXp = Math.max(0, Number(b.xp_awarded || 0));
      const bGold = Math.max(0, Number(b.gold_awarded || 0));
      bingosXpYear += bXp;
      bingosGoldYear += bGold;
      bingoItems.push({
        id: Number(b.id),
        monthKey: String(b.month_key || ''),
        status: String(b.status || 'completed'),
        xpAwarded: bXp,
        goldAwarded: bGold,
        completedAt: b.completed_at || b.created_at,
      });
    }
  }
  bingoItems.sort((a, b) => String(b.monthKey).localeCompare(String(a.monthKey)));

  // 5. Figurinhas / Calçada da Fama no ano (separado por Diretor, Ator, Dubladores e Grupos)
  const walkSkinByStarId = new Map<string, string>();
  for (const row of walkAlbumRes.rows || []) {
    const u = row.custom_skin_url || row.selected_skin_url;
    if (u) walkSkinByStarId.set(String(row.star_id), String(u));
  }
  const walkThumbByKey = new Map<string, string>();
  for (const row of walkCacheRes.rows || []) {
    if (row.wiki_thumbnail) walkThumbByKey.set(String(row.cache_key), String(row.wiki_thumbnail));
  }

  const walkPacksYear = (packsRes.rows || []).filter((p) =>
    isInTargetYear(p.opened_at || p.created_at, targetYear)
  );
  const starProgressMap = new Map<
    string,
    {
      starId: string;
      minFromPct: number;
      minFromTier: string | null;
      maxToPct: number;
      maxTier: string;
      extraStars: number;
      triggerMovieTitle: string | null;
      packsCount: number;
    }
  >();
  let walkExtraStarsUnlocked = 0;

  for (const pk of walkPacksYear) {
    const sId = String(pk.star_id || '');
    const fromPct = Number(pk.from_pct || 0);
    const toPct = Number(pk.to_pct || 0);
    const extra = Math.max(0, Number(pk.extra_stars_unlocked || 0));
    walkExtraStarsUnlocked += extra;

    const fromTier = pk.from_tier ? String(pk.from_tier).toLowerCase() : null;
    const toTier = String(pk.to_tier || 'bronze').toLowerCase();
    const cur = starProgressMap.get(sId);
    if (!cur) {
      starProgressMap.set(sId, {
        starId: sId,
        minFromPct: fromPct,
        minFromTier: fromTier,
        maxToPct: toPct,
        maxTier: toTier,
        extraStars: extra,
        triggerMovieTitle: pk.trigger_movie_title || null,
        packsCount: 1,
      });
    } else {
      if (fromPct <= cur.minFromPct) {
        cur.minFromPct = fromPct;
        cur.minFromTier = fromTier;
      }
      if (toPct >= cur.maxToPct) {
        cur.maxToPct = toPct;
        cur.maxTier = toTier;
        if (pk.trigger_movie_title) cur.triggerMovieTitle = pk.trigger_movie_title;
      }
      cur.extraStars += extra;
      cur.packsCount += 1;
    }
  }

  const walkTierBreakdown: Record<string, number> = {
    bronze: 0,
    silver: 0,
    epic: 0,
    gold: 0,
    mythic: 0,
    diamond: 0,
    platinum: 0,
    adamantium: 0,
  };
  const walkByKind: Record<string, { starsCount: number; packsCount: number; extraStars: number; estimatedXp: number }> = {
    director: { starsCount: 0, packsCount: 0, extraStars: 0, estimatedXp: 0 },
    actor: { starsCount: 0, packsCount: 0, extraStars: 0, estimatedXp: 0 },
    dublador: { starsCount: 0, packsCount: 0, extraStars: 0, estimatedXp: 0 },
    group: { starsCount: 0, packsCount: 0, extraStars: 0, estimatedXp: 0 },
  };
  let walkEstimatedXpYear = 0;
  const walkHighlights: any[] = [];

  for (const st of starProgressMap.values()) {
    const meta = starMetaById.get(st.starId);
    const kind = String(meta?.kind || 'actor');
    const isDir = kind === 'director';
    const isRising = Boolean(isDir && meta?.isNewEraVisionary);
    const beforeXp = computeWalkXpSplit(st.minFromPct, 0, isDir, isRising).totalXp;
    const afterXp = computeWalkXpSplit(st.maxToPct, st.extraStars, isDir, isRising).totalXp;
    const deltaXp = Math.max(0, afterXp - beforeXp);
    walkEstimatedXpYear += deltaXp;
    if (walkTierBreakdown[st.maxTier] !== undefined) {
      walkTierBreakdown[st.maxTier] += 1;
    }
    const kindKey = walkByKind[kind] ? kind : 'actor';
    walkByKind[kindKey].starsCount += 1;
    walkByKind[kindKey].packsCount += st.packsCount;
    walkByKind[kindKey].extraStars += st.extraStars;
    walkByKind[kindKey].estimatedXp += deltaXp;

    const photoUrl =
      walkSkinByStarId.get(st.starId) ||
      (meta?.wikiTitle ? walkThumbByKey.get(`wiki:${meta.wikiTitle}`) : null) ||
      walkThumbByKey.get(st.starId) ||
      meta?.photoFallback ||
      null;

    walkHighlights.push({
      starId: st.starId,
      albumNumber: meta?.albumNumber || null,
      name: meta?.name || st.starId,
      icon: meta?.icon || '🌟',
      kind: kindKey,
      alameda: meta?.alameda || 'hollywood',
      rpgTitle: meta?.rpgTitle || null,
      photoUrl,
      fromTier: st.minFromTier,
      fromPct: st.minFromPct,
      toTier: st.maxTier,
      toPct: st.maxToPct,
      extraStars: st.extraStars,
      packsCount: st.packsCount,
      triggerMovieTitle: st.triggerMovieTitle,
      estimatedXp: deltaXp,
    });
  }
  walkHighlights.sort(
    (a, b) =>
      (TIER_RANK_ORDER[b.toTier] || 0) - (TIER_RANK_ORDER[a.toTier] || 0) ||
      b.extraStars - a.extraStars ||
      b.estimatedXp - a.estimatedXp
  );

  // 6. Troféus desbloqueados no ano (por raridade/tier incluindo Infinito)
  const trophyByTier: Record<string, number> = {
    platinum: 0,
    infinite: 0,
    mythic: 0,
    gold: 0,
    epic: 0,
    silver: 0,
    bronze: 0,
  };
  const trophyByKind: Record<string, number> = {
    rank: 0,
    unique: 0,
    platinum: 0,
  };
  const trophyByCategory: Record<string, { label: string; icon: string; count: number; xp: number }> = {};
  for (const [k, meta] of Object.entries(TROPHY_CATEGORY_LABELS)) {
    trophyByCategory[k] = { label: meta.label, icon: meta.icon, count: 0, xp: 0 };
  }

  let trophiesUnlockedCount = 0;
  let trophiesXpYear = 0;
  const trophyHighlights: any[] = [];

  const registerTrophyUnlock = (
    id: string,
    title: string,
    parentTitle: string,
    icon: string,
    tier: string,
    kind: string,
    category: string,
    categories: string[],
    xpVal: number,
    unlockedAt: any,
    extraStars = 0
  ) => {
    const isInfiniteEntry = tier === 'infinite';
    if (isInfiniteEntry) {
      trophyByTier.infinite += Math.max(1, extraStars);
      trophiesXpYear += xpVal;
    } else {
      trophiesUnlockedCount += 1;
      trophiesXpYear += xpVal;
      if (trophyByTier[tier] !== undefined) trophyByTier[tier] += 1;
    }

    const normKind = kind === 'platinum' || tier === 'platinum' ? 'platinum' : kind === 'rank' ? 'rank' : 'unique';
    if (!isInfiniteEntry) {
      trophyByKind[normKind] = (trophyByKind[normKind] || 0) + 1;
    }

    const primaryCat = category || categories[0] || 'volta_ao_mundo';
    if (!trophyByCategory[primaryCat]) {
      const catMeta = TROPHY_CATEGORY_LABELS[primaryCat] || { label: primaryCat, icon: '🏆' };
      trophyByCategory[primaryCat] = { label: catMeta.label, icon: catMeta.icon, count: 0, xp: 0 };
    }
    if (!isInfiniteEntry) {
      trophyByCategory[primaryCat].count += 1;
    }
    trophyByCategory[primaryCat].xp += xpVal;

    trophyHighlights.push({
      id,
      title,
      parentTitle,
      icon,
      tier,
      kind: normKind,
      extraStars,
      category: primaryCat,
      categoryLabel: TROPHY_CATEGORY_LABELS[primaryCat]?.label || primaryCat,
      categoryIcon: TROPHY_CATEGORY_LABELS[primaryCat]?.icon || '🏆',
      categories,
      xp: xpVal,
      unlockedAt,
    });
  };

  for (const t of trophiesRes.rows || []) {
    const isRankCard = t.kind === 'rank' || (Array.isArray(t.ranks_config) && t.ranks_config.length > 0);
    const cat = String(t.category || 'volta_ao_mundo');
    const cats = Array.isArray(t.categories) && t.categories.length > 0 ? t.categories.map(String) : [cat];

    if (isRankCard && Array.isArray(t.ranks_state) && t.ranks_state.length > 0) {
      const cfgById = new Map<string, any>(
        (Array.isArray(t.ranks_config) ? t.ranks_config : []).map((rc: any) => [String(rc.id), rc])
      );
      for (const st of t.ranks_state) {
        if (st?.is_unlocked && isInTargetYear(st.unlocked_at, targetYear)) {
          const cfg = cfgById.get(String(st.id)) || {};
          const tier = String(cfg.tier || st.tier || t.tier || 'bronze').toLowerCase();
          const xpVal = TROPHY_XP_BY_TIER[tier as keyof typeof TROPHY_XP_BY_TIER] || 15;
          registerTrophyUnlock(
            `${t.id}_${st.id}`,
            String(cfg.title || t.title || ''),
            String(t.title || ''),
            String(t.icon || '🏆'),
            tier,
            'rank',
            cat,
            cats,
            xpVal,
            st.unlocked_at
          );
        }
      }

      const cardExtraStars = Math.max(0, Number(t.extra_stars) || 0);
      if (cardExtraStars > 0) {
        const mythicRank = t.ranks_state.find(
          (st: any) => String(st?.tier || '').toLowerCase() === 'mythic' && st?.is_unlocked
        );
        const starTs = t.updated_at || mythicRank?.unlocked_at || t.unlocked_at;
        if (isInTargetYear(starTs, targetYear)) {
          registerTrophyUnlock(
            `${t.id}_infinite`,
            String(t.title || ''),
            String(t.title || ''),
            String(t.icon || '🌟'),
            'infinite',
            'rank',
            cat,
            cats,
            cardExtraStars * TROPHY_XP_PER_EXTRA_STAR,
            starTs,
            cardExtraStars
          );
        }
      }
    } else if (t.is_unlocked && isInTargetYear(t.unlocked_at, targetYear)) {
      const tier = String(t.tier || 'bronze').toLowerCase();
      const xpVal = TROPHY_XP_BY_TIER[tier as keyof typeof TROPHY_XP_BY_TIER] || 15;
      registerTrophyUnlock(
        String(t.id),
        String(t.title || ''),
        String(t.title || ''),
        String(t.icon || '🏆'),
        tier,
        String(t.kind || (tier === 'platinum' ? 'platinum' : 'unique')),
        cat,
        cats,
        xpVal,
        t.unlocked_at
      );
    }
  }
  trophyHighlights.sort(
    (a, b) => (TIER_RANK_ORDER[b.tier] || 0) - (TIER_RANK_ORDER[a.tier] || 0) || b.xp - a.xp
  );

  // 7. Universos & Marcos desbloqueados no ano
  const sagaTitleMap = new Map<string, { title: string; icon: string }>();
  for (const s of uniSagasRes.rows || []) {
    sagaTitleMap.set(String(s.id), { title: String(s.title), icon: String(s.icon || '🌌') });
  }
  for (const ms of uniMegaSagasRes.rows || []) {
    sagaTitleMap.set(String(ms.id), { title: String(ms.title), icon: String(ms.icon || '💎') });
  }

  let uniCheckpointsCount = 0;
  let uniCompletionsCount = 0;
  let uniXpYear = 0;
  const uniCompletedSagas: any[] = [];

  for (const cp of uniCheckpointsRes.rows || []) {
    if (isInTargetYear(cp.unlocked_at, targetYear)) {
      uniCheckpointsCount += 1;
      uniXpYear += Math.max(0, Number(cp.xp_awarded || 0));
    }
  }
  for (const comp of uniCompletionsRes.rows || []) {
    if (isInTargetYear(comp.unlocked_at, targetYear)) {
      uniCompletionsCount += 1;
      const xpVal = Math.max(0, Number(comp.xp_awarded || 0));
      uniXpYear += xpVal;
      const meta = sagaTitleMap.get(String(comp.entity_id));
      uniCompletedSagas.push({
        id: String(comp.entity_id),
        entityType: String(comp.entity_type || 'saga'),
        title: meta?.title || String(comp.entity_id),
        icon: meta?.icon || '🌌',
        tier: String(comp.tier || 'epic'),
        xpAwarded: xpVal,
      });
    }
  }

  // 8. Países & Anos de Lançamento Inéditos descobertos pela 1ª vez no targetYear
  const newCountries: any[] = [];
  let newCountriesXpYear = 0;

  const checkCountryEntries = (entries: any[], forcedRarity?: string) => {
    for (const c of entries || []) {
      if (c.status !== 'conquered') continue;
      const validCands = (c.candidates || []).filter(
        (m: any) => !isMovieCoproduction(m) || m.originMode === 'manual'
      );
      if (validCands.length === 0) continue;

      let earliestYear: number | null = null;
      let firstMovieTitle = '';
      let firstMoviePoster: string | null = null;
      let firstMovieRating: number | null = null;
      for (const cand of validCands) {
        const mid = Number(cand.movie_id);
        const y = minYearByMovieId.get(mid) ?? (cand.year_seen ? Number(cand.year_seen) : null);
        if (y !== null && (earliestYear === null || y < earliestYear)) {
          earliestYear = y;
          firstMovieTitle = String(cand.title || '');
          firstMoviePoster = cand.poster_url || null;
          firstMovieRating = ratingByMovieId.get(mid) ?? (cand.user_rating != null ? Number(cand.user_rating) : null);
        }
      }

      if (earliestYear === targetYear) {
        const rarity = forcedRarity || c.rarityTier || 'common';
        const xpVal = COUNTRY_XP_BY_RARITY[rarity as keyof typeof COUNTRY_XP_BY_RARITY] || 30;
        newCountriesXpYear += xpVal;
        newCountries.push({
          code: String(c.code),
          flagCode: c.flagCode ? String(c.flagCode).toLowerCase() : String(c.code || '').toLowerCase(),
          name: String(c.name),
          continent: c.continent ? String(c.continent) : null,
          rarity,
          xp: xpVal,
          movieTitle: firstMovieTitle,
          posterUrl: firstMoviePoster,
          rating: firstMovieRating,
        });
      }
    }
  };
  checkCountryEntries(worldData.countries || []);
  checkCountryEntries(worldData.historicalCountries || [], 'relic');
  newCountries.sort((a, b) => b.xp - a.xp || a.name.localeCompare(b.name));

  const newYears: any[] = [];
  let newYearsXpYear = 0;
  const conqueredYearsMap = xpSnapshot.sources?.timeMachine?.conqueredYears || {};
  for (const [ryStr, tmInfo] of Object.entries(conqueredYearsMap)) {
    const ry = Number(ryStr);
    const firstSeen = minYearByReleaseYear.get(ry);
    if (firstSeen && firstSeen.firstSeenYear === targetYear) {
      const xpVal = Number((tmInfo as any)?.xp || 0);
      newYearsXpYear += xpVal;
      const decadeStr = ry >= 1880 ? `${Math.floor(ry / 10) * 10}s` : 'Clássico';
      newYears.push({
        year: ry,
        decade: decadeStr,
        rarity: (tmInfo as any)?.rarity || 'common',
        xp: xpVal,
        movieTitle: firstSeen.title || (tmInfo as any)?.topMovieTitle || '',
        posterUrl: firstSeen.poster || null,
        rating: firstSeen.rating ?? null,
      });
    }
  }
  newYears.sort((a, b) => a.year - b.year);

  // 9. Extrato de Ouro Extra (Caixas Misteriosas, Observatório, Cartas Especiais & Gastos)
  let mysteryBoxGoldYear = 0;
  let observatoryGoldYear = 0;
  let observatoryXpYear = 0;
  let observatoryCountYear = 0;
  let specialCardsGoldYear = 0;
  let spentShopGoldYear = 0;
  let earliestLedgerLootboxDate: number | null = null;
  const recentGoldEvents: any[] = [];

  for (const oe of obsRewardsRes.rows || []) {
    if (!isInTargetYear(oe.created_at, targetYear)) continue;
    observatoryCountYear += 1;
    observatoryXpYear += Math.max(0, Number(oe.xp_awarded || 0));
    observatoryGoldYear += Math.max(0, Number(oe.gold_awarded || 0));
  }

  for (const le of ledgerRes.rows || []) {
    const amt = Math.max(0, Number(le.amount || 0));
    const src = String(le.source || '');
    const kind = String(le.kind || '');
    if (kind === 'gold_spend') {
      spentShopGoldYear += amt;
    } else if (src === 'mystery_box') {
      mysteryBoxGoldYear += amt;
      const t = new Date(le.created_at).getTime();
      if (Number.isFinite(t) && (earliestLedgerLootboxDate === null || t < earliestLedgerLootboxDate)) {
        earliestLedgerLootboxDate = t;
      }
    } else if (src === 'observatory') {
      // Ouro do Observatório já vem contabilizado com precisão em observatory_reward_events
    } else {
      specialCardsGoldYear += amt;
    }
    if (recentGoldEvents.length < 24) {
      recentGoldEvents.push({
        source: src,
        kind,
        amount: amt,
        label: String(le.label || src),
        createdAt: le.created_at,
      });
    }
  }

  // Resgata giros recentes de lootbox_history ocorridos antes do corte do ledger (sem duplicar)
  const bzRow = bazaarRowRes.rows?.[0] || {};
  const lootboxHist = Array.isArray(bzRow.lootbox_history) ? bzRow.lootbox_history : [];
  for (const item of lootboxHist) {
    if (!item?.openedAt || !isInTargetYear(item.openedAt, targetYear)) continue;
    const t = new Date(item.openedAt).getTime();
    if (earliestLedgerLootboxDate !== null && t >= earliestLedgerLootboxDate) continue;
    const gAmt = Math.max(0, Number(item.goldAwarded || 0));
    mysteryBoxGoldYear += gAmt;
    if (gAmt > 0 && recentGoldEvents.length < 24) {
      recentGoldEvents.push({
        source: 'mystery_box',
        kind: 'gold_earn',
        amount: gAmt,
        label: String(item.label || item.boxTitle || 'Caixa Misteriosa'),
        createdAt: item.openedAt,
      });
    }
  }

  const trackedXpTotal =
    moviesXpYear +
    cardsXpYear +
    chimerasXpYear +
    bingosXpYear +
    observatoryXpYear +
    trophiesXpYear +
    uniXpYear +
    newCountriesXpYear +
    newYearsXpYear +
    walkEstimatedXpYear;

  const trackedGoldTotal =
    moviesGoldYear +
    cardsGoldYear +
    chimerasGoldYear +
    bingosGoldYear +
    observatoryGoldYear +
    mysteryBoxGoldYear +
    specialCardsGoldYear;

  const currentProfile = {
    level: xpSnapshot.level,
    levelTitle: xpSnapshot.levelTitle,
    totalXpGlobal: xpSnapshot.totalXp,
    goldBalance: xpSnapshot.goldEconomy?.coinsBalance || 0,
    totalGoldEarnedGlobal: xpSnapshot.goldEconomy?.totalEarned || 0,
    totalGoldSpentGlobal: xpSnapshot.goldEconomy?.spentCoins || 0,
  };

  // Salva/atualiza snapshot automático se for o ano corrente (preservando histórico para o futuro!)
  const nowSpYear = getSaoPauloYear(new Date());
  if (targetYear === nowSpYear && currentProfile.totalXpGlobal > 0) {
    upsertRetrospectiveSnapshot({
      year: targetYear,
      level: currentProfile.level,
      levelTitle: currentProfile.levelTitle,
      totalXp: currentProfile.totalXpGlobal,
      coinsBalance: currentProfile.goldBalance,
      totalGoldEarned: currentProfile.totalGoldEarnedGlobal,
      payload: {
        trackedXpTotal,
        trackedGoldTotal,
        cardsCompletedCount,
        chimerasClaimedCount,
        bingosCompletedCount,
        trophiesUnlockedCount,
        walkPacksCount: walkPacksYear.length,
        newCountriesCount: newCountries.length,
        newYearsCount: newYears.length,
      },
    }).catch(() => {});
  }

  return {
    year: targetYear,
    isGuildEra: targetYear >= 2026,
    currentProfile,
    snapshot: existingSnapshot,
    xp: {
      trackedTotal: trackedXpTotal,
      breakdown: [
        { key: 'movies', label: 'Filmes Assistidos', icon: '🎬', xp: moviesXpYear, count: uniqueMovieIdsInYear.size },
        { key: 'trophies', label: 'Troféus & Ranks', icon: '🏆', xp: trophiesXpYear, count: trophiesUnlockedCount },
        { key: 'cards', label: 'Cartas Secretas', icon: '🃏', xp: cardsXpYear, count: cardsCompletedCount },
        { key: 'chimeras', label: 'Quimeras', icon: '🧬', xp: chimerasXpYear, count: chimerasClaimedCount },
        { key: 'bingos', label: 'Bingos', icon: '🎲', xp: bingosXpYear, count: bingosCompletedCount },
        { key: 'observatory', label: 'Observatório Astral', icon: '🔭', xp: observatoryXpYear, count: observatoryCountYear },
        { key: 'universes', label: 'Universos (Legado)', icon: '🌌', xp: uniXpYear, count: uniCheckpointsCount + uniCompletionsCount },
        { key: 'countries', label: 'Países Inéditos', icon: '🌍', xp: newCountriesXpYear, count: newCountries.length },
        { key: 'years', label: 'Anos Inéditos', icon: '⏳', xp: newYearsXpYear, count: newYears.length },
        { key: 'walkOfFame', label: 'Figurinhas (Pacotes)', icon: '🌟', xp: walkEstimatedXpYear, count: walkPacksYear.length },
      ],
    },
    gold: {
      trackedEarned: trackedGoldTotal,
      trackedSpent: spentShopGoldYear,
      netBalanceYear: trackedGoldTotal - spentShopGoldYear,
      breakdown: {
        moviesGold: moviesGoldYear,
        moviesCount: moviesGoldCount,
        cardsGold: cardsGoldYear,
        chimerasGold: chimerasGoldYear,
        bingosGold: bingosGoldYear,
        observatoryGold: observatoryGoldYear,
        mysteryBoxGold: mysteryBoxGoldYear,
        specialCardsGold: specialCardsGoldYear,
      },
      recentEvents: recentGoldEvents,
    },
    achievements: {
      cards: {
        completedCount: cardsCompletedCount,
        declinedCount: cardsDeclinedCount,
        specialEventsCount: specialEvents.length,
        byDifficulty,
        byDifficultyDetail,
        byRewardMode,
        totalXp: cardsXpYear,
        totalGold: cardsGoldYear,
        highlights: cardHighlights,
        specialEvents,
      },
      chimeras: {
        claimedCount: chimerasClaimedCount,
        totalXp: chimerasXpYear,
        totalGold: chimerasGoldYear,
        highlights: chimeraHighlights,
      },
      bingos: {
        completedCount: bingosCompletedCount,
        totalXp: bingosXpYear,
        totalGold: bingosGoldYear,
        items: bingoItems,
      },
      walkOfFame: {
        packsCount: walkPacksYear.length,
        evolvedStarsCount: starProgressMap.size,
        extraStarsUnlocked: walkExtraStarsUnlocked,
        estimatedXp: walkEstimatedXpYear,
        tierBreakdown: walkTierBreakdown,
        byKind: walkByKind,
        highlights: walkHighlights,
      },
      trophies: {
        unlockedCount: trophiesUnlockedCount,
        totalXp: trophiesXpYear,
        byTier: trophyByTier,
        byKind: trophyByKind,
        byCategory: trophyByCategory,
        highlights: trophyHighlights,
      },
      universes: {
        checkpointsCount: uniCheckpointsCount,
        completionsCount: uniCompletionsCount,
        totalXp: uniXpYear,
        completedSagas: uniCompletedSagas,
      },
      discoveries: {
        newCountriesCount: newCountries.length,
        newCountries,
        newCountriesXp: newCountriesXpYear,
        newYearsCount: newYears.length,
        newYears,
        newYearsXp: newYearsXpYear,
      },
    },
  };
}

export async function saveRetrospectiveYearSnapshot(rawYear: number) {
  const meta = await getRetrospectiveMetaForYear(rawYear);
  await upsertRetrospectiveSnapshot({
    year: meta.year,
    level: meta.currentProfile.level,
    levelTitle: meta.currentProfile.levelTitle,
    totalXp: meta.currentProfile.totalXpGlobal,
    coinsBalance: meta.currentProfile.goldBalance,
    totalGoldEarned: meta.currentProfile.totalGoldEarnedGlobal,
    payload: {
      trackedXpTotal: meta.xp.trackedTotal,
      trackedGoldTotal: meta.gold.trackedEarned,
    },
  });
  return readRetrospectiveSnapshot(meta.year);
}
