import { query } from '../config/database';
import { matchCuratedCandidate } from './trophyService';

const FANDOM_API_URL = 'https://dublagem.fandom.com/api.php';

export interface FandomWorkCandidate {
  name: string;
  patterns: string[];
  year: number | null;
  character: string;
  section: string;
}

export interface FandomDubladorParsed {
  fandomPage: string;
  fandomImageUrl: string | null;
  birthDateText: string | null;
  deathDateText: string | null;
  introSummary: string | null;
  recurringActors: string[];
  works: FandomWorkCandidate[];
}

export interface CatalogMovieLike {
  movie_id: number;
  title: string;
  original_title: string | null;
  release_year: number | null;
}

function cleanWikiLinkText(raw: string): string {
  return String(raw || '')
    .replace(/\{\{[^}]+\}\}/g, ' ')
    .replace(/\[\[([^|\]]*\|)?([^\]]+)\]\]/g, '$2')
    .replace(/<small>[\s\S]*?<\/small>/gi, '')
    .replace(/<[^>]+>/g, '')
    .replace(/''+/g, '')
    .replace(/\s+/g, ' ')
    .trim();
}

export function normalizeFandomTitleKey(raw: string | null | undefined): string {
  return String(raw || '')
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[:–—-]+/g, ' ')
    .replace(/[^a-z0-9 ]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

export function buildFandomTitlePatterns(rawTitle: string): string[] {
  const clean = String(rawTitle || '')
    .replace(/\s*\((filme|anima[cç][aã]o|s[eé]rie|miniss[eé]rie|curta|\d+ª\s*voz|\d{4})\)\s*/gi, ' ')
    .trim();
  const base = normalizeFandomTitleKey(clean);
  const pats = new Set<string>();
  if (base && base.length >= 2) pats.add(base);

  const noEpisode = normalizeFandomTitleKey(clean.replace(/epis[oó]dio\s+[ivx0-9]+\s*[:-]?\s*/gi, ' '));
  if (noEpisode && noEpisode.length >= 2) pats.add(noEpisode);

  if (clean.includes(':')) {
    const collapsed = normalizeFandomTitleKey(clean.replace(/:/g, ' '));
    if (collapsed && collapsed.length >= 2) pats.add(collapsed);
  }
  return [...pats];
}

export function parseFandomDubladorWikitext(
  wt: string,
  fandomPage: string
): Omit<FandomDubladorParsed, 'fandomImageUrl'> & { infoboxImageName: string | null } {
  const lines = String(wt || '').split('\n');
  let topSection = '';
  let subSection = '';
  let subSubSection = '';
  let currentActorHeader = '';
  let infoboxImageName: string | null = null;
  let birthDateText: string | null = null;
  let deathDateText: string | null = null;

  for (const l of lines.slice(0, 70)) {
    const imgM = l.match(/\|\s*imagem\s*=\s*(.+)/i);
    if (imgM && imgM[1]?.trim()) {
      const candidate = imgM[1]
        .trim()
        .split('|')[0]
        .replace(/^(?:Arquivo|File)\s*:\s*/i, '')
        .trim();
      if (candidate && !/(prestigie|banner|logo|sem[_\s]?foto|placeholder)/i.test(candidate)) {
        infoboxImageName = candidate;
      }
    }
    const nascM = l.match(/\|\s*nascimento\s*=\s*(.+)/i);
    if (nascM && nascM[1]?.trim()) {
      const clean = cleanWikiLinkText(nascM[1]);
      if (clean) birthDateText = clean;
    }
    const falM = l.match(/\|\s*(falecimento|morte|data_morte)\s*=\s*(.+)/i);
    if (falM && falM[2]?.trim()) {
      const clean = cleanWikiLinkText(falM[2]);
      if (clean) deathDateText = clean;
    }
  }

  // Extract concise plain intro paragraph if available
  const introLines: string[] = [];
  let inInfobox = false;
  for (const l of lines) {
    const t = l.trim();
    if (t.startsWith('{{Infobox') || t.startsWith('{{infocaixa')) inInfobox = true;
    if (inInfobox) {
      if (t.endsWith('}}') && !t.includes('{{')) inInfobox = false;
      continue;
    }
    if (!t || t.startsWith('{{') || t.startsWith('[[File:') || t.startsWith('<gallery')) continue;
    if (t.startsWith('==')) break;
    const cleaned = cleanWikiLinkText(t);
    if (cleaned.length >= 25) {
      introLines.push(cleaned);
      if (introLines.join(' ').length >= 260) break;
    }
  }

  const works: FandomWorkCandidate[] = [];
  const seenWorkKeys = new Set<string>();
  const recurringActors: string[] = [];

  for (const rawLine of lines) {
    const t = rawLine.trim();
    if (/^==[^=].*==$/.test(t)) {
      topSection = cleanWikiLinkText(t.replace(/=/g, ''));
      subSection = '';
      subSubSection = '';
      currentActorHeader = '';
      continue;
    }
    if (/^===[^=].*===$/.test(t)) {
      subSection = cleanWikiLinkText(t.replace(/=/g, ''));
      subSubSection = '';
      if (!/^(filmes|s[eé]ries|anima[cç][õo]es|desenhos|animes|novelas|games|jogos|outros|document[aá]rios|vida pessoal)/i.test(subSection)) {
        currentActorHeader = subSection;
        if (currentActorHeader.length >= 3 && !recurringActors.includes(currentActorHeader)) {
          recurringActors.push(currentActorHeader);
        }
      } else {
        currentActorHeader = '';
      }
      continue;
    }
    if (/^====+/.test(t)) {
      subSubSection = cleanWikiLinkText(t.replace(/=/g, ''));
      if (!/^(filmes|longas|curtas|especiais|s[eé]ries|anima[cç][õo]es|desenhos|animes|novelas|outros|document[aá]rios)/i.test(subSubSection)) {
        currentActorHeader = subSubSection;
      }
      continue;
    }

    if (!t.startsWith('*')) continue;
    const item = t.replace(/^\*+\s*/, '');
    const ym = item.match(/^(.+?)\s*\((\d{4})(?:[^)]*)\)\s*(?:[-–—:]\s*(.+))?$/);
    if (!ym) continue;

    // Exclude multi-year spans like (2019-2025), which represent series
    if (/\(\d{4}\s*[-–—]\s*(?:\d{4}|presente|atual)/i.test(item)) continue;

    const secBlob = `${topSection} ${subSection} ${subSubSection}`.toLowerCase();
    const clearlyNotMovie =
      /(s[eé]ries|novelas|doramas|games|jogos|reality|web\s*s[eé]ries|desenhos animados|animes)/i.test(secBlob) &&
      !/(filmes|longas|anima[cç][õo]es|cinema|curtas|especiais)/i.test(secBlob);
    if (clearlyNotMovie) continue;

    const title = cleanWikiLinkText(ym[1]).replace(/\s*\(filme\)$/i, '').trim();
    const year = Number(ym[2]);
    const patterns = buildFandomTitlePatterns(title);
    if (!title || patterns.length === 0 || !Number.isFinite(year)) continue;

    const rawRole = ym[3] ? cleanWikiLinkText(ym[3]) : 'Voz / Dublagem';
    const character =
      currentActorHeader &&
      !rawRole.toLowerCase().includes(currentActorHeader.toLowerCase()) &&
      subSubSection.toLowerCase() !== 'outros'
        ? `${rawRole} (${currentActorHeader})`
        : rawRole;

    const dedupeKey = `${patterns[0]}::${year}`;
    if (seenWorkKeys.has(dedupeKey)) continue;
    seenWorkKeys.add(dedupeKey);

    works.push({
      name: `${title} (${year})`,
      patterns,
      year,
      character: character || 'Voz / Dublagem',
      section: subSubSection || subSection || topSection || 'Filmes',
    });
  }

  return {
    fandomPage,
    infoboxImageName,
    birthDateText,
    deathDateText,
    introSummary: introLines.join(' ').trim() || null,
    recurringActors: recurringActors.slice(0, 12),
    works,
  };
}

async function fetchJson(url: string, attempts = 3): Promise<any | null> {
  for (let attempt = 1; attempt <= attempts; attempt++) {
    try {
      const r = await fetch(url, {
        headers: {
          'User-Agent': 'CineCatalogWalkOfFame/1.0 (personal-movie-catalog)',
          Accept: 'application/json',
        },
        signal: AbortSignal.timeout(15000),
      });
      if (!r.ok) {
        if (r.status >= 500 && attempt < attempts) {
          await new Promise((res) => setTimeout(res, 500 * attempt));
          continue;
        }
        return null;
      }
      return await r.json();
    } catch {
      if (attempt < attempts) {
        await new Promise((res) => setTimeout(res, 500 * attempt));
        continue;
      }
      return null;
    }
  }
  return null;
}

export async function fetchFandomDubladorPage(searchName: string, preferredPage?: string): Promise<FandomDubladorParsed | null> {
  const candidateTitle = String(preferredPage || searchName || '').trim();
  if (!candidateTitle) return null;

  let resolvedTitle = candidateTitle.replace(/_/g, ' ');
  let parsedJson = await fetchJson(
    `${FANDOM_API_URL}?action=parse&page=${encodeURIComponent(candidateTitle)}&prop=wikitext&redirects=1&format=json`
  );

  if (!parsedJson || parsedJson.error) {
    const sr = await fetchJson(
      `${FANDOM_API_URL}?action=query&list=search&srsearch=${encodeURIComponent(searchName)}&format=json`
    );
    const hit = sr?.query?.search?.[0]?.title;
    if (hit) {
      resolvedTitle = String(hit);
      parsedJson = await fetchJson(
        `${FANDOM_API_URL}?action=parse&page=${encodeURIComponent(resolvedTitle)}&prop=wikitext&redirects=1&format=json`
      );
    }
  }

  const wt = parsedJson?.parse?.wikitext?.['*'];
  if (!wt || typeof wt !== 'string') return null;

  const finalPage = String(parsedJson?.parse?.title || resolvedTitle);
  const parsed = parseFandomDubladorWikitext(wt, finalPage);

  let fandomImageUrl: string | null = null;
  if (parsed.infoboxImageName) {
    const imgInfo = await fetchJson(
      `${FANDOM_API_URL}?action=query&titles=File:${encodeURIComponent(parsed.infoboxImageName)}&prop=imageinfo&iiprop=url&format=json`
    );
    const pages = imgInfo?.query?.pages || {};
    const firstPage: any = Object.values(pages)[0];
    if (firstPage?.imageinfo?.[0]?.url) {
      fandomImageUrl = String(firstPage.imageinfo[0].url);
    }
  }

  return {
    fandomPage: parsed.fandomPage,
    fandomImageUrl,
    birthDateText: parsed.birthDateText,
    deathDateText: parsed.deathDateText,
    introSummary: parsed.introSummary,
    recurringActors: parsed.recurringActors,
    works: parsed.works,
  };
}

export function matchesFandomWorkStrictly(movie: CatalogMovieLike, work: FandomWorkCandidate): boolean {
  const mTitles = [movie.title, movie.original_title].map(normalizeFandomTitleKey).filter(Boolean);
  if (mTitles.length === 0) return false;

  if (work.year && movie.release_year && Math.abs(Number(work.year) - Number(movie.release_year)) > 1) {
    return false;
  }

  const exactHit = (work.patterns || []).some((p) => mTitles.includes(p));
  if (!exactHit) return false;

  return matchCuratedCandidate(
    {
      title: movie.title,
      original_title: movie.original_title,
      release_year: movie.release_year,
    },
    {
      name: work.name,
      patterns: work.patterns,
      year: work.year ?? undefined,
    }
  );
}

export async function upsertFandomDubladorCacheRow(starId: string, parsed: FandomDubladorParsed): Promise<void> {
  await query(
    `
      INSERT INTO walk_of_fame_fandom_credits (
        star_id, fandom_page, fandom_image_url, birth_date_text, death_date_text, works_json, updated_at
      )
      VALUES ($1, $2, $3, $4, $5, $6::jsonb, CURRENT_TIMESTAMP)
      ON CONFLICT (star_id) DO UPDATE SET
        fandom_page = EXCLUDED.fandom_page,
        fandom_image_url = COALESCE(EXCLUDED.fandom_image_url, walk_of_fame_fandom_credits.fandom_image_url),
        birth_date_text = EXCLUDED.birth_date_text,
        death_date_text = EXCLUDED.death_date_text,
        works_json = EXCLUDED.works_json,
        updated_at = CURRENT_TIMESTAMP
    `,
    [
      starId,
      parsed.fandomPage,
      parsed.fandomImageUrl,
      parsed.birthDateText,
      parsed.deathDateText,
      JSON.stringify(parsed.works || []),
    ]
  );
}
