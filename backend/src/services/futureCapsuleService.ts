import axios from 'axios';
import { query } from '../config/database';
import { buildWalkOfFamePayload } from './walkOfFameService';

export const PERSONAL_CAPSULE_TAGS = [
  'Abuso Familiar',
  'Criança Malvada',
  'Em Família',
  'Emocionante',
  'Final Épico',
  'Gore',
  'Trágico',
  'Vilão',
] as const;

export type CapsuleReleaseChannel = 'cinema' | 'streaming' | 'digital';
export type CapsuleAlertKind = 'premiere' | 'digital_arrival';

export interface CriticConsensusCategory {
  id: 'tragedy' | 'cold' | 'divided' | 'solid' | 'acclaimed' | 'beloved';
  min: number;
  max: number;
  defaultScore: number;
  icon: string;
  label: string;
  desc: string;
}

export const CRITIC_CONSENSUS_CATEGORIES: CriticConsensusCategory[] = [
  {
    id: 'tragedy',
    min: 0,
    max: 29,
    defaultScore: 18,
    icon: '💀',
    label: 'Massa Falida',
    desc: 'A crítica vai massacrar sem piedade',
  },
  {
    id: 'cold',
    min: 30,
    max: 49,
    defaultScore: 40,
    icon: '🍅',
    label: 'Rejeição Fria',
    desc: 'Vai torcer o nariz com vontade',
  },
  {
    id: 'divided',
    min: 50,
    max: 64,
    defaultScore: 57,
    icon: '⚖️',
    label: 'Dividiu a Sala',
    desc: 'Metade aplaude, metade reclama',
  },
  {
    id: 'solid',
    min: 65,
    max: 76,
    defaultScore: 71,
    icon: '👍',
    label: 'Passou de Ano',
    desc: 'Aprovação sólida, sem exagero',
  },
  {
    id: 'acclaimed',
    min: 77,
    max: 89,
    defaultScore: 83,
    icon: '🔥',
    label: 'Muito Aclamado',
    desc: 'Os críticos vão elogiar forte',
  },
  {
    id: 'beloved',
    min: 90,
    max: 100,
    defaultScore: 94,
    icon: '👑',
    label: 'Os Críticos Vão Amar',
    desc: 'Média acima de 90 — aclamação geral!',
  },
];

export type CapsuleStatus = 'sealed' | 'ready_to_reveal' | 'revealed';
export type CapsuleStarTier =
  | 'colorful_2'
  | 'yellow_1_5'
  | 'yellow_1'
  | 'yellow_0_5'
  | 'none'
  | 'black_1'
  | 'black_2';

export type CapsuleSyncPhaseId =
  | 'stars_colorful_2'
  | 'stars_yellow_1_5'
  | 'stars_yellow_1'
  | 'stars_yellow_0_5'
  | 'stars_none'
  | 'stars_black_1'
  | 'stars_black_2';

export interface CapsuleSyncPhaseMeta {
  phaseId: CapsuleSyncPhaseId;
  starTier: CapsuleStarTier;
  icon: string;
  label: string;
  desc: string;
  isSynced: boolean;
}

export interface CapsuleTrophyMatchItem {
  id: string;
  title: string;
  icon: string;
  tier?: string;
  unlockedNow: boolean;
  increasedBy?: number;
}

export interface CapsuleAlbumMatchItem {
  id: string;
  name: string;
  icon: string;
  kind: string;
  percentage: number;
  statusTierKey: string;
}

export interface TemporalBridgeInfo {
  releaseLabel: string;
  watchedLabel: string;
  diffDays: number | null;
  diffText: string;
  badge: string;
  icon: string;
  phrase: string;
}

export interface SealBridgeInfo {
  sealedLabel: string;
  watchedLabel: string;
  diffDays: number;
  diffText: string;
  badge: string;
  icon: string;
  phrase: string;
}

export interface CapsuleRealSnapshot {
  movieId: number | null;
  tmdbId: number | null;
  title: string;
  originalTitle: string | null;
  releaseYear: number | null;
  releaseDate: string | null;
  watchedAt: string | null;
  monthSeen: number | null;
  yearSeen: number | null;
  posterUrl: string | null;
  userRating: number;
  imdbRating: number | null;
  metacriticScore: number | null;
  rottenTomatoesScore: number | null;
  criticAvg100: number | null;
  platform: string | null;
  isCinema: boolean;
  personalTags: string[];
  allTags: string[];
  trophies: {
    unlockedCount: number;
    progressedCount: number;
    totalCount: number;
    items: CapsuleTrophyMatchItem[];
  };
  album: {
    totalCount: number;
    items: CapsuleAlbumMatchItem[];
  };
  totalMilestones: number;
}

export interface CapsuleDuelResult {
  accuracy: number;
  phaseId: CapsuleSyncPhaseId;
  phaseIcon: string;
  phaseLabel: string;
  phaseDesc: string;
  isSynced: boolean;
  waitDays: number;
  stamp: {
    id: string;
    icon: string;
    label: string;
    tone: string;
  };
  secondaryStamps: Array<{
    id: string;
    icon: string;
    label: string;
  }>;
  userJudge: {
    predicted: number;
    real: number;
    diff: number;
    signedDelta: number;
    score: number;
  };
  critics: {
    active: boolean;
    predictedAvg: number | null;
    predictedCategory: CriticConsensusCategory | null;
    realAvg: number | null;
    realCategory: CriticConsensusCategory | null;
    categoryHit: boolean;
    diff: number | null;
    signedDelta: number | null;
    score: number | null;
    breakdown: {
      imdbRating: number | null;
      metacriticScore: number | null;
      rottenTomatoesScore: number | null;
    };
  };
  userScore: number;
  userDiff: number;
  userSignedDelta: number;
  criticsScore: number | null;
  criticsAvgError100: number | null;
  cinema: {
    predicted: boolean;
    real: boolean;
    hit: boolean;
    score: number;
  };
  tags: {
    predicted: string[];
    real: string[];
    hits: string[];
    missed: string[];
    plotTwists: string[];
    score: number;
  };
  milestones: {
    predictedTrophies: number;
    realTrophies: number;
    trophiesScore: number;
    predictedAlbum: number;
    realAlbum: number;
    albumScore: number;
    predictedTotal: number;
    realTotal: number;
    totalScore: number;
    score: number;
  };
  temporalBridge: TemporalBridgeInfo;
  sealBridge: SealBridgeInfo;
  verdictNote: string;
}

let futureCapsulesTableEnsured = false;

export function normalizeCompareStr(raw: unknown): string {
  return String(raw || '')
    .trim()
    .replace(/^["']|["']$/g, '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/\s+/g, ' ');
}

const PERSONAL_TAG_CANONICAL_BY_NORM = new Map<string, string>(
  PERSONAL_CAPSULE_TAGS.map((t) => [normalizeCompareStr(t), t])
);

export function extractCanonicalPersonalTags(rawTags: unknown): string[] {
  const arr = Array.isArray(rawTags)
    ? rawTags
    : typeof rawTags === 'string'
      ? rawTags.split(/[,;|]+/)
      : [];
  const seen = new Set<string>();
  const out: string[] = [];
  for (const item of arr) {
    const canon = PERSONAL_TAG_CANONICAL_BY_NORM.get(normalizeCompareStr(item));
    if (canon && !seen.has(canon)) {
      seen.add(canon);
      out.push(canon);
    }
  }
  return out;
}

export function isPlatformCinema(platform: unknown): boolean {
  const norm = normalizeCompareStr(platform);
  if (!norm) return false;
  return /cinema|imax|telona|sala de cinema/.test(norm);
}

function parseNullableNum(val: unknown): number | null {
  if (val === null || val === undefined || String(val).trim() === '') return null;
  const normalized = String(val).trim().replace(',', '.');
  const num = Number(normalized);
  return Number.isFinite(num) ? num : null;
}

function clamp(n: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, n));
}

export function resolveCriticCategory(score100: number | null): CriticConsensusCategory | null {
  if (score100 === null || !Number.isFinite(score100)) return null;
  const s = clamp(Math.round(score100), 0, 100);
  return (
    CRITIC_CONSENSUS_CATEGORIES.find((c) => s >= c.min && s <= c.max) ||
    CRITIC_CONSENSUS_CATEGORIES[CRITIC_CONSENSUS_CATEGORIES.length - 1]
  );
}

export function computeUnifiedCriticAvg100(
  imdbRating: unknown,
  metacriticScore: unknown,
  rottenTomatoesScore: unknown
): number | null {
  const rawImdb = parseNullableNum(imdbRating);
  const rawMeta = parseNullableNum(metacriticScore);
  const rawRotten = parseNullableNum(rottenTomatoesScore);

  const imdb100 = rawImdb !== null && rawImdb > 0 ? Math.min(100, rawImdb * 10) : null;
  const meta100 = rawMeta !== null && rawMeta > 0 ? Math.min(100, rawMeta) : null;
  const rotten100 = rawRotten !== null && rawRotten >= 0 ? Math.min(100, rawRotten) : null;

  const scores = [imdb100, meta100, rotten100].filter((v): v is number => v !== null);
  if (scores.length === 0) return null;
  return Number((scores.reduce((a, b) => a + b, 0) / scores.length).toFixed(1));
}

const MONTH_ABBR_PT = ['Jan', 'Fev', 'Mar', 'Abr', 'Mai', 'Jun', 'Jul', 'Ago', 'Set', 'Out', 'Nov', 'Dez'];

function formatDateYmdPt(ymd: string): string {
  const m = String(ymd || '').trim().match(/^(\d{4})-(\d{2})-(\d{2})/);
  if (!m) return ymd;
  return `${m[3]}/${m[2]}/${m[1]}`;
}

function parseYmdToUtcDate(ymd: string | null | undefined): Date | null {
  if (!ymd) return null;
  const m = String(ymd).trim().match(/^(\d{4})-(\d{2})-(\d{2})/);
  if (!m) return null;
  const dt = new Date(Date.UTC(Number(m[1]), Number(m[2]) - 1, Number(m[3])));
  return Number.isNaN(dt.getTime()) ? null : dt;
}

function formatDiffDurationPt(diffDays: number): string {
  if (diffDays < 0) {
    const abs = Math.abs(diffDays);
    if (abs <= 1) return '1 dia antes da estreia';
    if (abs < 30) return `${abs} dias antes da estreia`;
    const m = Math.round(abs / 30);
    return `${m} ${m === 1 ? 'mês' : 'meses'} antes da estreia`;
  }
  if (diffDays === 0) return 'No mesmo dia do lançamento';
  if (diffDays === 1) return '1 dia depois';
  if (diffDays < 30) return `${diffDays} dias depois`;

  const totalMonths = Math.floor(diffDays / 30.4375);
  const years = Math.floor(totalMonths / 12);
  const remMonths = totalMonths % 12;

  if (years === 0) {
    const remDays = Math.max(0, Math.round(diffDays - totalMonths * 30.4375));
    if (totalMonths === 1 && remDays < 7) return '1 mês depois';
    if (totalMonths <= 2 && remDays >= 7) {
      return `${totalMonths} ${totalMonths === 1 ? 'mês' : 'meses'} e ${remDays}d depois`;
    }
    return `${totalMonths} ${totalMonths === 1 ? 'mês' : 'meses'} depois`;
  }
  if (remMonths === 0) {
    return `${years} ${years === 1 ? 'ano' : 'anos'} depois`;
  }
  return `${years} ${years === 1 ? 'ano' : 'anos'} e ${remMonths} ${remMonths === 1 ? 'mês' : 'meses'} depois`;
}

function parseWatchedTimeline(params: {
  watchedAt?: string | Date | null;
  monthSeen?: number | null;
  yearSeen?: number | null;
}): { watchedUtc: Date; watchedLabel: string } {
  const watchedRaw = params.watchedAt ? new Date(params.watchedAt) : new Date();
  const safeWatched = Number.isNaN(watchedRaw.getTime()) ? new Date() : watchedRaw;

  const ySeen = params.yearSeen ? Number(params.yearSeen) : safeWatched.getFullYear();
  const mSeen = params.monthSeen ? Number(params.monthSeen) : safeWatched.getMonth() + 1;

  const sameMonthAsWatchedAt =
    ySeen === safeWatched.getFullYear() && mSeen === safeWatched.getMonth() + 1;

  const watchedUtc = sameMonthAsWatchedAt
    ? new Date(Date.UTC(safeWatched.getFullYear(), safeWatched.getMonth(), safeWatched.getDate()))
    : new Date(Date.UTC(ySeen, clamp(mSeen, 1, 12) - 1, 15));

  const watchedLabel = sameMonthAsWatchedAt
    ? `${String(safeWatched.getDate()).padStart(2, '0')}/${String(safeWatched.getMonth() + 1).padStart(2, '0')}/${safeWatched.getFullYear()}`
    : `${MONTH_ABBR_PT[clamp(mSeen, 1, 12) - 1]}/${ySeen}`;

  return { watchedUtc, watchedLabel };
}

export function buildTemporalBridge(params: {
  releaseDate?: string | null;
  releaseYear?: number | null;
  watchedAt?: string | Date | null;
  monthSeen?: number | null;
  yearSeen?: number | null;
}): TemporalBridgeInfo {
  const cleanRelDate =
    params.releaseDate && /^\d{4}-\d{2}-\d{2}/.test(String(params.releaseDate).trim())
      ? String(params.releaseDate).trim().slice(0, 10)
      : null;
  const relYear = params.releaseYear ? Number(params.releaseYear) : cleanRelDate ? Number(cleanRelDate.slice(0, 4)) : null;

  const relUtc = cleanRelDate
    ? parseYmdToUtcDate(cleanRelDate)
    : relYear
      ? new Date(Date.UTC(relYear, 5, 15))
      : null;
  const releaseLabel = cleanRelDate
    ? formatDateYmdPt(cleanRelDate)
    : relYear
      ? String(relYear)
      : 'Data desconhecida';

  const { watchedUtc, watchedLabel } = parseWatchedTimeline(params);

  if (!relUtc) {
    return {
      releaseLabel,
      watchedLabel,
      diffDays: null,
      diffText: 'Sem data oficial de estreia',
      badge: 'Ponte Registrada',
      icon: '🌉',
      phrase: `Sessão registrada em ${watchedLabel} — pronta para entrar na sua história!`,
    };
  }

  const diffDays = Math.round((watchedUtc.getTime() - relUtc.getTime()) / 86400000);
  const diffText = formatDiffDurationPt(diffDays);

  if (diffDays < 0) {
    return {
      releaseLabel,
      watchedLabel,
      diffDays,
      diffText,
      badge: 'Viajante do Tempo',
      icon: '⚡',
      phrase: 'Uau — assistiu antes mesmo da data oficial de estreia! Acesso VIP de festival?',
    };
  }
  if (diffDays <= 7) {
    return {
      releaseLabel,
      watchedLabel,
      diffDays,
      diffText,
      badge: 'Direto da Estreia',
      icon: '🔥',
      phrase: 'Quentinho da estreia! Você não deixou passar nem uma semana do lançamento.',
    };
  }
  if (diffDays <= 45) {
    return {
      releaseLabel,
      watchedLabel,
      diffDays,
      diffText,
      badge: 'Saiu do Forno',
      icon: '🥐',
      phrase: 'Uau, viu o filme assim que saiu do forno! A pipoca do lançamento mal esfriou.',
    };
  }
  if (diffDays <= 135) {
    return {
      releaseLabel,
      watchedLabel,
      diffDays,
      diffText,
      badge: 'Na Janela do Hype',
      icon: '🍿',
      phrase: 'Ainda estava fresco nas conversas quando você deu o play!',
    };
  }
  if (diffDays <= 300) {
    return {
      releaseLabel,
      watchedLabel,
      diffDays,
      diffText,
      badge: 'Mesma Safra',
      icon: '🎬',
      phrase: 'Ainda no primeiro ano de vida do filme — sem deixar a poeira acumular.',
    };
  }
  if (diffDays <= 580) {
    return {
      releaseLabel,
      watchedLabel,
      diffDays,
      diffText,
      badge: 'Um Ano de Estrada',
      icon: '⏳',
      phrase: 'Um ano talvez não seja muita coisa... já deu tempo do hype baixar para julgar de cabeça fria.',
    };
  }
  if (diffDays <= 1460) {
    return {
      releaseLabel,
      watchedLabel,
      diffDays,
      diffText,
      badge: 'Descansou na Adega',
      icon: '🍷',
      phrase: 'Alguns anos na estante — deixou o filme maturar antes da sessão.',
    };
  }
  if (diffDays <= 3650) {
    return {
      releaseLabel,
      watchedLabel,
      diffDays,
      diffText,
      badge: 'Resgate de Outra Fase',
      icon: '📼',
      phrase: 'Já fazia parte de outro capítulo do cinema quando você foi resgatar!',
    };
  }
  if (diffDays <= 7300) {
    return {
      releaseLabel,
      watchedLabel,
      diffDays,
      diffText,
      badge: 'Ponte Entre Décadas',
      icon: '🕰️',
      phrase: 'Mais de uma década entre o lançamento no mundo e o momento em que cruzou a sua tela!',
    };
  }
  return {
    releaseLabel,
    watchedLabel,
    diffDays,
    diffText,
    badge: 'Arqueologia Cinéfila',
    icon: '🏛️',
    phrase: 'Mais de 20 anos de história! Um clássico de outro tempo finalmente entrou no seu catálogo.',
  };
}

export function buildSealBridge(params: {
  sealedAt?: string | Date | null;
  watchedAt?: string | Date | null;
  monthSeen?: number | null;
  yearSeen?: number | null;
}): SealBridgeInfo {
  const sealedRaw = params.sealedAt ? new Date(params.sealedAt) : new Date();
  const safeSealed = Number.isNaN(sealedRaw.getTime()) ? new Date() : sealedRaw;
  const sealedUtc = new Date(
    Date.UTC(safeSealed.getFullYear(), safeSealed.getMonth(), safeSealed.getDate())
  );
  const sealedLabel = `${String(safeSealed.getDate()).padStart(2, '0')}/${String(
    safeSealed.getMonth() + 1
  ).padStart(2, '0')}/${safeSealed.getFullYear()}`;

  const { watchedUtc, watchedLabel } = parseWatchedTimeline(params);
  const diffDays = Math.round((watchedUtc.getTime() - sealedUtc.getTime()) / 86400000);

  if (diffDays < 0) {
    return {
      sealedLabel,
      watchedLabel,
      diffDays,
      diffText: 'Sessão anterior ao selo',
      badge: 'Regresso no Tempo',
      icon: '🕰️',
      phrase: 'Você registrou uma sessão com data anterior ao momento em que selou esta aposta!',
    };
  }
  if (diffDays === 0) {
    return {
      sealedLabel,
      watchedLabel,
      diffDays: 0,
      diffText: 'No mesmo dia do selo',
      badge: 'Pressentimento Imediato',
      icon: '⚡',
      phrase: 'Mal fechou o selo da cápsula e no mesmo dia já apertou o play para tirar a prova!',
    };
  }
  const diffText = formatDiffDurationPt(diffDays);
  if (diffDays <= 6) {
    return {
      sealedLabel,
      watchedLabel,
      diffDays,
      diffText,
      badge: 'Mesma Semana',
      icon: '📅',
      phrase: 'Profecia de curto alcance: poucos dias entre selar seu palpite e assistir o filme.',
    };
  }
  if (diffDays <= 29) {
    return {
      sealedLabel,
      watchedLabel,
      diffDays,
      diffText,
      badge: 'Semanas no Cofre',
      icon: '🌙',
      phrase: 'Algumas semanas maturando — o selo guardou suas expectativas intactas até a sessão.',
    };
  }
  if (diffDays <= 179) {
    return {
      sealedLabel,
      watchedLabel,
      diffDays,
      diffText,
      badge: 'Guarda Paciente',
      icon: '⏳',
      phrase: 'Meses esperando no cofre... você ainda lembrava exatamente do que tinha apostado?',
    };
  }
  if (diffDays <= 364) {
    return {
      sealedLabel,
      watchedLabel,
      diffDays,
      diffText,
      badge: 'Quase Um Ano Selada',
      icon: '🗓️',
      phrase: 'Quase uma volta inteira no calendário entre o seu palpite e a sessão real!',
    };
  }
  return {
    sealedLabel,
    watchedLabel,
    diffDays,
    diffText,
    badge: 'Cápsula de Outra Era',
    icon: '🏛️',
    phrase: 'Mais de um ano fechada no escuro — verdadeiro recado enviado por outra versão sua!',
  };
}

export async function ensureFutureCapsulesTable(): Promise<void> {
  if (futureCapsulesTableEnsured) return;
  await query(`
    CREATE TABLE IF NOT EXISTS future_capsules (
      id SERIAL PRIMARY KEY,
      tmdb_id INTEGER NULL,
      title VARCHAR(255) NOT NULL,
      original_title VARCHAR(255) NULL,
      release_year INTEGER NULL,
      release_date VARCHAR(20) NULL,
      poster_url TEXT NULL,
      sealed_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT CURRENT_TIMESTAMP,
      predicted_user_rating NUMERIC NOT NULL,
      predicted_critic_avg NUMERIC NULL,
      predicted_imdb_rating NUMERIC NULL,
      predicted_metacritic_score INTEGER NULL,
      predicted_rotten_tomatoes_score INTEGER NULL,
      predicted_cinema BOOLEAN NOT NULL DEFAULT FALSE,
      predicted_tags JSONB NOT NULL DEFAULT '[]'::jsonb,
      predicted_trophies_count INTEGER NOT NULL DEFAULT 0,
      predicted_album_count INTEGER NOT NULL DEFAULT 0,
      predicted_total_milestones INTEGER NOT NULL DEFAULT 0,
      note_to_future TEXT NULL,
      reply_from_future TEXT NULL,
      replied_at TIMESTAMP WITH TIME ZONE NULL,
      secret_mode BOOLEAN NOT NULL DEFAULT TRUE,
      status VARCHAR(24) NOT NULL DEFAULT 'sealed',
      matched_movie_id INTEGER NULL REFERENCES movies(id) ON DELETE SET NULL,
      matched_at TIMESTAMP WITH TIME ZONE NULL,
      revealed_at TIMESTAMP WITH TIME ZONE NULL,
      real_snapshot_json JSONB NULL,
      duel_result_json JSONB NULL,
      is_lab BOOLEAN NOT NULL DEFAULT FALSE,
      created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT CURRENT_TIMESTAMP,
      updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT CURRENT_TIMESTAMP
    );

    ALTER TABLE future_capsules ADD COLUMN IF NOT EXISTS release_date VARCHAR(20) NULL;
    ALTER TABLE future_capsules ADD COLUMN IF NOT EXISTS predicted_critic_avg NUMERIC NULL;
    ALTER TABLE future_capsules ADD COLUMN IF NOT EXISTS reply_from_future TEXT NULL;
    ALTER TABLE future_capsules ADD COLUMN IF NOT EXISTS replied_at TIMESTAMP WITH TIME ZONE NULL;
    ALTER TABLE future_capsules ADD COLUMN IF NOT EXISTS release_alert_dismissed_at TIMESTAMP WITH TIME ZONE NULL;
    ALTER TABLE future_capsules ADD COLUMN IF NOT EXISTS release_alert_snoozed_until TIMESTAMP WITH TIME ZONE NULL;
    ALTER TABLE future_capsules ADD COLUMN IF NOT EXISTS lab_simulated_alert BOOLEAN NOT NULL DEFAULT FALSE;
    ALTER TABLE future_capsules ADD COLUMN IF NOT EXISTS release_channel VARCHAR(24) NULL;
    ALTER TABLE future_capsules ADD COLUMN IF NOT EXISTS release_provider VARCHAR(120) NULL;
    ALTER TABLE future_capsules ADD COLUMN IF NOT EXISTS digital_release_date VARCHAR(20) NULL;
    ALTER TABLE future_capsules ADD COLUMN IF NOT EXISTS watch_providers_br JSONB NOT NULL DEFAULT '[]'::jsonb;
    ALTER TABLE future_capsules ADD COLUMN IF NOT EXISTS notify_on_digital BOOLEAN NOT NULL DEFAULT FALSE;
    ALTER TABLE future_capsules ADD COLUMN IF NOT EXISTS digital_alert_dismissed_at TIMESTAMP WITH TIME ZONE NULL;
    ALTER TABLE future_capsules ADD COLUMN IF NOT EXISTS digital_alert_snoozed_until TIMESTAMP WITH TIME ZONE NULL;
    ALTER TABLE future_capsules ADD COLUMN IF NOT EXISTS lab_simulated_digital_alert BOOLEAN NOT NULL DEFAULT FALSE;

    CREATE INDEX IF NOT EXISTS idx_future_capsules_status
      ON future_capsules (status);

    CREATE INDEX IF NOT EXISTS idx_future_capsules_tmdb_id
      ON future_capsules (tmdb_id);
  `);
  futureCapsulesTableEnsured = true;
}

function scoreCountProximity(pred: number, real: number): number {
  const p = Math.max(0, Math.round(Number(pred) || 0));
  const r = Math.max(0, Math.round(Number(real) || 0));
  if (p === r) return 100;
  const denom = Math.max(2, p, r);
  return Math.max(0, Math.round(100 - (Math.abs(p - r) / denom) * 100));
}

export function resolveSyncPhaseMeta(accuracy: number): CapsuleSyncPhaseMeta {
  const acc = Number(accuracy || 0);
  if (acc >= 90) {
    return {
      phaseId: 'stars_colorful_2',
      starTier: 'colorful_2',
      icon: '🌟🌟',
      label: '2 Estrelas Coloridas',
      desc: 'Acima de 90% — previsão quase cirúrgica em todos os atributos!',
      isSynced: true,
    };
  }
  if (acc >= 80) {
    return {
      phaseId: 'stars_yellow_1_5',
      starTier: 'yellow_1_5',
      icon: '⭐✨',
      label: '1,5 Estrela Amarela',
      desc: 'Entre 80% e 89% — leitura muito forte da sua sessão real.',
      isSynced: true,
    };
  }
  if (acc >= 70) {
    return {
      phaseId: 'stars_yellow_1',
      starTier: 'yellow_1',
      icon: '⭐',
      label: '1 Estrela Amarela',
      desc: 'Entre 70% e 79% — boa sintonia na maioria das comparações.',
      isSynced: true,
    };
  }
  if (acc >= 60) {
    return {
      phaseId: 'stars_yellow_0_5',
      starTier: 'yellow_0_5',
      icon: '🌗',
      label: 'Meia Estrela Amarela',
      desc: 'Entre 60% e 69% — você pegou o rumo certo da sessão.',
      isSynced: true,
    };
  }
  if (acc > 40) {
    return {
      phaseId: 'stars_none',
      starTier: 'none',
      icon: '➖',
      label: 'Sem Estrelas',
      desc: 'Entre 41% e 59% — zona neutra, metade acerto e metade surpresa.',
      isSynced: false,
    };
  }
  if (acc > 25) {
    return {
      phaseId: 'stars_black_1',
      starTier: 'black_1',
      icon: '🖤',
      label: '1 Estrela Preta',
      desc: 'Entre 26% e 40% — o filme real fugiu bem do que você imaginou.',
      isSynced: false,
    };
  }
  return {
    phaseId: 'stars_black_2',
    starTier: 'black_2',
    icon: '🖤🖤',
    label: '2 Estrelas Pretas',
    desc: '25% ou menos — reviravolta total em relação ao que você apostou!',
    isSynced: false,
  };
}

function buildCapsuleVerdictNote(params: {
  accuracy: number;
  userDiff: number;
  userSignedDelta: number;
  cinemaHit: boolean;
  predictedCinema: boolean;
  tagHitsCount: number;
  predTagsCount: number;
  plotTwistsCount: number;
  criticsDiff: number | null;
  waitDays: number;
}): string {
  const {
    accuracy,
    userDiff,
    userSignedDelta,
    cinemaHit,
    predictedCinema,
    tagHitsCount,
    predTagsCount,
    plotTwistsCount,
    criticsDiff,
    waitDays,
  } = params;

  if (accuracy >= 92) {
    return 'Sintonia impressionante! Seu Eu do Passado praticamente previu a sessão frame por frame.';
  }
  if (userSignedDelta <= -2.0) {
    return `Expectativa lá em cima, realidade lá embaixo: sua nota caiu ${Math.abs(userSignedDelta).toFixed(2)} pts quando o filme acabou.`;
  }
  if (userSignedDelta >= 2.0) {
    return `Ótima surpresa! Você entrou com o pé atrás e deu +${userSignedDelta.toFixed(2)} pontos acima do chute inicial.`;
  }
  if (!cinemaHit && predictedCinema) {
    return 'Prometeu sessão na telona do cinema... e na hora H acabou vendo de outro lugar.';
  }
  if (criticsDiff !== null && criticsDiff >= 30) {
    return 'Sua leitura e a média oficial dos críticos seguiram direções opostas neste filme.';
  }
  if (plotTwistsCount >= 2) {
    return `Virada de roteiro: ${plotTwistsCount} tag(s) que você nem cogitava surgiram na sessão real!`;
  }
  if (userDiff <= 0.35 && tagHitsCount >= Math.max(1, predTagsCount)) {
    return 'Cirúrgico! Cravou a própria nota quase na casa decimal e acertou em cheio a atmosfera do filme.';
  }
  if (waitDays >= 180) {
    return `Depois de ${waitDays} dias guardada no cofre, a cápsula finalmente cruzou com o filme real.`;
  }
  if (accuracy >= 68) {
    return 'Boa sintonia temporal — a maior parte das suas apostas passou bem perto da realidade.';
  }
  return 'A sessão real fugiu do roteiro imaginado — ótimo contraste para calibrar suas próximas cápsulas!';
}

function resolvePredictedCriticAvg(capsuleRow: any): number | null {
  const direct = parseNullableNum(capsuleRow.predicted_critic_avg);
  if (direct !== null) return clamp(Number(direct.toFixed(1)), 0, 100);
  // Fallback para cápsulas criadas antes da unificação
  return computeUnifiedCriticAvg100(
    capsuleRow.predicted_imdb_rating,
    capsuleRow.predicted_metacritic_score,
    capsuleRow.predicted_rotten_tomatoes_score
  );
}

export function computeCapsuleDuelResult(
  capsuleRow: any,
  real: CapsuleRealSnapshot,
  overrideNow?: Date
): CapsuleDuelResult {
  const predUser = clamp(Number(capsuleRow.predicted_user_rating) || 0, 0, 10);
  const realUser = clamp(Number(real.userRating) || 0, 0, 10);
  const userDiff = Math.abs(predUser - realUser);
  const userSignedDelta = Number((realUser - predUser).toFixed(3));
  const userScore = Math.max(0, Math.round(100 - userDiff * 20));

  const predCriticAvg = resolvePredictedCriticAvg(capsuleRow);
  const realCriticAvg =
    parseNullableNum(real.criticAvg100) ??
    computeUnifiedCriticAvg100(real.imdbRating, real.metacriticScore, real.rottenTomatoesScore);

  const predictedCriticCat = resolveCriticCategory(predCriticAvg);
  const realCriticCat = resolveCriticCategory(realCriticAvg);
  const criticsActive = predCriticAvg !== null && realCriticAvg !== null;

  const criticsDiff = criticsActive
    ? Number(Math.abs(predCriticAvg - realCriticAvg).toFixed(1))
    : null;
  const criticsSignedDelta = criticsActive
    ? Number((realCriticAvg - predCriticAvg).toFixed(1))
    : null;
  const criticsScore = criticsDiff !== null ? Math.max(0, Math.round(100 - criticsDiff * 1.4)) : null;
  const categoryHit = Boolean(
    predictedCriticCat && realCriticCat && predictedCriticCat.id === realCriticCat.id
  );

  const predCinema = Boolean(capsuleRow.predicted_cinema);
  const realCinema = Boolean(real.isCinema);
  const cinemaHit = predCinema === realCinema;
  const cinemaScore = cinemaHit ? 100 : 0;

  const predTags = extractCanonicalPersonalTags(capsuleRow.predicted_tags || []);
  const realTags = extractCanonicalPersonalTags(real.personalTags || []);
  const predSet = new Set(predTags);
  const realSet = new Set(realTags);

  const hits = predTags.filter((t) => realSet.has(t));
  const missed = predTags.filter((t) => !realSet.has(t));
  const plotTwists = realTags.filter((t) => !predSet.has(t));

  const tagsScore =
    predTags.length === 0 && realTags.length === 0
      ? 100
      : Math.round(((2 * hits.length) / (predTags.length + realTags.length)) * 100);

  const predTrophies = Math.max(0, Math.round(Number(capsuleRow.predicted_trophies_count) || 0));
  const predAlbum = Math.max(0, Math.round(Number(capsuleRow.predicted_album_count) || 0));
  const predTotal = Math.max(0, Math.round(Number(capsuleRow.predicted_total_milestones) || 0));

  const realTrophies = Math.max(0, Math.round(Number(real.trophies?.totalCount) || 0));
  const realAlbum = Math.max(0, Math.round(Number(real.album?.totalCount) || 0));
  const realTotal = Math.max(0, Math.round(Number(real.totalMilestones) || realTrophies + realAlbum));

  const trophiesScore = scoreCountProximity(predTrophies, realTrophies);
  const albumScore = scoreCountProximity(predAlbum, realAlbum);
  const totalMilestoneScore = scoreCountProximity(predTotal, realTotal);
  const milestonesScore = Math.round((trophiesScore + albumScore + totalMilestoneScore) / 3);

  const weightedParts: Array<{ score: number; weight: number }> = [
    { score: userScore, weight: 32 },
    { score: tagsScore, weight: 24 },
    { score: milestonesScore, weight: 20 },
    { score: cinemaScore, weight: 14 },
    ...(criticsScore !== null ? [{ score: criticsScore, weight: 10 }] : []),
  ];
  const totalWeight = weightedParts.reduce((s, p) => s + p.weight, 0);
  const accuracy = Math.round(
    weightedParts.reduce((s, p) => s + p.score * p.weight, 0) / Math.max(1, totalWeight)
  );

  const phaseMeta = resolveSyncPhaseMeta(accuracy);

  const sealedAtMs = capsuleRow.sealed_at ? new Date(capsuleRow.sealed_at).getTime() : Date.now();
  const refEndMs = (
    overrideNow || (capsuleRow.revealed_at ? new Date(capsuleRow.revealed_at) : new Date())
  ).getTime();
  const waitDays = Math.max(0, Math.floor((refEndMs - sealedAtMs) / 86400000));

  const temporalBridge = buildTemporalBridge({
    releaseDate: real.releaseDate || capsuleRow.release_date || null,
    releaseYear: real.releaseYear ?? capsuleRow.release_year ?? null,
    watchedAt: real.watchedAt || capsuleRow.matched_at || overrideNow || new Date(),
    monthSeen: real.monthSeen ?? null,
    yearSeen: real.yearSeen ?? null,
  });

  const sealBridge = buildSealBridge({
    sealedAt: capsuleRow.sealed_at || new Date(),
    watchedAt: real.watchedAt || capsuleRow.matched_at || overrideNow || new Date(),
    monthSeen: real.monthSeen ?? null,
    yearSeen: real.yearSeen ?? null,
  });

  const secondaryStamps: Array<{ id: string; icon: string; label: string }> = [];
  if (userDiff <= 0.35) secondaryStamps.push({ id: 'bullseye_user', icon: '🎯', label: 'Na Mosca (Nota)' });
  if (categoryHit) secondaryStamps.push({ id: 'critic_tier_hit', icon: '🍅', label: 'Acertou Faixa da Crítica' });
  if (userSignedDelta <= -2.0) secondaryStamps.push({ id: 'hype_drop', icon: '📉', label: 'Queda de Nota' });
  if (userSignedDelta >= 2.0) secondaryStamps.push({ id: 'pleasant_surprise', icon: '💎', label: 'Língua Queimada' });
  if (!cinemaHit && predCinema) secondaryStamps.push({ id: 'theater_skip', icon: '🍿', label: 'Fuga da Telona' });
  if (cinemaHit && predCinema) secondaryStamps.push({ id: 'vip_cinema', icon: '🎟️', label: 'Promessa da Telona' });
  if (hits.length >= 2 && missed.length === 0 && plotTwists.length === 0) {
    secondaryStamps.push({ id: 'soul_reader', icon: '🏷️', label: 'Leitor de Almas' });
  }
  if (Math.abs(predTotal - realTotal) <= 1 && realTotal > 0) {
    secondaryStamps.push({ id: 'milestone_seer', icon: '🔮', label: 'Previu os Marcos' });
  }
  if (
    criticsActive &&
    predUser >= 7.5 &&
    realUser >= 7.5 &&
    Number(predCriticAvg) < 65 &&
    Number(realCriticAvg) < 65
  ) {
    secondaryStamps.push({ id: 'cult_oracle', icon: '⚖️', label: 'Previu Diamante Cult' });
  }

  let primaryStamp = {
    id: 'balanced_call',
    icon: phaseMeta.icon,
    label: phaseMeta.label.toUpperCase(),
    tone: phaseMeta.isSynced
      ? 'border-emerald-400/60 bg-emerald-500/20 text-emerald-200'
      : 'border-rose-400/60 bg-rose-500/20 text-rose-200',
  };

  if (phaseMeta.starTier === 'colorful_2') {
    primaryStamp = {
      id: 'stars_colorful_2',
      icon: '🌟',
      label: 'DUAS ESTRELAS COLORIDAS',
      tone: 'border-amber-300/80 bg-amber-500/25 text-amber-100',
    };
  } else if (userSignedDelta <= -2.0) {
    primaryStamp = {
      id: 'hype_drop',
      icon: '📉',
      label: 'QUEDA DE EXPECTATIVA',
      tone: 'border-rose-400/75 bg-rose-600/25 text-rose-100',
    };
  } else if (userSignedDelta >= 2.0) {
    primaryStamp = {
      id: 'pleasant_surprise',
      icon: '⚡',
      label: 'REVIRAVOLTA REAL',
      tone: 'border-cyan-400/75 bg-cyan-500/25 text-cyan-100',
    };
  } else if (userDiff <= 0.35 && accuracy >= 75) {
    primaryStamp = {
      id: 'bullseye',
      icon: '🎯',
      label: 'TIRO CERTEIRO',
      tone: 'border-emerald-300/75 bg-emerald-500/25 text-emerald-100',
    };
  } else if (phaseMeta.starTier === 'black_2') {
    primaryStamp = {
      id: 'stars_black_2',
      icon: '🖤',
      label: 'DUAS ESTRELAS PRETAS',
      tone: 'border-zinc-400/65 bg-zinc-900/90 text-zinc-200',
    };
  }

  const verdictNote = buildCapsuleVerdictNote({
    accuracy,
    userDiff,
    userSignedDelta,
    cinemaHit,
    predictedCinema: predCinema,
    tagHitsCount: hits.length,
    predTagsCount: predTags.length,
    plotTwistsCount: plotTwists.length,
    criticsDiff,
    waitDays,
  });

  return {
    accuracy,
    phaseId: phaseMeta.phaseId,
    phaseIcon: phaseMeta.icon,
    phaseLabel: phaseMeta.label,
    phaseDesc: phaseMeta.desc,
    isSynced: phaseMeta.isSynced,
    waitDays,
    stamp: primaryStamp,
    secondaryStamps,
    userJudge: {
      predicted: Number(predUser.toFixed(3)),
      real: Number(realUser.toFixed(3)),
      diff: Number(userDiff.toFixed(3)),
      signedDelta: userSignedDelta,
      score: userScore,
    },
    critics: {
      active: criticsActive,
      predictedAvg: predCriticAvg,
      predictedCategory: predictedCriticCat,
      realAvg: realCriticAvg,
      realCategory: realCriticCat,
      categoryHit,
      diff: criticsDiff,
      signedDelta: criticsSignedDelta,
      score: criticsScore,
      breakdown: {
        imdbRating: parseNullableNum(real.imdbRating),
        metacriticScore: parseNullableNum(real.metacriticScore),
        rottenTomatoesScore: parseNullableNum(real.rottenTomatoesScore),
      },
    },
    userScore,
    userDiff: Number(userDiff.toFixed(3)),
    userSignedDelta,
    criticsScore,
    criticsAvgError100: criticsDiff,
    cinema: {
      predicted: predCinema,
      real: realCinema,
      hit: cinemaHit,
      score: cinemaScore,
    },
    tags: {
      predicted: predTags,
      real: realTags,
      hits,
      missed,
      plotTwists,
      score: tagsScore,
    },
    milestones: {
      predictedTrophies: predTrophies,
      realTrophies,
      trophiesScore,
      predictedAlbum: predAlbum,
      realAlbum,
      albumScore,
      predictedTotal: predTotal,
      realTotal,
      totalScore: totalMilestoneScore,
      score: milestonesScore,
    },
    temporalBridge,
    sealBridge,
    verdictNote,
  };
}

export async function searchTmdbAntiSpoiler(queryText: string) {
  await ensureFutureCapsulesTable();
  const cleanQ = String(queryText || '').trim();
  if (!cleanQ) return [];

  const [tmdbRes, moviesRes, capsulesRes] = await Promise.all([
    axios.get('https://api.themoviedb.org/3/search/movie', {
      headers: { Authorization: `Bearer ${process.env.TMDB_BEARER_TOKEN}` },
      params: { query: cleanQ, language: 'pt-BR' },
      timeout: 12000,
    }),
    query(`SELECT id, tmdb_id, title, original_title, release_year FROM movies`).catch(() => ({ rows: [] })),
    query(`SELECT id, tmdb_id, title, release_year, status, is_lab FROM future_capsules`).catch(() => ({
      rows: [],
    })),
  ]);

  const watchedTmdbIds = new Set<number>();
  const watchedTitleYear = new Set<string>();
  for (const m of moviesRes.rows || []) {
    if (m.tmdb_id) watchedTmdbIds.add(Number(m.tmdb_id));
    const yr = m.release_year ? String(m.release_year) : '';
    if (m.title) watchedTitleYear.add(`${normalizeCompareStr(m.title)}__${yr}`);
    if (m.original_title) watchedTitleYear.add(`${normalizeCompareStr(m.original_title)}__${yr}`);
  }

  const capsuleByTmdb = new Map<number, { id: number; status: string; isLab: boolean }>();
  const capsuleByTitleYear = new Map<string, { id: number; status: string; isLab: boolean }>();
  for (const c of capsulesRes.rows || []) {
    const info = { id: Number(c.id), status: String(c.status), isLab: Boolean(c.is_lab) };
    if (c.tmdb_id) capsuleByTmdb.set(Number(c.tmdb_id), info);
    const yr = c.release_year ? String(c.release_year) : '';
    if (c.title) capsuleByTitleYear.set(`${normalizeCompareStr(c.title)}__${yr}`, info);
  }

  const rawList: any[] = Array.isArray(tmdbRes.data?.results) ? tmdbRes.data.results : [];
  return rawList.slice(0, 15).map((item) => {
    const tmdbId = Number(item.id);
    const releaseDate =
      item.release_date && /^\d{4}-\d{2}-\d{2}/.test(String(item.release_date))
        ? String(item.release_date).slice(0, 10)
        : null;
    const releaseYear = releaseDate ? Number(releaseDate.slice(0, 4)) || null : null;
    const yrKey = releaseYear ? String(releaseYear) : '';
    const titleStr = String(item.title || item.original_title || '');
    const origStr = item.original_title ? String(item.original_title) : null;

    const alreadyInCatalog =
      watchedTmdbIds.has(tmdbId) ||
      watchedTitleYear.has(`${normalizeCompareStr(titleStr)}__${yrKey}`) ||
      (origStr ? watchedTitleYear.has(`${normalizeCompareStr(origStr)}__${yrKey}`) : false);

    const existingCap =
      capsuleByTmdb.get(tmdbId) ||
      capsuleByTitleYear.get(`${normalizeCompareStr(titleStr)}__${yrKey}`) ||
      null;

    // PROTEÇÃO ANTI-SPOILER ESTRITA: NÃO retorna sinopse nem vote_average!
    return {
      tmdbId,
      title: titleStr,
      originalTitle: origStr && origStr !== titleStr ? origStr : null,
      releaseYear,
      releaseDate,
      posterUrl: item.poster_path ? `https://image.tmdb.org/t/p/w500${item.poster_path}` : null,
      alreadyInCatalog,
      existingCapsule: existingCap,
    };
  });
}

function normalizeDuelResultForRead(
  rawDuel: any,
  row: any,
  realSnapshot: CapsuleRealSnapshot | null
): CapsuleDuelResult | null {
  if (!rawDuel) return null;
  const accuracy = Number(rawDuel.accuracy || 0);
  const phaseMeta = resolveSyncPhaseMeta(accuracy);
  const sealBridge: SealBridgeInfo =
    rawDuel.sealBridge ||
    buildSealBridge({
      sealedAt: row.sealed_at || new Date(),
      watchedAt: realSnapshot?.watchedAt || row.matched_at || row.revealed_at || new Date(),
      monthSeen: realSnapshot?.monthSeen ?? null,
      yearSeen: realSnapshot?.yearSeen ?? null,
    });

  let normalizedStamp = rawDuel.stamp;
  if (normalizedStamp?.id === 'eclipse_total') {
    normalizedStamp = {
      ...normalizedStamp,
      icon: '🌟',
      label: 'DUAS ESTRELAS COLORIDAS',
    };
  } else if (normalizedStamp?.id === 'paradox_total') {
    normalizedStamp = {
      ...normalizedStamp,
      icon: '🖤',
      label: 'DUAS ESTRELAS PRETAS',
    };
  } else if (normalizedStamp?.id === 'balanced_call') {
    normalizedStamp = {
      ...normalizedStamp,
      icon: phaseMeta.icon,
      label: phaseMeta.label.toUpperCase(),
    };
  }

  return {
    ...rawDuel,
    phaseId: phaseMeta.phaseId,
    starTier: phaseMeta.starTier,
    phaseIcon: phaseMeta.icon,
    phaseLabel: phaseMeta.label,
    phaseDesc: phaseMeta.desc,
    isSynced: phaseMeta.isSynced,
    stamp: normalizedStamp,
    sealBridge,
    verdictNote: rawDuel.verdictNote || rawDuel.harlequinQuote || phaseMeta.desc,
  };
}

function serializeCapsuleRow(row: any) {
  const realSnapshot: CapsuleRealSnapshot | null = row.real_snapshot_json || null;
  const rawDuelResult: any = row.duel_result_json || null;
  const sealedAt = row.sealed_at ? new Date(row.sealed_at).toISOString() : null;
  const matchedAt = row.matched_at ? new Date(row.matched_at).toISOString() : null;
  const revealedAt = row.revealed_at ? new Date(row.revealed_at).toISOString() : null;

  const endRef = revealedAt ? new Date(revealedAt).getTime() : matchedAt ? new Date(matchedAt).getTime() : Date.now();
  const startRef = sealedAt ? new Date(sealedAt).getTime() : endRef;
  const daysInVault = Math.max(0, Math.floor((endRef - startRef) / 86400000));
  const status = String(row.status || 'sealed') as CapsuleStatus;
  const predCriticAvg = resolvePredictedCriticAvg(row);
  const duelResult = status === 'sealed' ? null : normalizeDuelResultForRead(rawDuelResult, row, realSnapshot);

  // Sigilo absoluto enquanto lacrada: não expõe chutes da cápsula antes de cadastrar/revelar!
  const predictions =
    status === 'sealed'
      ? null
      : {
          userRating: Number(row.predicted_user_rating || 0),
          criticAvg: predCriticAvg,
          criticCategory: resolveCriticCategory(predCriticAvg),
          cinema: Boolean(row.predicted_cinema),
          tags: extractCanonicalPersonalTags(row.predicted_tags || []),
          trophiesCount: Number(row.predicted_trophies_count || 0),
          albumCount: Number(row.predicted_album_count || 0),
          totalMilestones: Number(row.predicted_total_milestones || 0),
          noteToFuture: row.note_to_future ? String(row.note_to_future) : '',
        };

  const replyFromFuture =
    status === 'sealed' ? null : row.reply_from_future ? String(row.reply_from_future) : '';
  const repliedAt =
    status === 'sealed' || !row.replied_at ? null : new Date(row.replied_at).toISOString();

  const alertDismissedAt = row.release_alert_dismissed_at
    ? new Date(row.release_alert_dismissed_at).toISOString()
    : null;
  const alertSnoozedUntil = row.release_alert_snoozed_until
    ? new Date(row.release_alert_snoozed_until).toISOString()
    : null;
  const labSimulatedAlert = Boolean(row.lab_simulated_alert);

  const digitalAlertDismissedAt = row.digital_alert_dismissed_at
    ? new Date(row.digital_alert_dismissed_at).toISOString()
    : null;
  const digitalAlertSnoozedUntil = row.digital_alert_snoozed_until
    ? new Date(row.digital_alert_snoozed_until).toISOString()
    : null;
  const labSimulatedDigitalAlert = Boolean(row.lab_simulated_digital_alert);

  const nowDate = new Date();
  const nowMs = nowDate.getTime();
  const isSnoozed = Boolean(alertSnoozedUntil && new Date(alertSnoozedUntil).getTime() > nowMs);
  const isDigitalSnoozed = Boolean(
    digitalAlertSnoozedUntil && new Date(digitalAlertSnoozedUntil).getTime() > nowMs
  );

  const todayYmd = getLocalTodayYmd(nowDate);
  const cleanRelDate = cleanYmdStr(row.release_date);
  const cleanDigitalDate = cleanYmdStr(row.digital_release_date);
  const sealedAtLocalYmd = row.sealed_at ? getLocalTodayYmd(new Date(row.sealed_at)) : null;

  const rawChannel = String(row.release_channel || '').trim();
  const releaseChannel: CapsuleReleaseChannel | null =
    rawChannel === 'cinema' || rawChannel === 'streaming' || rawChannel === 'digital'
      ? rawChannel
      : null;
  const releaseProvider = row.release_provider ? String(row.release_provider).trim() : null;
  const watchProvidersBr: string[] = Array.isArray(row.watch_providers_br)
    ? Array.from(
        new Set(row.watch_providers_br.map((p: any) => String(p || '').trim()).filter(Boolean))
      )
    : [];
  const notifyOnDigital = Boolean(row.notify_on_digital);
  const vaultEra = resolveCapsuleVaultEra(row.release_date, row.release_year);

  // Regra real Estreia: cápsula lacrada não-lab cuja estreia chegou/passou desde que foi selada
  const isRealPremiereAlert =
    status === 'sealed' &&
    !Boolean(row.is_lab) &&
    Boolean(cleanRelDate) &&
    cleanRelDate! <= todayYmd &&
    (!sealedAtLocalYmd || cleanRelDate! >= sealedAtLocalYmd) &&
    !alertDismissedAt &&
    !isSnoozed;

  // Regra real Streaming/Digital: usuário pediu aviso quando sair do cinema e chegou streaming BR ou data digital
  const hasRealDigitalArrival =
    watchProvidersBr.length > 0 || (Boolean(cleanDigitalDate) && cleanDigitalDate! <= todayYmd);
  const isRealDigitalArrivalAlert =
    status === 'sealed' &&
    !Boolean(row.is_lab) &&
    notifyOnDigital &&
    hasRealDigitalArrival &&
    !digitalAlertDismissedAt &&
    !isDigitalSnoozed;

  const isLabSimulatedPremiereActive =
    status === 'sealed' && labSimulatedAlert && !alertDismissedAt && !isSnoozed;
  const isLabSimulatedDigitalActive =
    status === 'sealed' && labSimulatedDigitalAlert && !digitalAlertDismissedAt && !isDigitalSnoozed;

  const activeAlertKind: CapsuleAlertKind | null =
    isRealDigitalArrivalAlert || isLabSimulatedDigitalActive
      ? 'digital_arrival'
      : isRealPremiereAlert || isLabSimulatedPremiereActive
        ? 'premiere'
        : null;

  const isRealReleaseAlert =
    activeAlertKind === 'digital_arrival'
      ? isRealDigitalArrivalAlert
      : activeAlertKind === 'premiere'
        ? isRealPremiereAlert
        : false;

  const hasActiveReleaseAlert = activeAlertKind !== null;

  const availabilityCopy = resolveCapsuleAvailabilityCopy({
    releaseChannel,
    releaseProvider,
    watchProvidersBr,
    releaseDate: cleanRelDate,
    digitalReleaseDate: cleanDigitalDate,
    todayYmd,
    activeAlertKind,
  });

  // Na ala Passado o usuário optou por não exibir selo de canal/streaming nos cards
  const channelBadge = vaultEra === 'past' ? null : availabilityCopy.cardLabel;

  return {
    id: Number(row.id),
    tmdbId: row.tmdb_id != null ? Number(row.tmdb_id) : null,
    title: String(row.title || ''),
    originalTitle: row.original_title ? String(row.original_title) : null,
    releaseYear: row.release_year != null ? Number(row.release_year) : null,
    releaseDate: row.release_date ? String(row.release_date) : null,
    digitalReleaseDate: cleanDigitalDate,
    releaseChannel,
    releaseProvider,
    watchProvidersBr,
    notifyOnDigital,
    channelBadge,
    availabilityAlertLabel: availabilityCopy.alertLabel,
    activeAlertKind,
    vaultEra,
    posterUrl: row.poster_url ? String(row.poster_url).trim() : null,
    sealedAt,
    matchedAt,
    revealedAt,
    daysInVault,
    status,
    matchedMovieId: row.matched_movie_id != null ? Number(row.matched_movie_id) : null,
    secretMode: true,
    isLab: Boolean(row.is_lab),
    labSimulatedAlert,
    labSimulatedDigitalAlert,
    isRealPremiereAlert,
    isRealDigitalArrivalAlert,
    isRealReleaseAlert,
    hasActiveReleaseAlert,
    releaseAlertDismissedAt: alertDismissedAt,
    releaseAlertSnoozedUntil: alertSnoozedUntil,
    digitalAlertDismissedAt,
    digitalAlertSnoozedUntil,
    predictions,
    replyFromFuture,
    repliedAt,
    realSnapshot: status === 'sealed' ? null : realSnapshot,
    duelResult: status === 'sealed' ? null : duelResult,
  };
}

export async function createFutureCapsule(input: {
  tmdbId?: number | null;
  title: string;
  originalTitle?: string | null;
  releaseYear?: number | null;
  releaseDate?: string | null;
  posterUrl?: string | null;
  releaseChannel?: CapsuleReleaseChannel | null;
  releaseProvider?: string | null;
  digitalReleaseDate?: string | null;
  watchProvidersBr?: string[] | null;
  notifyOnDigital?: boolean;
  predictedUserRating: number;
  predictedCriticAvg?: number | null;
  predictedCinema?: boolean;
  predictedTags?: string[];
  predictedTrophiesCount?: number;
  predictedAlbumCount?: number;
  predictedTotalMilestones?: number;
  noteToFuture?: string | null;
  isLab?: boolean;
}) {
  await ensureFutureCapsulesTable();
  const title = String(input.title || '').trim();
  if (!title) throw new Error('Título do filme é obrigatório.');

  const predUser = parseNullableNum(input.predictedUserRating);
  if (predUser === null || predUser < 0 || predUser > 10) {
    throw new Error('Minha Nota prevista precisa estar entre 0 e 10.');
  }

  const predCritic = parseNullableNum(input.predictedCriticAvg);
  const predTags = extractCanonicalPersonalTags(input.predictedTags || []);

  const predTrophies = Math.max(0, Math.round(Number(input.predictedTrophiesCount) || 0));
  const predAlbum = Math.max(0, Math.round(Number(input.predictedAlbumCount) || 0));
  const predTotalRaw =
    input.predictedTotalMilestones !== undefined && input.predictedTotalMilestones !== null
      ? Number(input.predictedTotalMilestones)
      : predTrophies + predAlbum;
  const predTotal = Math.max(
    0,
    Math.round(Number.isFinite(predTotalRaw) ? predTotalRaw : predTrophies + predAlbum)
  );

  let cleanRelDate =
    input.releaseDate && /^\d{4}-\d{2}-\d{2}/.test(String(input.releaseDate).trim())
      ? String(input.releaseDate).trim().slice(0, 10)
      : null;
  let relYear = input.releaseYear
    ? Number(input.releaseYear)
    : cleanRelDate
      ? Number(cleanRelDate.slice(0, 4))
      : null;
  let releaseChannel: CapsuleReleaseChannel | null =
    input.releaseChannel === 'cinema' ||
    input.releaseChannel === 'streaming' ||
    input.releaseChannel === 'digital'
      ? input.releaseChannel
      : null;
  let releaseProvider = input.releaseProvider ? String(input.releaseProvider).trim() : null;
  let digitalReleaseDate = cleanYmdStr(input.digitalReleaseDate);
  let watchProvidersBr: string[] = Array.isArray(input.watchProvidersBr)
    ? Array.from(
        new Set(input.watchProvidersBr.map((p) => String(p || '').trim()).filter(Boolean))
      )
    : [];

  if (input.tmdbId && releaseChannel === null && watchProvidersBr.length === 0) {
    try {
      const avail = await fetchTmdbAvailabilityAntiSpoiler(Number(input.tmdbId));
      cleanRelDate = avail.releaseDate ?? cleanRelDate;
      relYear = avail.primaryYear ?? avail.releaseYear ?? relYear;
      releaseChannel = avail.releaseChannel;
      releaseProvider = avail.releaseProvider;
      digitalReleaseDate = avail.digitalReleaseDate;
      watchProvidersBr = avail.watchProvidersBr;
    } catch {
      // Silencioso: criação manual segue mesmo se TMDB falhar temporariamente
    }
  }

  const res = await query(
    `
    INSERT INTO future_capsules (
      tmdb_id, title, original_title, release_year, release_date, poster_url,
      release_channel, release_provider, digital_release_date, watch_providers_br, notify_on_digital,
      predicted_user_rating, predicted_critic_avg,
      predicted_cinema, predicted_tags,
      predicted_trophies_count, predicted_album_count, predicted_total_milestones,
      note_to_future, secret_mode, status, is_lab
    )
    VALUES (
      $1, $2, $3, $4, $5, $6,
      $7, $8, $9, $10::jsonb, $11,
      $12, $13,
      $14, $15::jsonb,
      $16, $17, $18,
      $19, TRUE, 'sealed', $20
    )
    RETURNING *
    `,
    [
      input.tmdbId ? Number(input.tmdbId) : null,
      title,
      input.originalTitle ? String(input.originalTitle).trim() : null,
      relYear,
      cleanRelDate,
      input.posterUrl ? String(input.posterUrl).trim() : null,
      releaseChannel,
      releaseProvider,
      digitalReleaseDate,
      JSON.stringify(watchProvidersBr),
      Boolean(input.notifyOnDigital),
      Number(predUser.toFixed(3)),
      predCritic !== null ? Number(clamp(predCritic, 0, 100).toFixed(1)) : null,
      Boolean(input.predictedCinema),
      JSON.stringify(predTags),
      predTrophies,
      predAlbum,
      predTotal,
      input.noteToFuture ? String(input.noteToFuture).trim() : null,
      Boolean(input.isLab),
    ]
  );

  return serializeCapsuleRow(res.rows[0]);
}

export async function deleteFutureCapsule(capsuleId: number): Promise<void> {
  await ensureFutureCapsulesTable();
  await query(`DELETE FROM future_capsules WHERE id = $1`, [capsuleId]);
}

export async function clearLabFutureCapsules(): Promise<number> {
  await ensureFutureCapsulesTable();
  const res = await query(`DELETE FROM future_capsules WHERE is_lab = TRUE RETURNING id`);
  await query(
    `
    UPDATE future_capsules
    SET lab_simulated_alert = FALSE,
        release_alert_dismissed_at = NULL,
        release_alert_snoozed_until = NULL,
        lab_simulated_digital_alert = FALSE,
        digital_alert_dismissed_at = NULL,
        digital_alert_snoozed_until = NULL
    WHERE lab_simulated_alert = TRUE
       OR release_alert_dismissed_at IS NOT NULL
       OR release_alert_snoozed_until IS NOT NULL
       OR lab_simulated_digital_alert = TRUE
       OR digital_alert_dismissed_at IS NOT NULL
       OR digital_alert_snoozed_until IS NOT NULL
    `
  );
  return res.rowCount || 0;
}

export async function findMatchingSealedCapsule(params: {
  tmdbId?: number | null;
  title?: string | null;
  originalTitle?: string | null;
  releaseYear?: number | null;
  includeLab?: boolean;
}) {
  await ensureFutureCapsulesTable();
  const whereLab = params.includeLab ? '' : 'AND is_lab = FALSE';
  if (params.tmdbId) {
    const byTmdb = await query(
      `SELECT * FROM future_capsules WHERE status = 'sealed' AND tmdb_id = $1 ${whereLab} ORDER BY sealed_at ASC LIMIT 1`,
      [Number(params.tmdbId)]
    );
    if (byTmdb.rows?.length) return byTmdb.rows[0];
  }

  const normTitles = [params.title, params.originalTitle]
    .map((t) => normalizeCompareStr(t))
    .filter(Boolean);
  if (normTitles.length === 0) return null;

  const sealedRes = await query(
    `SELECT * FROM future_capsules WHERE status = 'sealed' ${whereLab} ORDER BY sealed_at ASC`
  );
  for (const row of sealedRes.rows || []) {
    const rowTitle = normalizeCompareStr(row.title);
    const rowOrig = normalizeCompareStr(row.original_title);
    const titleMatched = normTitles.some((nt) => nt === rowTitle || (rowOrig && nt === rowOrig));
    if (!titleMatched) continue;
    if (params.releaseYear && row.release_year) {
      if (Math.abs(Number(params.releaseYear) - Number(row.release_year)) > 1) continue;
    }
    return row;
  }
  return null;
}

export async function matchSealedCapsuleOnMovieAdd(params: {
  movieId: number;
  tmdbId?: number | null;
  title: string;
  originalTitle?: string | null;
  releaseYear?: number | null;
  releaseDate?: string | null;
  monthSeen?: number | null;
  yearSeen?: number | null;
  watchedAt?: string | Date | null;
  posterUrl?: string | null;
  userRating: number;
  imdbRating?: number | null;
  metacriticScore?: number | null;
  rottenTomatoesScore?: number | null;
  platform?: string | null;
  tags?: string[];
  newlyUnlockedTrophies?: any[];
  progressedTrophies?: any[];
}) {
  const sealed = await findMatchingSealedCapsule({
    tmdbId: params.tmdbId,
    title: params.title,
    originalTitle: params.originalTitle,
    releaseYear: params.releaseYear,
    includeLab: false,
  });
  if (!sealed) return null;

  let trophyItems: CapsuleTrophyMatchItem[] = [];
  let unlockedCount = Array.isArray(params.newlyUnlockedTrophies) ? params.newlyUnlockedTrophies.length : 0;
  let progressedCount = Array.isArray(params.progressedTrophies) ? params.progressedTrophies.length : 0;

  try {
    const actRes = await query(`SELECT movie_id, entries FROM trophy_last_activity WHERE id = 1`);
    const actRow = actRes.rows?.[0];
    if (actRow && Number(actRow.movie_id) === Number(params.movieId) && Array.isArray(actRow.entries)) {
      const entryIds = actRow.entries.map((e: any) => String(e.trophyId)).filter(Boolean);
      const trophyMetaById = new Map<string, { title: string; icon: string; tier: string }>();
      if (entryIds.length > 0) {
        const metaRes = await query(`SELECT id, title, icon, tier FROM trophies WHERE id = ANY($1::text[])`, [
          entryIds,
        ]);
        for (const r of metaRes.rows || []) {
          trophyMetaById.set(String(r.id), {
            title: String(r.title || r.id),
            icon: String(r.icon || '🏆'),
            tier: String(r.tier || 'bronze'),
          });
        }
      }
      trophyItems = actRow.entries.map((e: any) => {
        const meta = trophyMetaById.get(String(e.trophyId));
        return {
          id: String(e.trophyId),
          title: meta?.title || String(e.trophyId),
          icon: meta?.icon || '🏆',
          tier: meta?.tier,
          unlockedNow: Boolean(e.unlockedNow),
          increasedBy: Number(e.increasedBy || 1),
        };
      });
      unlockedCount = trophyItems.filter((t) => t.unlockedNow).length;
      progressedCount = trophyItems.filter((t) => !t.unlockedNow).length;
    }
  } catch {
    // Fallback below
  }

  if (trophyItems.length === 0) {
    const seenIds = new Set<string>();
    for (const u of params.newlyUnlockedTrophies || []) {
      const id = String(u.id || u.card_id || '');
      if (!id || seenIds.has(id)) continue;
      seenIds.add(id);
      trophyItems.push({
        id,
        title: String(u.title || id),
        icon: String(u.icon || '🏆'),
        tier: u.tier ? String(u.tier) : undefined,
        unlockedNow: true,
      });
    }
    for (const p of params.progressedTrophies || []) {
      const id = String(p.id || '');
      if (!id || seenIds.has(id)) continue;
      seenIds.add(id);
      trophyItems.push({
        id,
        title: String(p.title || id),
        icon: String(p.icon || '🏅'),
        tier: p.tier ? String(p.tier) : undefined,
        unlockedNow: false,
        increasedBy: Number(p.delta || 1),
      });
    }
    unlockedCount = trophyItems.filter((t) => t.unlockedNow).length;
    progressedCount = trophyItems.filter((t) => !t.unlockedNow).length;
  }

  let albumItems: CapsuleAlbumMatchItem[] = [];
  try {
    const wofPayload = await buildWalkOfFamePayload({ forceRefresh: false });
    for (const star of wofPayload.stars || []) {
      const matchedThis = (star.watchedFilms || []).some(
        (f: any) => Number(f.movieId) === Number(params.movieId)
      );
      if (!matchedThis) continue;
      albumItems.push({
        id: String(star.id),
        name: String(star.name || star.id),
        icon: String(star.icon || '🌟'),
        kind: String(star.kind || 'actor'),
        percentage: Number(star.percentage || 0),
        statusTierKey: String(star.statusTierKey || 'cement'),
      });
    }
  } catch (err: any) {
    console.warn('[FutureCapsules] Falha ao calcular Álbum da Fama no match:', err?.message);
  }

  const realTrophiesCount = trophyItems.length;
  const realAlbumCount = albumItems.length;
  const criticAvg100 = computeUnifiedCriticAvg100(
    params.imdbRating,
    params.metacriticScore,
    params.rottenTomatoesScore
  );

  const realSnapshot: CapsuleRealSnapshot = {
    movieId: params.movieId,
    tmdbId: params.tmdbId ?? null,
    title: params.title,
    originalTitle: params.originalTitle || null,
    releaseYear: params.releaseYear ?? sealed.release_year ?? null,
    releaseDate: params.releaseDate || sealed.release_date || null,
    watchedAt: params.watchedAt ? new Date(params.watchedAt).toISOString() : new Date().toISOString(),
    monthSeen: params.monthSeen ?? null,
    yearSeen: params.yearSeen ?? null,
    posterUrl: params.posterUrl || sealed.poster_url || null,
    userRating: Number(params.userRating || 0),
    imdbRating: params.imdbRating ?? null,
    metacriticScore: params.metacriticScore ?? null,
    rottenTomatoesScore: params.rottenTomatoesScore ?? null,
    criticAvg100,
    platform: params.platform || null,
    isCinema: isPlatformCinema(params.platform),
    personalTags: extractCanonicalPersonalTags(params.tags || []),
    allTags: Array.isArray(params.tags) ? params.tags : [],
    trophies: {
      unlockedCount,
      progressedCount,
      totalCount: realTrophiesCount,
      items: trophyItems,
    },
    album: {
      totalCount: realAlbumCount,
      items: albumItems,
    },
    totalMilestones: realTrophiesCount + realAlbumCount,
  };

  const duelResult = computeCapsuleDuelResult(sealed, realSnapshot, new Date());

  const upd = await query(
    `
    UPDATE future_capsules
    SET status = 'ready_to_reveal',
        matched_movie_id = $2,
        matched_at = CURRENT_TIMESTAMP,
        poster_url = COALESCE(NULLIF($3, ''), poster_url),
        release_date = COALESCE(NULLIF($4, ''), release_date),
        real_snapshot_json = $5::jsonb,
        duel_result_json = $6::jsonb,
        updated_at = CURRENT_TIMESTAMP
    WHERE id = $1
    RETURNING *
    `,
    [
      sealed.id,
      params.movieId,
      params.posterUrl || '',
      params.releaseDate || '',
      JSON.stringify(realSnapshot),
      JSON.stringify(duelResult),
    ]
  );

  return serializeCapsuleRow(upd.rows[0]);
}

export async function revealFutureCapsule(capsuleId: number, options: { includeLab?: boolean } = {}) {
  await ensureFutureCapsulesTable();
  const includeLab = options.includeLab !== false;
  const curRes = await query(`SELECT * FROM future_capsules WHERE id = $1`, [capsuleId]);
  const row = curRes.rows?.[0];
  if (!row) throw new Error('Cápsula não encontrada.');
  if (row.status === 'sealed' || !row.real_snapshot_json) {
    throw new Error('Esta cápsula ainda está lacrada — cadastre o filme real (ou use o Lab) antes de revelar.');
  }

  const beforeDash = await getFutureCapsulesDashboard({ includeLab });
  const prevHolderByBelt = new Map<string, { capsuleId: number; title: string } | null>();
  for (const b of beforeDash.belts || []) {
    prevHolderByBelt.set(
      b.key,
      b.holder ? { capsuleId: b.holder.capsuleId, title: b.holder.title } : null
    );
  }

  const now = new Date();
  const realSnapshot: CapsuleRealSnapshot = row.real_snapshot_json;
  const duelResult = computeCapsuleDuelResult(row, realSnapshot, now);

  const upd = await query(
    `
    UPDATE future_capsules
    SET status = 'revealed',
        revealed_at = COALESCE(revealed_at, CURRENT_TIMESTAMP),
        duel_result_json = $2::jsonb,
        updated_at = CURRENT_TIMESTAMP
    WHERE id = $1
    RETURNING *
    `,
    [capsuleId, JSON.stringify(duelResult)]
  );

  const revealedCapsule = serializeCapsuleRow(upd.rows[0]);
  const dashboard = await getFutureCapsulesDashboard({ includeLab });

  const newlyClaimedBelts = (dashboard.belts || [])
    .filter((b) => b.holder && Number(b.holder.capsuleId) === Number(revealedCapsule.id))
    .filter((b) => {
      const prev = prevHolderByBelt.get(b.key);
      return !prev || Number(prev.capsuleId) !== Number(revealedCapsule.id);
    })
    .map((b) => ({
      key: b.key,
      icon: b.icon,
      title: b.title,
      metricLabel: b.holder!.metricLabel,
      dethronedTitle: prevHolderByBelt.get(b.key)?.title || null,
    }));

  return {
    capsule: revealedCapsule,
    newlyClaimedBelts,
    dashboard,
  };
}

export async function saveFutureCapsuleReply(capsuleId: number, replyText: string) {
  await ensureFutureCapsulesTable();
  const id = Number(capsuleId);
  if (!Number.isInteger(id) || id <= 0) {
    throw new Error('ID de cápsula inválido.');
  }

  const curRes = await query(`SELECT * FROM future_capsules WHERE id = $1`, [id]);
  const row = curRes.rows?.[0];
  if (!row) throw new Error('Cápsula não encontrada.');

  if (String(row.status || 'sealed') === 'sealed') {
    throw new Error('Esta cápsula ainda está lacrada — só é possível responder após assistir e revelar o duelo.');
  }

  const trimmed = String(replyText || '').trim().slice(0, 1200);
  const nextReply = trimmed || null;
  const nextRepliedAt = nextReply ? new Date().toISOString() : null;
  const upd = await query(
    `
    UPDATE future_capsules
    SET reply_from_future = $2::text,
        replied_at = $3::timestamptz,
        updated_at = CURRENT_TIMESTAMP
    WHERE id = $1::integer
    RETURNING *
    `,
    [id, nextReply, nextRepliedAt]
  );

  return {
    capsule: serializeCapsuleRow(upd.rows[0]),
  };
}

export async function labRewindCapsule(
  capsuleId: number,
  targetStatus: 'sealed' | 'ready_to_reveal' = 'ready_to_reveal'
) {
  await ensureFutureCapsulesTable();
  const curRes = await query(`SELECT * FROM future_capsules WHERE id = $1`, [capsuleId]);
  const row = curRes.rows?.[0];
  if (!row) throw new Error('Cápsula não encontrada.');

  if (targetStatus === 'sealed') {
    const upd = await query(
      `
      UPDATE future_capsules
      SET status = 'sealed',
          matched_movie_id = NULL,
          matched_at = NULL,
          revealed_at = NULL,
          reply_from_future = NULL,
          replied_at = NULL,
          real_snapshot_json = NULL,
          duel_result_json = NULL,
          updated_at = CURRENT_TIMESTAMP
      WHERE id = $1
      RETURNING *
      `,
      [capsuleId]
    );
    return serializeCapsuleRow(upd.rows[0]);
  }

  if (!row.real_snapshot_json) {
    return labSimulateCapsuleMatch({ capsuleId, preset: 'random' });
  }

  const upd = await query(
    `
    UPDATE future_capsules
    SET status = 'ready_to_reveal',
        revealed_at = NULL,
        updated_at = CURRENT_TIMESTAMP
    WHERE id = $1
    RETURNING *
    `,
    [capsuleId]
  );
  return serializeCapsuleRow(upd.rows[0]);
}

export async function labSimulateCapsuleMatch(params: {
  capsuleId?: number | null;
  preset?: 'eclipse' | 'paradox' | 'twist' | 'random' | 'sss' | 'clown';
  customReal?: Partial<{
    userRating: number;
    criticAvg: number | null;
    isCinema: boolean;
    personalTags: string[];
    trophiesCount: number;
    albumCount: number;
    daysWaited: number;
    daysSinceRelease: number;
  }>;
}) {
  await ensureFutureCapsulesTable();
  let targetRow: any = null;

  if (params.capsuleId) {
    const res = await query(`SELECT * FROM future_capsules WHERE id = $1`, [Number(params.capsuleId)]);
    targetRow = res.rows?.[0] || null;
  }

  if (!targetRow) {
    const sampleMovies = [
      {
        title: 'Interestelar (Lab)',
        year: 2014,
        releaseDate: '2014-11-06',
        poster: 'https://image.tmdb.org/t/p/w500/nCbkOyOMTEwlEV0LtCOvCnwEONA.jpg',
      },
      {
        title: 'Corra! (Lab)',
        year: 2017,
        releaseDate: '2017-05-18',
        poster: 'https://image.tmdb.org/t/p/w500/tFXcEccSQMf3lfhfXKSU9iRBpa3.jpg',
      },
      {
        title: 'Hereditário (Lab)',
        year: 2018,
        releaseDate: '2018-06-21',
        poster: 'https://image.tmdb.org/t/p/w500/hjlZSXM86wJrfCv5VKfR5DI2VeU.jpg',
      },
      {
        title: 'Duna: Parte Dois (Lab)',
        year: 2024,
        releaseDate: '2024-02-29',
        poster: 'https://image.tmdb.org/t/p/w500/1pdfLvkbY9ohJlCjQH2CZjjYVvJ.jpg',
      },
    ];
    const pick = sampleMovies[Math.floor(Math.random() * sampleMovies.length)];
    const created = await createFutureCapsule({
      title: pick.title,
      releaseYear: pick.year,
      releaseDate: pick.releaseDate,
      posterUrl: pick.poster,
      predictedUserRating: 8.65,
      predictedCriticAvg: 82,
      predictedCinema: true,
      predictedTags: ['Emocionante', 'Final Épico'],
      predictedTrophiesCount: 18,
      predictedAlbumCount: 1,
      predictedTotalMilestones: 19,
      noteToFuture: '[LAB] Tenho certeza que vai ser épico no cinema e me destruir no final!',
      isLab: true,
    });
    const r = await query(`SELECT * FROM future_capsules WHERE id = $1`, [created.id]);
    targetRow = r.rows[0];
  }

  const predUser = Number(targetRow.predicted_user_rating || 7.5);
  const predCritic = resolvePredictedCriticAvg(targetRow) ?? 72;
  const predCinema = Boolean(targetRow.predicted_cinema);
  const predTags = extractCanonicalPersonalTags(targetRow.predicted_tags || []);
  const predTrophies = Number(targetRow.predicted_trophies_count || 0);
  const predAlbum = Number(targetRow.predicted_album_count || 0);

  const rawPreset = params.preset || 'random';
  const preset = rawPreset === 'sss' ? 'eclipse' : rawPreset === 'clown' ? 'paradox' : rawPreset;
  const custom = params.customReal || {};

  let simUser = predUser;
  let simCritic = predCritic;
  let simCinema = predCinema;
  let simTags = [...predTags];
  let simTrophies = predTrophies;
  let simAlbum = predAlbum;

  if (preset === 'eclipse') {
    simUser = clamp(Number((predUser + 0.12).toFixed(3)), 0, 10);
    simCritic = clamp(Math.round(predCritic + 2), 0, 100);
    simCinema = predCinema;
    simTags = predTags.length > 0 ? [...predTags] : ['Final Épico'];
    simTrophies = predTrophies;
    simAlbum = predAlbum;
  } else if (preset === 'paradox') {
    simUser =
      predUser >= 6
        ? clamp(Number((predUser - 4.15).toFixed(3)), 1, 10)
        : clamp(Number((predUser + 3.8).toFixed(3)), 1, 10);
    simCritic = clamp(Math.round(predCritic >= 60 ? predCritic - 44 : predCritic + 38), 5, 98);
    simCinema = !predCinema;
    simTags = PERSONAL_CAPSULE_TAGS.filter((t) => !predTags.includes(t)).slice(0, 2);
    simTrophies = Math.max(15, predTrophies + 6);
    simAlbum = predAlbum + 2;
  } else if (preset === 'twist') {
    simUser = clamp(Number((predUser <= 6.5 ? predUser + 2.85 : predUser - 1.4).toFixed(3)), 1, 10);
    simCritic = clamp(Math.round(predCritic >= 70 ? predCritic - 22 : predCritic + 22), 10, 96);
    simCinema = predCinema;
    const twistExtra = PERSONAL_CAPSULE_TAGS.find((t) => !predTags.includes(t));
    simTags = [...predTags.slice(0, Math.max(1, predTags.length)), ...(twistExtra ? [twistExtra] : [])];
    simTrophies = Math.max(15, Math.min(25, predTrophies + 3));
    simAlbum = Math.max(0, predAlbum + 1);
  } else {
    simUser = clamp(Number((predUser + (Math.random() * 4 - 2)).toFixed(3)), 1.5, 9.9);
    simCritic = clamp(Math.round(predCritic + (Math.random() * 42 - 21)), 12, 98);
    simCinema = Math.random() > 0.35 ? predCinema : !predCinema;
    const pool = [...PERSONAL_CAPSULE_TAGS].sort(() => Math.random() - 0.5);
    simTags = pool.slice(0, Math.floor(Math.random() * 4));
    simTrophies = 15 + Math.floor(Math.random() * 11);
    simAlbum = Math.max(0, predAlbum + Math.floor(Math.random() * 3) - 1);
  }

  if (custom.userRating !== undefined) simUser = clamp(Number(custom.userRating), 0, 10);
  if (custom.criticAvg !== undefined && custom.criticAvg !== null) {
    simCritic = clamp(Number(custom.criticAvg), 0, 100);
  }
  if (custom.isCinema !== undefined) simCinema = Boolean(custom.isCinema);
  if (custom.personalTags !== undefined) simTags = extractCanonicalPersonalTags(custom.personalTags);
  if (custom.trophiesCount !== undefined) simTrophies = Math.max(0, Math.round(Number(custom.trophiesCount) || 0));
  if (custom.albumCount !== undefined) simAlbum = Math.max(0, Math.round(Number(custom.albumCount) || 0));

  if (custom.daysWaited !== undefined && Number.isFinite(Number(custom.daysWaited))) {
    const d = new Date(Date.now() - Math.max(0, Number(custom.daysWaited)) * 86400000);
    await query(`UPDATE future_capsules SET sealed_at = $2 WHERE id = $1`, [targetRow.id, d.toISOString()]);
    targetRow.sealed_at = d.toISOString();
  }

  // Simular distância entre lançamento e visualização para testar frases da Ponte Temporal
  let simReleaseDate = targetRow.release_date ? String(targetRow.release_date) : null;
  let simReleaseYear = targetRow.release_year ? Number(targetRow.release_year) : null;
  if (custom.daysSinceRelease !== undefined && Number.isFinite(Number(custom.daysSinceRelease))) {
    const dRel = new Date(Date.now() - Number(custom.daysSinceRelease) * 86400000);
    simReleaseDate = dRel.toISOString().slice(0, 10);
    simReleaseYear = dRel.getUTCFullYear();
  } else if (!simReleaseDate && !simReleaseYear) {
    const presetDays = preset === 'eclipse' ? 28 : preset === 'twist' ? 375 : 740;
    const dRel = new Date(Date.now() - presetDays * 86400000);
    simReleaseDate = dRel.toISOString().slice(0, 10);
    simReleaseYear = dRel.getUTCFullYear();
  }

  // Deriva métricas individuais plausíveis que fecham na média simCritic para visual detalhado
  const simImdb = Number(clamp(simCritic / 10, 1, 9.8).toFixed(1));
  const simMeta = Math.round(clamp(simCritic - 2, 0, 100));
  const simRotten = Math.round(clamp(simCritic + 2, 0, 100));

  const fakeTrophyItems: CapsuleTrophyMatchItem[] = Array.from({ length: simTrophies }, (_, idx) => ({
    id: `lab_trophy_${idx + 1}`,
    title: idx === 0 ? 'Troféu Desbloqueado (Lab)' : `Avanço de Troféu #${idx + 1} (Lab)`,
    icon: idx === 0 ? '🏆' : '🏅',
    tier: idx === 0 ? 'gold' : 'silver',
    unlockedNow: idx === 0,
    increasedBy: 1,
  }));

  const fakeAlbumItems: CapsuleAlbumMatchItem[] = Array.from({ length: simAlbum }, (_, idx) => ({
    id: `lab_star_${idx + 1}`,
    name: `Estrela do Álbum #${idx + 1} (Lab)`,
    icon: '🌟',
    kind: idx % 2 === 0 ? 'actor' : 'director',
    percentage: Math.min(100, 30 + idx * 25),
    statusTierKey: 'silver',
  }));

  const now = new Date();
  const realSnapshot: CapsuleRealSnapshot = {
    movieId: null,
    tmdbId: targetRow.tmdb_id || null,
    title: String(targetRow.title),
    originalTitle: targetRow.original_title || null,
    releaseYear: simReleaseYear,
    releaseDate: simReleaseDate,
    watchedAt: now.toISOString(),
    monthSeen: now.getMonth() + 1,
    yearSeen: now.getFullYear(),
    posterUrl: targetRow.poster_url || null,
    userRating: simUser,
    imdbRating: simImdb,
    metacriticScore: simMeta,
    rottenTomatoesScore: simRotten,
    criticAvg100: Number(simCritic.toFixed(1)),
    platform: simCinema ? 'Cinema' : 'Netflix',
    isCinema: simCinema,
    personalTags: simTags,
    allTags: simTags,
    trophies: {
      unlockedCount: fakeTrophyItems.filter((t) => t.unlockedNow).length,
      progressedCount: fakeTrophyItems.filter((t) => !t.unlockedNow).length,
      totalCount: simTrophies,
      items: fakeTrophyItems,
    },
    album: {
      totalCount: simAlbum,
      items: fakeAlbumItems,
    },
    totalMilestones: simTrophies + simAlbum,
  };

  const duelResult = computeCapsuleDuelResult(targetRow, realSnapshot, now);

  const upd = await query(
    `
    UPDATE future_capsules
    SET status = 'ready_to_reveal',
        matched_at = CURRENT_TIMESTAMP,
        revealed_at = NULL,
        release_year = COALESCE($4, release_year),
        release_date = COALESCE($5, release_date),
        real_snapshot_json = $2::jsonb,
        duel_result_json = $3::jsonb,
        updated_at = CURRENT_TIMESTAMP
    WHERE id = $1
    RETURNING *
    `,
    [
      targetRow.id,
      JSON.stringify(realSnapshot),
      JSON.stringify(duelResult),
      simReleaseYear,
      simReleaseDate,
    ]
  );

  return serializeCapsuleRow(upd.rows[0]);
}

export async function getFutureCapsulesReadyCount(
  options: { includeLab?: boolean } = {}
): Promise<{
  readyCount: number;
  releaseAlertCount: number;
  releaseAlerts: Array<{
    id: number;
    tmdbId: number | null;
    title: string;
    releaseYear: number | null;
    releaseDate: string | null;
    digitalReleaseDate: string | null;
    releaseChannel: CapsuleReleaseChannel | null;
    releaseProvider: string | null;
    watchProvidersBr: string[];
    notifyOnDigital: boolean;
    channelBadge: string | null;
    availabilityAlertLabel: string;
    activeAlertKind: CapsuleAlertKind | null;
    posterUrl: string | null;
    daysInVault: number;
    isLab: boolean;
    isRealReleaseAlert: boolean;
    labSimulatedAlert: boolean;
    labSimulatedDigitalAlert: boolean;
  }>;
}> {
  await ensureFutureCapsulesTable();
  const includeLab = options.includeLab === true;
  const whereLab = includeLab ? '' : 'AND is_lab = FALSE';
  const res = await query(
    `
    SELECT *
    FROM future_capsules
    WHERE status IN ('ready_to_reveal', 'sealed')
      ${whereLab}
    ORDER BY sealed_at DESC, id DESC
    `
  );

  const rows = (res.rows || []).map(serializeCapsuleRow);
  const readyCount = rows.filter((c) => c.status === 'ready_to_reveal').length;
  const releaseAlerts = rows
    .filter(
      (c) =>
        c.status === 'sealed' &&
        (c.isRealReleaseAlert || (includeLab && c.hasActiveReleaseAlert))
    )
    .map((c) => ({
      id: c.id,
      tmdbId: c.tmdbId,
      title: c.title,
      releaseYear: c.releaseYear,
      releaseDate: c.releaseDate,
      digitalReleaseDate: c.digitalReleaseDate,
      releaseChannel: c.releaseChannel,
      releaseProvider: c.releaseProvider,
      watchProvidersBr: c.watchProvidersBr,
      notifyOnDigital: c.notifyOnDigital,
      channelBadge: c.channelBadge,
      availabilityAlertLabel: c.availabilityAlertLabel,
      activeAlertKind: c.activeAlertKind,
      posterUrl: c.posterUrl,
      daysInVault: c.daysInVault,
      isLab: c.isLab,
      isRealReleaseAlert: c.isRealReleaseAlert,
      labSimulatedAlert: c.labSimulatedAlert,
      labSimulatedDigitalAlert: c.labSimulatedDigitalAlert,
    }))
    .sort(compareCapsulesByReleaseAsc);

  return {
    readyCount,
    releaseAlertCount: releaseAlerts.length,
    releaseAlerts,
  };
}

function buildCapsuleChronicleTitle(syncedCount: number, avgAccuracy: number, totalRevealed: number) {
  if (totalRevealed === 0) {
    return {
      title: 'Cofre Recém-Aberto',
      icon: '🔮',
      subtitle: 'Sele sua primeira aposta para comparar o que você previu com o filme real',
    };
  }
  const score = syncedCount * 12 + avgAccuracy * 0.6;
  if (score >= 165) {
    return {
      title: 'Senhor das Cápsulas',
      icon: '🌞',
      subtitle: 'Sintonia quase perfeita entre suas expectativas e as suas sessões reais',
    };
  }
  if (score >= 120) {
    return {
      title: 'Navegador de Eclipses',
      icon: '🔭',
      subtitle: 'Faro apurado entre notas, crítica e marcos antes mesmo de apertar play',
    };
  }
  if (score >= 85) {
    return {
      title: 'Sintonizador do Tempo',
      icon: '📡',
      subtitle: 'Consegue prever reviravoltas e o peso emocional de cada sessão',
    };
  }
  if (score >= 55) {
    return {
      title: 'Leitor de Pôsteres',
      icon: '🎟️',
      subtitle: 'Descobrindo os próprios padrões e armadilhas de expectativa',
    };
  }
  return {
    title: 'Explorador do Inesperado',
    icon: '☄️',
    subtitle: 'Os filmes continuam surpreendendo seus chutes — siga calibrando o radar!',
  };
}

export type CapsuleVaultEra = 'past' | 'present' | 'future';

function cleanYmdStr(raw: unknown): string | null {
  if (!raw) return null;
  const s = String(raw).trim();
  return /^\d{4}-\d{2}-\d{2}/.test(s) ? s.slice(0, 10) : null;
}

export function getLocalTodayYmd(now: Date = new Date()): string {
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

/**
 * Compara duas cápsulas em ordem cronológica de estreia (datas exatas primeiro no respectivo ano,
 * seguido de títulos apenas com ano e por fim os sem data definida).
 */
function compareCapsulesByReleaseAsc(
  a: { releaseDate?: string | null; releaseYear?: number | null; title?: string | null; id?: number },
  b: { releaseDate?: string | null; releaseYear?: number | null; title?: string | null; id?: number }
): number {
  const buildKey = (c: {
    releaseDate?: string | null;
    releaseYear?: number | null;
  }): { dateKey: string; precisionRank: number } => {
    const cleanDate = cleanYmdStr(c?.releaseDate);
    if (cleanDate) {
      return { dateKey: cleanDate, precisionRank: 0 };
    }
    const yr =
      c?.releaseYear != null && Number.isFinite(Number(c.releaseYear))
        ? Number(c.releaseYear)
        : null;
    if (yr && yr > 0) {
      return { dateKey: `${String(yr).padStart(4, '0')}-99-99`, precisionRank: 1 };
    }
    return { dateKey: '9999-99-99', precisionRank: 2 };
  };

  const ka = buildKey(a);
  const kb = buildKey(b);
  return (
    ka.dateKey.localeCompare(kb.dateKey) ||
    ka.precisionRank - kb.precisionRank ||
    String(a?.title || '').localeCompare(String(b?.title || ''), 'pt-BR') ||
    Number(a?.id || 0) - Number(b?.id || 0)
  );
}

/**
 * Retorna a data YYYY-MM-DD correspondente a `monthsBack` meses atrás, limitando o dia ao fim do mês alvo.
 */
function getMonthsAgoYmd(now: Date, monthsBack: number): string {
  const firstOfTarget = new Date(now.getFullYear(), now.getMonth() - monthsBack, 1);
  const lastDay = new Date(
    firstOfTarget.getFullYear(),
    firstOfTarget.getMonth() + 1,
    0
  ).getDate();
  const safeDay = Math.min(now.getDate(), lastDay);
  return getLocalTodayYmd(
    new Date(firstOfTarget.getFullYear(), firstOfTarget.getMonth(), safeDay)
  );
}

export function resolveCapsuleVaultEra(
  releaseDate: string | null | undefined,
  releaseYear: number | null | undefined,
  now: Date = new Date()
): CapsuleVaultEra {
  const todayYmd = getLocalTodayYmd(now);
  const twoMonthsAgoYmd = getMonthsAgoYmd(now, 2);
  const currentYear = now.getFullYear();
  const cleanDate = cleanYmdStr(releaseDate);
  const year =
    releaseYear != null && Number.isFinite(Number(releaseYear))
      ? Number(releaseYear)
      : cleanDate
        ? Number(cleanDate.slice(0, 4))
        : null;

  if (cleanDate) {
    if (cleanDate > todayYmd) return 'future';
    if (cleanDate >= twoMonthsAgoYmd) return 'present';
    return 'past';
  }

  if (!year || year >= currentYear) return 'future';
  return 'past';
}

function resolveBestTmdbReleaseDateFromDetails(tmdbDetails: any): {
  releaseDate: string | null;
  releaseYear: number | null;
  source: 'br_release' | 'primary' | null;
} {
  const primaryDate = cleanYmdStr(tmdbDetails?.release_date);
  const primaryYear = primaryDate ? Number(primaryDate.slice(0, 4)) : null;

  const countries: any[] = Array.isArray(tmdbDetails?.release_dates?.results)
    ? tmdbDetails.release_dates.results
    : [];
  const brEntry = countries.find((c) => String(c?.iso_3166_1 || '').toUpperCase() === 'BR');
  const brDates: Array<{ date: string; type: number }> = [];
  if (brEntry && Array.isArray(brEntry.release_dates)) {
    for (const d of brEntry.release_dates) {
      const ymd = cleanYmdStr(d?.release_date);
      const t = Number(d?.type || 0);
      if (ymd && [3, 2, 1, 4].includes(t)) {
        brDates.push({ date: ymd, type: t });
      }
    }
  }

  // Prioriza lançamento comercial no Brasil (Cinema 3 > Limitado 2 > Pré-estreia 1 > Digital 4)
  const typePriority: Record<number, number> = { 3: 1, 2: 2, 1: 3, 4: 4 };
  brDates.sort((a, b) => {
    const pa = typePriority[a.type] ?? 99;
    const pb = typePriority[b.type] ?? 99;
    return pa - pb || a.date.localeCompare(b.date);
  });

  const bestBr = brDates[0]?.date || null;
  if (bestBr) {
    const brYear = Number(bestBr.slice(0, 4));
    if (!primaryYear || Math.abs(brYear - primaryYear) <= 1) {
      return {
        releaseDate: bestBr,
        releaseYear: brYear,
        source: 'br_release',
      };
    }
  }

  if (primaryDate) {
    return {
      releaseDate: primaryDate,
      releaseYear: primaryYear,
      source: 'primary',
    };
  }

  return { releaseDate: null, releaseYear: null, source: null };
}

const PT_FEMININE_PROVIDERS = new Set([
  'netflix',
  'hbo max',
  'max',
  'claro tv+',
  'claro video',
  'mubi',
  'crunchyroll',
  'curta!on',
  'belas artes a la carte',
  'darkflix',
  'oldflix',
]);

function formatPtProviderWithPrep(providerName: string, capitalize = false): string {
  const clean = String(providerName || '').trim();
  if (!clean) return capitalize ? 'No Streaming' : 'no Streaming';
  const prep = PT_FEMININE_PROVIDERS.has(clean.toLowerCase()) ? 'na' : 'no';
  const p = capitalize ? prep.charAt(0).toUpperCase() + prep.slice(1) : prep;
  return `${p} ${clean}`;
}

function normalizeBrWatchProviderName(raw: string): string {
  let clean = String(raw || '').trim();
  if (!clean) return '';
  clean = clean
    .replace(/\s+with\s+Ads$/i, '')
    .replace(/\s+Amazon\s+Channel$/i, '')
    .replace(/\s+Apple\s+TV\s+Channel$/i, '')
    .replace(/\s+Roku\s+Premium\s+Channel$/i, '')
    .trim();
  if (/^amazon\s+prime\s+video$/i.test(clean)) return 'Prime Video';
  if (/^apple\s+tv\s+plus$/i.test(clean)) return 'Apple TV+';
  if (/^paramount\s+plus$/i.test(clean)) return 'Paramount+';
  return clean;
}

function extractStreamingProviderFromNote(note?: string | null): {
  channel: 'streaming' | 'digital' | null;
  provider: string | null;
} {
  const raw = String(note || '').trim();
  if (!raw) return { channel: null, provider: null };
  const knownBrands: Array<[RegExp, string]> = [
    [/netflix/i, 'Netflix'],
    [/(amazon\s+prime|prime\s+video)/i, 'Prime Video'],
    [/disney\s*\+|disney\s+plus/i, 'Disney+'],
    [/(hbo\s*max|\bmax\b)/i, 'HBO Max'],
    [/apple\s*tv\+?/i, 'Apple TV+'],
    [/paramount\+|paramount\s+plus/i, 'Paramount+'],
    [/globoplay/i, 'Globoplay'],
    [/mubi/i, 'MUBI'],
    [/telecine/i, 'Telecine'],
    [/crunchyroll/i, 'Crunchyroll'],
    [/star\+|star\s+plus/i, 'Star+'],
    [/hulu/i, 'Hulu'],
    [/peacock/i, 'Peacock'],
  ];
  for (const [rx, canonical] of knownBrands) {
    if (rx.test(raw)) {
      return { channel: 'streaming', provider: canonical };
    }
  }
  if (/(vod|digital|itunes|blu-?ray|dvd|est\b|pvod|youtube|google\s*play|amazon\s*video)/i.test(raw)) {
    return { channel: 'digital', provider: null };
  }
  return { channel: null, provider: null };
}

function extractBrFlatrateProviders(providersData: any): string[] {
  const list: any[] = Array.isArray(providersData?.results?.BR?.flatrate)
    ? providersData.results.BR.flatrate
    : [];
  const seen = new Set<string>();
  const out: string[] = [];
  for (const item of list) {
    const clean = normalizeBrWatchProviderName(String(item?.provider_name || ''));
    if (!clean) continue;
    const key = clean.toLowerCase();
    if (seen.has(key)) continue;
    seen.add(key);
    out.push(clean);
    if (out.length >= 4) break;
  }
  return out;
}

function resolveCapsuleAvailabilityCopy(params: {
  releaseChannel: CapsuleReleaseChannel | null;
  releaseProvider: string | null;
  watchProvidersBr: string[];
  releaseDate: string | null;
  digitalReleaseDate: string | null;
  todayYmd: string;
  activeAlertKind: CapsuleAlertKind | null;
}): { cardLabel: string | null; alertLabel: string } {
  const {
    releaseChannel,
    releaseProvider,
    watchProvidersBr,
    releaseDate,
    digitalReleaseDate,
    todayYmd,
    activeAlertKind,
  } = params;

  const isReleasedOrToday = Boolean(releaseDate && releaseDate <= todayYmd);
  const topWatch = watchProvidersBr[0] || null;
  const effectiveProvider = topWatch || releaseProvider || null;

  let cardLabel: string | null = null;
  if (isReleasedOrToday && topWatch) {
    cardLabel = `📺 ${formatPtProviderWithPrep(topWatch, true)}`;
  } else if (releaseChannel === 'streaming' && effectiveProvider) {
    cardLabel = isReleasedOrToday
      ? `📺 ${formatPtProviderWithPrep(effectiveProvider, true)}`
      : `📺 Estreia ${formatPtProviderWithPrep(effectiveProvider)}`;
  } else if (releaseChannel === 'streaming') {
    cardLabel = isReleasedOrToday ? '📺 No Streaming' : '📺 Estreia no Streaming';
  } else if (releaseChannel === 'cinema') {
    if (isReleasedOrToday && digitalReleaseDate && digitalReleaseDate <= todayYmd) {
      cardLabel = '📺 Já em Digital';
    } else if (isReleasedOrToday) {
      cardLabel = '🎟️ Nos Cinemas';
    } else {
      cardLabel = '🎟️ Estreia no Cinema';
    }
  } else if (releaseChannel === 'digital') {
    cardLabel = isReleasedOrToday ? '📺 Já em Digital' : '📺 Estreia em Digital';
  } else if (topWatch) {
    cardLabel = `📺 ${formatPtProviderWithPrep(topWatch, true)}`;
  }

  let alertLabel = '🎉 Já está disponível para assistir!';
  if (activeAlertKind === 'digital_arrival') {
    if (topWatch) {
      alertLabel = `📺 Saiu do cinema! Disponível ${formatPtProviderWithPrep(topWatch)}`;
    } else if (releaseProvider) {
      alertLabel = `📺 Saiu do cinema! Disponível ${formatPtProviderWithPrep(releaseProvider)}`;
    } else {
      alertLabel = '📺 Saiu do cinema! Chegou no Streaming/Digital';
    }
  } else if (topWatch && isReleasedOrToday) {
    alertLabel = `📺 Disponível ${formatPtProviderWithPrep(topWatch)}`;
  } else if (releaseChannel === 'streaming' && effectiveProvider) {
    alertLabel = `📺 Disponível ${formatPtProviderWithPrep(effectiveProvider)}`;
  } else if (releaseChannel === 'streaming') {
    alertLabel = '📺 Disponível no Streaming';
  } else if (releaseChannel === 'digital') {
    alertLabel = '📺 Disponível em Digital';
  } else if (releaseChannel === 'cinema') {
    alertLabel = '🎬 Disponível nos cinemas';
  }

  return { cardLabel, alertLabel };
}

function resolveTmdbAvailabilityFromDetailsAndProviders(
  tmdbDetails: any,
  providersData: any
): {
  releaseDate: string | null;
  releaseYear: number | null;
  primaryYear: number | null;
  source: 'br_release' | 'primary' | null;
  releaseChannel: CapsuleReleaseChannel | null;
  releaseProvider: string | null;
  digitalReleaseDate: string | null;
  watchProvidersBr: string[];
} {
  const best = resolveBestTmdbReleaseDateFromDetails(tmdbDetails);
  const primaryDate = cleanYmdStr(tmdbDetails?.release_date);
  const primaryYear = primaryDate ? Number(primaryDate.slice(0, 4)) : null;
  const watchProvidersBr = extractBrFlatrateProviders(providersData);

  const countries: any[] = Array.isArray(tmdbDetails?.release_dates?.results)
    ? tmdbDetails.release_dates.results
    : [];
  const collectCountryEntries = (iso: string) => {
    const entry = countries.find((c) => String(c?.iso_3166_1 || '').toUpperCase() === iso);
    const out: Array<{ date: string; type: number; note: string }> = [];
    if (entry && Array.isArray(entry.release_dates)) {
      for (const d of entry.release_dates) {
        const ymd = cleanYmdStr(d?.release_date);
        const t = Number(d?.type || 0);
        if (ymd && [1, 2, 3, 4].includes(t)) {
          out.push({ date: ymd, type: t, note: String(d?.note || '').trim() });
        }
      }
    }
    return out;
  };

  const brEntries = collectCountryEntries('BR');
  const usEntries = collectCountryEntries('US');

  const brTheatrical = brEntries
    .filter((e) => e.type === 3 || e.type === 2 || e.type === 1)
    .sort((a, b) => a.date.localeCompare(b.date));
  const brDigital = brEntries
    .filter((e) => e.type === 4)
    .sort((a, b) => a.date.localeCompare(b.date));

  const usTheatrical = usEntries
    .filter((e) => e.type === 3)
    .sort((a, b) => a.date.localeCompare(b.date));
  const usDigitalStreaming = usEntries
    .filter((e) => e.type === 4)
    .map((e) => ({ ...e, parsedNote: extractStreamingProviderFromNote(e.note) }))
    .filter((e) => e.parsedNote.channel === 'streaming')
    .sort((a, b) => a.date.localeCompare(b.date));

  let releaseChannel: CapsuleReleaseChannel | null = null;
  let releaseProvider: string | null = null;
  let digitalReleaseDate: string | null = brDigital[0]?.date || null;

  if (brTheatrical.length > 0) {
    releaseChannel = 'cinema';
    if (brDigital[0]?.note) {
      const parsedDigNote = extractStreamingProviderFromNote(brDigital[0].note);
      if (parsedDigNote.provider) releaseProvider = parsedDigNote.provider;
    }
  } else if (brDigital.length > 0) {
    const firstDig = brDigital[0];
    const parsedNote = extractStreamingProviderFromNote(firstDig.note);
    if (parsedNote.channel === 'streaming') {
      releaseChannel = 'streaming';
      releaseProvider = parsedNote.provider;
    } else {
      releaseChannel = 'digital';
      releaseProvider = parsedNote.provider;
    }
  } else if (usDigitalStreaming.length > 0 && usTheatrical.length === 0) {
    releaseChannel = 'streaming';
    releaseProvider = usDigitalStreaming[0].parsedNote.provider;
    if (!digitalReleaseDate) digitalReleaseDate = usDigitalStreaming[0].date;
  } else if (usTheatrical.length > 0) {
    releaseChannel = 'cinema';
  }

  if (watchProvidersBr.length > 0 && !releaseChannel) {
    releaseChannel = 'streaming';
    releaseProvider = releaseProvider || watchProvidersBr[0];
  } else if (watchProvidersBr.length > 0 && releaseChannel === 'streaming' && !releaseProvider) {
    releaseProvider = watchProvidersBr[0];
  }

  return {
    releaseDate: best.releaseDate,
    releaseYear: best.releaseYear,
    primaryYear,
    source: best.source,
    releaseChannel,
    releaseProvider,
    digitalReleaseDate,
    watchProvidersBr,
  };
}

export interface CapsuleReleaseRefreshDiffItem {
  capsuleId: number;
  title: string;
  originalTitle: string | null;
  posterUrl: string | null;
  tmdbId: number | null;
  changes: {
    releaseDate: { before: string | null; after: string | null; changed: boolean };
    releaseYear: { before: number | null; after: number | null; changed: boolean };
    era: { before: CapsuleVaultEra; after: CapsuleVaultEra; changed: boolean };
    availability: { before: string | null; after: string | null; changed: boolean };
    posterAdded: boolean;
    tmdbLinked: boolean;
  };
  anyChanged: boolean;
}

export interface CapsuleReleaseRefreshJob {
  jobId: string;
  status: 'running' | 'completed' | 'cancelled' | 'error';
  includeLab: boolean;
  total: number;
  processed: number;
  updatedCount: number;
  unchangedCount: number;
  errorCount: number;
  currentTitle: string;
  updatedCapsules: CapsuleReleaseRefreshDiffItem[];
  errors: Array<{ capsuleId: number; title: string; error: string }>;
  startedAt: string;
  finishedAt?: string;
}

const capsuleRefreshJobs = new Map<string, CapsuleReleaseRefreshJob>();

async function fetchTmdbMovieDetailsAntiSpoiler(tmdbId: number) {
  const res = await axios.get(`https://api.themoviedb.org/3/movie/${tmdbId}`, {
    headers: { Authorization: `Bearer ${process.env.TMDB_BEARER_TOKEN}` },
    params: { language: 'pt-BR', append_to_response: 'release_dates' },
    timeout: 12000,
  });
  return res.data;
}

async function fetchTmdbWatchProvidersAntiSpoiler(tmdbId: number) {
  try {
    const res = await axios.get(`https://api.themoviedb.org/3/movie/${tmdbId}/watch/providers`, {
      headers: { Authorization: `Bearer ${process.env.TMDB_BEARER_TOKEN}` },
      timeout: 10000,
    });
    return res.data;
  } catch {
    return null;
  }
}

async function fetchTmdbAvailabilityAntiSpoiler(tmdbId: number) {
  const [details, providers] = await Promise.all([
    fetchTmdbMovieDetailsAntiSpoiler(tmdbId),
    fetchTmdbWatchProvidersAntiSpoiler(tmdbId),
  ]);
  const parsed = resolveTmdbAvailabilityFromDetailsAndProviders(details, providers);
  return { details, providers, ...parsed };
}

function buildTmdbTitleSearchVariants(
  rawTitle?: string | null,
  rawOriginal?: string | null
): { primary: string[]; fallbacks: string[] } {
  const primary = Array.from(
    new Set([rawOriginal, rawTitle].map((s) => String(s || '').trim()).filter(Boolean))
  );
  const fallbacks: string[] = [];

  for (const base of primary) {
    // Remove palavras genéricas de anúncio ("Untitled Marvel X-Men Film" -> "X-Men")
    const stripped = base
      .replace(
        /\b(untitled|sem\s+t[ií]tulo|film|filme|movie|project|projeto|prequel|prequela|sequel|sequ[eê]ncia)\b/gi,
        ' '
      )
      .replace(/\s+/g, ' ')
      .trim();

    if (stripped && !primary.includes(stripped) && !fallbacks.includes(stripped)) {
      fallbacks.push(stripped);
    }

    const withoutStudio = stripped
      .replace(/\b(marvel|dc|disney|pixar|dreamworks|sony|warner)\b/gi, ' ')
      .replace(/\s+/g, ' ')
      .trim();

    if (
      withoutStudio &&
      withoutStudio.length >= 3 &&
      !primary.includes(withoutStudio) &&
      !fallbacks.includes(withoutStudio)
    ) {
      fallbacks.push(withoutStudio);
    }
  }

  return { primary, fallbacks };
}

async function resolveTmdbIdForCapsuleRow(row: any): Promise<number | null> {
  if (row?.tmdb_id) return Number(row.tmdb_id);
  const { primary, fallbacks } = buildTmdbTitleSearchVariants(row?.title, row?.original_title);
  const targetYear = row?.release_year != null ? Number(row.release_year) : null;
  const minEpochYear = row?.sealed_at
    ? new Date(row.sealed_at).getFullYear()
    : new Date().getFullYear();

  const trySearchQueries = async (queries: string[], isFallback: boolean): Promise<number | null> => {
    for (const q of queries) {
      const qNorm = normalizeCompareStr(q);
      const res = await axios.get('https://api.themoviedb.org/3/search/movie', {
        headers: { Authorization: `Bearer ${process.env.TMDB_BEARER_TOKEN}` },
        params: { query: q, language: 'pt-BR' },
        timeout: 12000,
      });
      const list: any[] = Array.isArray(res.data?.results) ? res.data.results : [];
      if (list.length === 0) continue;

      const sameTitle = (item: any) =>
        normalizeCompareStr(item?.title) === qNorm ||
        normalizeCompareStr(item?.original_title) === qNorm;

      if (targetYear) {
        const exactYear =
          list.find((item) => {
            const y = cleanYmdStr(item?.release_date)?.slice(0, 4);
            return y && Number(y) === targetYear && sameTitle(item);
          }) ||
          list.find((item) => {
            const y = cleanYmdStr(item?.release_date)?.slice(0, 4);
            return y && Number(y) === targetYear;
          });
        if (exactYear?.id) return Number(exactYear.id);

        if (!isFallback) {
          const nearYear = list.find((item) => {
            const y = cleanYmdStr(item?.release_date)?.slice(0, 4);
            return y && Math.abs(Number(y) - targetYear) <= 1;
          });
          if (nearYear?.id) return Number(nearYear.id);
        }

        if (targetYear >= minEpochYear) {
          const undatedExact = list.find((item) => !cleanYmdStr(item?.release_date) && sameTitle(item));
          if (undatedExact?.id) return Number(undatedExact.id);
        }
        continue;
      }

      // Sem release_year: busca título exato que seja >= ano do selo ou ainda sem data (evita homônimos antigos)
      if (!isFallback) {
        const exactUpcoming = list.find((item) => {
          if (!sameTitle(item)) return false;
          const y = cleanYmdStr(item?.release_date)?.slice(0, 4);
          return !y || Number(y) >= minEpochYear;
        });
        if (exactUpcoming?.id) return Number(exactUpcoming.id);
      }
    }
    return null;
  };

  return (await trySearchQueries(primary, false)) ?? (await trySearchQueries(fallbacks, true));
}

async function refreshSingleSealedCapsuleReleaseDate(row: any): Promise<CapsuleReleaseRefreshDiffItem> {
  const capsuleId = Number(row.id);
  const prevTmdbId = row.tmdb_id != null ? Number(row.tmdb_id) : null;
  const prevReleaseDate = cleanYmdStr(row.release_date);
  const prevReleaseYear = row.release_year != null ? Number(row.release_year) : null;
  const prevPosterUrl = row.poster_url ? String(row.poster_url).trim() : null;
  const prevEra = resolveCapsuleVaultEra(prevReleaseDate, prevReleaseYear);

  const rawPrevChannel = String(row.release_channel || '').trim();
  const prevChannel: CapsuleReleaseChannel | null =
    rawPrevChannel === 'cinema' || rawPrevChannel === 'streaming' || rawPrevChannel === 'digital'
      ? rawPrevChannel
      : null;
  const prevProvider = row.release_provider ? String(row.release_provider).trim() : null;
  const prevDigitalDate = cleanYmdStr(row.digital_release_date);
  const prevWatchProviders: string[] = Array.isArray(row.watch_providers_br)
    ? Array.from(new Set(row.watch_providers_br.map((p: any) => String(p || '').trim()).filter(Boolean)))
    : [];

  let resolvedTmdbId: number | null = null;
  try {
    resolvedTmdbId = await resolveTmdbIdForCapsuleRow(row);
  } catch {
    await new Promise((r) => setTimeout(r, 350));
    resolvedTmdbId = await resolveTmdbIdForCapsuleRow(row);
  }

  let details: any = null;
  let providers: any = null;
  if (resolvedTmdbId) {
    try {
      const avail = await fetchTmdbAvailabilityAntiSpoiler(resolvedTmdbId);
      details = avail.details;
      providers = avail.providers;
    } catch {
      await new Promise((r) => setTimeout(r, 350));
      const avail = await fetchTmdbAvailabilityAntiSpoiler(resolvedTmdbId);
      details = avail.details;
      providers = avail.providers;
    }
  }

  const parsed = details
    ? resolveTmdbAvailabilityFromDetailsAndProviders(details, providers)
    : {
        releaseDate: null,
        releaseYear: null,
        primaryYear: null,
        releaseChannel: prevChannel,
        releaseProvider: prevProvider,
        digitalReleaseDate: prevDigitalDate,
        watchProvidersBr: prevWatchProviders,
      };
  const nextTmdbId = resolvedTmdbId ?? prevTmdbId;
  const nextReleaseDate = parsed.releaseDate ?? prevReleaseDate;
  const nextReleaseYear =
    parsed.primaryYear ??
    parsed.releaseYear ??
    (nextReleaseDate ? Number(nextReleaseDate.slice(0, 4)) : null) ??
    prevReleaseYear;

  const nextChannel = parsed.releaseChannel ?? prevChannel;
  const nextProvider = parsed.releaseProvider ?? (parsed.releaseChannel ? null : prevProvider);
  const nextDigitalDate = parsed.digitalReleaseDate ?? prevDigitalDate;
  const nextWatchProviders =
    parsed.watchProvidersBr.length > 0 ? parsed.watchProvidersBr : prevWatchProviders;

  const fetchedPosterUrl = details?.poster_path
    ? `https://image.tmdb.org/t/p/w500${details.poster_path}`
    : null;
  const posterAdded = !prevPosterUrl && Boolean(fetchedPosterUrl);
  const nextPosterUrl = prevPosterUrl || fetchedPosterUrl || null;
  const nextEra = resolveCapsuleVaultEra(nextReleaseDate, nextReleaseYear);

  const todayYmd = getLocalTodayYmd(new Date());
  const prevCopy = resolveCapsuleAvailabilityCopy({
    releaseChannel: prevChannel,
    releaseProvider: prevProvider,
    watchProvidersBr: prevWatchProviders,
    releaseDate: prevReleaseDate,
    digitalReleaseDate: prevDigitalDate,
    todayYmd,
    activeAlertKind: null,
  });
  const nextCopy = resolveCapsuleAvailabilityCopy({
    releaseChannel: nextChannel,
    releaseProvider: nextProvider,
    watchProvidersBr: nextWatchProviders,
    releaseDate: nextReleaseDate,
    digitalReleaseDate: nextDigitalDate,
    todayYmd,
    activeAlertKind: null,
  });

  const dateChanged = nextReleaseDate !== prevReleaseDate;
  const yearChanged = nextReleaseYear !== prevReleaseYear;
  const eraChanged = nextEra !== prevEra;
  const tmdbLinked = !prevTmdbId && Boolean(nextTmdbId);
  const availabilityFieldsChanged =
    nextChannel !== prevChannel ||
    nextProvider !== prevProvider ||
    nextDigitalDate !== prevDigitalDate ||
    JSON.stringify(nextWatchProviders) !== JSON.stringify(prevWatchProviders);
  const availabilityLabelChanged =
    nextEra !== 'past' && nextCopy.cardLabel !== prevCopy.cardLabel && Boolean(nextCopy.cardLabel);
  const anyChanged =
    dateChanged || yearChanged || posterAdded || tmdbLinked || availabilityFieldsChanged;
  const movedToFuture = Boolean(dateChanged && nextReleaseDate && nextReleaseDate > todayYmd);

  if (anyChanged) {
    await query(
      `
      UPDATE future_capsules
      SET tmdb_id = COALESCE($2, tmdb_id),
          release_date = $3,
          release_year = $4,
          poster_url = COALESCE(NULLIF($5, ''), poster_url),
          release_channel = $7,
          release_provider = $8,
          digital_release_date = $9,
          watch_providers_br = $10::jsonb,
          release_alert_dismissed_at = CASE WHEN $6 THEN NULL ELSE release_alert_dismissed_at END,
          release_alert_snoozed_until = CASE WHEN $6 THEN NULL ELSE release_alert_snoozed_until END,
          updated_at = CURRENT_TIMESTAMP
      WHERE id = $1
      `,
      [
        capsuleId,
        nextTmdbId,
        nextReleaseDate,
        nextReleaseYear,
        nextPosterUrl || '',
        movedToFuture,
        nextChannel,
        nextProvider,
        nextDigitalDate,
        JSON.stringify(nextWatchProviders),
      ]
    );
  }

  return {
    capsuleId,
    title: String(row.title || ''),
    originalTitle: row.original_title ? String(row.original_title) : null,
    posterUrl: nextPosterUrl,
    tmdbId: nextTmdbId,
    changes: {
      releaseDate: { before: prevReleaseDate, after: nextReleaseDate, changed: dateChanged },
      releaseYear: { before: prevReleaseYear, after: nextReleaseYear, changed: yearChanged },
      era: { before: prevEra, after: nextEra, changed: eraChanged },
      availability: {
        before: prevCopy.cardLabel,
        after: nextCopy.cardLabel,
        changed: availabilityLabelChanged,
      },
      posterAdded,
      tmdbLinked,
    },
    anyChanged,
  };
}

export async function startCapsuleReleaseDateRefreshJob(
  options: { includeLab?: boolean } = {}
): Promise<CapsuleReleaseRefreshJob> {
  for (const existing of capsuleRefreshJobs.values()) {
    if (existing.status === 'running') {
      return existing;
    }
  }

  await ensureFutureCapsulesTable();
  const includeLab = options.includeLab !== false;
  const whereLab = includeLab ? '' : 'AND is_lab = FALSE';
  const res = await query(
    `SELECT * FROM future_capsules WHERE status = 'sealed' ${whereLab} ORDER BY id ASC`
  );
  const rows = res.rows || [];

  const jobId = `cap_ref_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
  const job: CapsuleReleaseRefreshJob = {
    jobId,
    status: 'running',
    includeLab,
    total: rows.length,
    processed: 0,
    updatedCount: 0,
    unchangedCount: 0,
    errorCount: 0,
    currentTitle: rows[0]?.title ? String(rows[0].title) : '',
    updatedCapsules: [],
    errors: [],
    startedAt: new Date().toISOString(),
  };

  capsuleRefreshJobs.set(jobId, job);

  (async () => {
    const CONCURRENCY = 4;
    let cursor = 0;

    const worker = async () => {
      while (cursor < rows.length) {
        if (job.status === 'cancelled') return;
        const idx = cursor++;
        const row = rows[idx];
        if (!row) continue;

        job.currentTitle = String(row.title || '');
        try {
          const diff = await refreshSingleSealedCapsuleReleaseDate(row);
          if (diff.anyChanged) {
            job.updatedCount++;
            job.updatedCapsules.push(diff);
          } else {
            job.unchangedCount++;
          }
        } catch (err: any) {
          job.errorCount++;
          job.errors.push({
            capsuleId: Number(row.id),
            title: String(row.title || `#${row.id}`),
            error: err?.message || 'Erro ao consultar TMDB',
          });
        } finally {
          job.processed++;
        }
      }
    };

    try {
      await Promise.all(
        Array.from({ length: Math.min(CONCURRENCY, Math.max(1, rows.length)) }, () => worker())
      );
      if (job.status !== 'cancelled') {
        job.status = 'completed';
      }
    } catch (err: any) {
      job.status = 'error';
      console.error('[FutureCapsules] Erro no batch de datas de lançamento:', err?.message);
    } finally {
      job.finishedAt = new Date().toISOString();
    }
  })();

  return job;
}

export function getCapsuleReleaseDateRefreshJob(jobId: string): CapsuleReleaseRefreshJob | null {
  return capsuleRefreshJobs.get(jobId) || null;
}

export function cancelCapsuleReleaseDateRefreshJob(jobId: string): boolean {
  const job = capsuleRefreshJobs.get(jobId);
  if (!job || job.status !== 'running') return false;
  job.status = 'cancelled';
  return true;
}

export async function getFutureCapsulesDashboard(options: { includeLab?: boolean } = {}) {
  await ensureFutureCapsulesTable();
  const includeLab = options.includeLab !== false;
  const whereClause = includeLab ? '' : 'WHERE is_lab = FALSE';

  const res = await query(
    `SELECT * FROM future_capsules ${whereClause} ORDER BY sealed_at DESC, id DESC`
  );
  const all = (res.rows || []).map(serializeCapsuleRow);

  const sealed = all.filter((c) => c.status === 'sealed').sort(compareCapsulesByReleaseAsc);
  const readyToReveal = all
    .filter((c) => c.status === 'ready_to_reveal')
    .sort(compareCapsulesByReleaseAsc);
  const revealedDesc = all
    .filter((c) => c.status === 'revealed' && c.duelResult)
    .sort((a, b) => {
      const ta = a.revealedAt ? new Date(a.revealedAt).getTime() : 0;
      const tb = b.revealedAt ? new Date(b.revealedAt).getTime() : 0;
      return tb - ta || b.id - a.id;
    });

  const revealedChrono = [...revealedDesc].reverse();

  let syncedCount = 0;
  let paradoxCount = 0;
  let waitSum = 0;
  let longestWaitDays = 0;
  let longestWaitTitle: string | null = null;

  for (const cap of revealedChrono) {
    const d = cap.duelResult!;
    if (d.isSynced) syncedCount += 1;
    else paradoxCount += 1;
    const w = Math.max(0, Number(d.waitDays ?? cap.daysInVault ?? 0));
    waitSum += w;
    if (w >= longestWaitDays) {
      longestWaitDays = w;
      longestWaitTitle = cap.title;
    }
  }

  const toBeltHolder = (cap: any, metricLabel: string, metricValue: number) =>
    cap
      ? {
          capsuleId: cap.id,
          title: cap.title,
          posterUrl: cap.posterUrl,
          releaseYear: cap.releaseYear,
          metricLabel,
          metricValue,
          phaseId: cap.duelResult?.phaseId || 'sinal_firme',
          phaseIcon: cap.duelResult?.phaseIcon || '📡',
          isLab: cap.isLab,
        }
      : null;

  const bestAccuracyCap =
    [...revealedDesc].sort((a, b) => (b.duelResult?.accuracy || 0) - (a.duelResult?.accuracy || 0))[0] || null;

  const biggestIllusionCap =
    [...revealedDesc]
      .filter((c) => (c.duelResult?.userSignedDelta || 0) < 0)
      .sort((a, b) => (a.duelResult?.userSignedDelta || 0) - (b.duelResult?.userSignedDelta || 0))[0] || null;

  const biggestSurpriseCap =
    [...revealedDesc]
      .filter((c) => (c.duelResult?.userSignedDelta || 0) > 0)
      .sort((a, b) => (b.duelResult?.userSignedDelta || 0) - (a.duelResult?.userSignedDelta || 0))[0] || null;

  const wildestCriticMissCap =
    [...revealedDesc]
      .filter((c) => c.duelResult?.criticsAvgError100 !== null && c.duelResult?.criticsAvgError100 !== undefined)
      .sort((a, b) => (b.duelResult?.criticsAvgError100 || 0) - (a.duelResult?.criticsAvgError100 || 0))[0] || null;

  const soulReaderCap =
    [...revealedDesc]
      .filter((c) => (c.duelResult?.tags?.hits?.length || 0) > 0)
      .sort(
        (a, b) =>
          (b.duelResult?.tags?.hits?.length || 0) - (a.duelResult?.tags?.hits?.length || 0) ||
          (b.duelResult?.tags?.score || 0) - (a.duelResult?.tags?.score || 0)
      )[0] || null;

  const mostPatientCap =
    [...revealedDesc].sort(
      (a, b) => (b.duelResult?.waitDays || b.daysInVault || 0) - (a.duelResult?.waitDays || a.daysInVault || 0)
    )[0] || null;

  const belts = [
    {
      key: 'best_accuracy',
      icon: '🎯',
      title: 'Maior Acerto da História',
      desc: 'Maior precisão global numa única cápsula',
      holder: toBeltHolder(
        bestAccuracyCap,
        bestAccuracyCap ? `${bestAccuracyCap.duelResult!.accuracy}% de precisão` : '',
        bestAccuracyCap?.duelResult?.accuracy || 0
      ),
    },
    {
      key: 'biggest_illusion',
      icon: '📉',
      title: 'Maior Queda de Nota',
      desc: 'Maior queda entre a nota que você previu e a nota final após assistir',
      holder: toBeltHolder(
        biggestIllusionCap,
        biggestIllusionCap
          ? `${biggestIllusionCap.duelResult!.userSignedDelta.toFixed(2)} pts (${biggestIllusionCap.predictions!.userRating.toFixed(2)} → ${biggestIllusionCap.realSnapshot!.userRating.toFixed(2)})`
          : '',
        biggestIllusionCap ? Math.abs(biggestIllusionCap.duelResult!.userSignedDelta) : 0
      ),
    },
    {
      key: 'biggest_surprise',
      icon: '⚡',
      title: 'Maior Reviravolta',
      desc: 'O filme que você mais subestimou antes de assistir',
      holder: toBeltHolder(
        biggestSurpriseCap,
        biggestSurpriseCap
          ? `+${biggestSurpriseCap.duelResult!.userSignedDelta.toFixed(2)} pts (${biggestSurpriseCap.predictions!.userRating.toFixed(2)} → ${biggestSurpriseCap.realSnapshot!.userRating.toFixed(2)})`
          : '',
        biggestSurpriseCap?.duelResult?.userSignedDelta || 0
      ),
    },
    {
      key: 'wildest_critic',
      icon: '🍅',
      title: 'Chute Mais Bizarro na Crítica',
      desc: 'Maior distância entre seu chute e a média oficial dos críticos',
      holder: toBeltHolder(
        wildestCriticMissCap,
        wildestCriticMissCap ? `Erro de ${wildestCriticMissCap.duelResult!.criticsAvgError100}% na crítica` : '',
        wildestCriticMissCap?.duelResult?.criticsAvgError100 || 0
      ),
    },
    {
      key: 'soul_reader',
      icon: '🏷️',
      title: 'Leitor de Almas',
      desc: 'Recorde de tags pessoais cravadas em um só filme',
      holder: toBeltHolder(
        soulReaderCap,
        soulReaderCap ? `${soulReaderCap.duelResult!.tags.hits.length} tag(s) cravada(s)` : '',
        soulReaderCap?.duelResult?.tags?.hits?.length || 0
      ),
    },
    {
      key: 'most_patient',
      icon: '🕸️',
      title: 'Relíquia Mais Paciente',
      desc: 'Mais dias trancada no cofre antes da revelação',
      holder: toBeltHolder(
        mostPatientCap,
        mostPatientCap ? `${mostPatientCap.duelResult!.waitDays} dia(s) no cofre` : '',
        mostPatientCap?.duelResult?.waitDays || 0
      ),
    },
  ];

  const nRev = revealedChrono.length;
  const avgAccuracy =
    nRev > 0 ? Math.round(revealedChrono.reduce((s, c) => s + (c.duelResult?.accuracy || 0), 0) / nRev) : 0;

  let userErrSum = 0;
  let userSignedSum = 0;
  let cinemaHits = 0;
  let tagScoreSum = 0;
  let milestoneScoreSum = 0;
  let criticCatHits = 0;
  let criticCatTotal = 0;
  const criticErrors: number[] = [];

  const seismograph = revealedChrono.map((c, idx) => {
    const d = c.duelResult!;
    userErrSum += d.userDiff;
    userSignedSum += d.userSignedDelta;
    if (d.cinema.hit) cinemaHits += 1;
    tagScoreSum += d.tags.score;
    milestoneScoreSum += d.milestones.score;
    if (d.critics?.active && d.critics.diff !== null) {
      criticErrors.push(d.critics.diff);
      criticCatTotal += 1;
      if (d.critics.categoryHit) criticCatHits += 1;
    }
    return {
      index: idx + 1,
      id: c.id,
      title: c.title,
      phaseId: d.phaseId,
      phaseLabel: d.phaseLabel,
      accuracy: d.accuracy,
      userSignedDelta: d.userSignedDelta,
      predUser: c.predictions?.userRating ?? null,
      realUser: c.realSnapshot?.userRating ?? null,
    };
  });

  const avgUserSigned = nRev > 0 ? Number((userSignedSum / nRev).toFixed(2)) : 0;
  const biasProfile =
    nRev === 0
      ? { label: 'Sem Dados', icon: '🔮', desc: 'Revele cápsulas para calibrar seu viés de previsão.' }
      : avgUserSigned <= -0.45
        ? {
            label: 'Otimista de Hype',
            icon: '🔥',
            desc: `Na média, você prevê ${Math.abs(avgUserSigned).toFixed(2)} pts acima do que dá depois de assistir.`,
          }
        : avgUserSigned >= 0.45
          ? {
              label: 'Cético Surpreendido',
              icon: '💎',
              desc: `Na média, os filmes superam seus chutes em +${avgUserSigned.toFixed(2)} pts.`,
            }
          : {
              label: 'Balança Cirúrgica',
              icon: '⚖️',
              desc: 'Você quase não se ilude nem subestima — seu chute anda colado na sua nota real!',
            };

  const avgCriticErr =
    criticErrors.length > 0
      ? Number((criticErrors.reduce((a, b) => a + b, 0) / criticErrors.length).toFixed(1))
      : null;

  const biasStats = {
    totalRevealed: nRev,
    avgAccuracy,
    avgUserError: nRev > 0 ? Number((userErrSum / nRev).toFixed(2)) : null,
    avgUserSigned,
    avgCriticError: avgCriticErr,
    criticCategoryHitPct:
      criticCatTotal > 0 ? Math.round((criticCatHits / criticCatTotal) * 100) : null,
    cinemaAccuracyPct: nRev > 0 ? Math.round((cinemaHits / nRev) * 100) : null,
    tagsAccuracyPct: nRev > 0 ? Math.round(tagScoreSum / nRev) : null,
    milestonesAccuracyPct: nRev > 0 ? Math.round(milestoneScoreSum / nRev) : null,
    biasProfile,
  };

  const releaseAlerts = sealed.filter(
    (c) => c.isRealReleaseAlert || (includeLab && c.hasActiveReleaseAlert)
  );

  return {
    readyCount: readyToReveal.length,
    releaseAlertCount: releaseAlerts.length,
    sealedCount: sealed.length,
    revealedCount: revealedDesc.length,
    labCount: all.filter((c) => c.isLab).length,
    sealed,
    releaseAlerts,
    readyToReveal,
    revealed: revealedDesc,
    syncSummary: {
      syncedCount,
      paradoxCount,
      totalRevealed: nRev,
      syncRate: nRev > 0 ? Math.round((syncedCount / nRev) * 100) : 0,
    },
    vaultTiming: {
      avgWaitDays: nRev > 0 ? Math.round(waitSum / nRev) : 0,
      longestWaitDays,
      longestWaitTitle,
    },
    chronicleProfile: buildCapsuleChronicleTitle(syncedCount, avgAccuracy, nRev),
    belts,
    biasStats,
    seismograph,
  };
}

export interface BatchCapsuleLookupRowInput {
  clientRowId: string;
  title: string;
  originalTitle?: string | null;
  hint?: string | null;
  releaseYear?: number | null;
}

export interface BatchCapsuleTmdbCandidate {
  tmdbId: number;
  title: string;
  originalTitle: string | null;
  releaseDate: string | null;
  releaseYear: number | null;
  releaseChannel: CapsuleReleaseChannel | null;
  releaseProvider: string | null;
  digitalReleaseDate: string | null;
  watchProvidersBr: string[];
  channelBadge: string | null;
  posterUrl: string | null;
  directors: string[];
  cast: string[];
  alreadyInCatalog: boolean;
  existingCapsule: { id: number; status: string; isLab: boolean } | null;
  matchedByHint: boolean;
}

export interface BatchCapsuleResolveResult {
  clientRowId: string;
  matchStatus: 'matched' | 'ambiguous' | 'not_found' | 'error';
  selectedCandidate: BatchCapsuleTmdbCandidate | null;
  candidates: BatchCapsuleTmdbCandidate[];
  errorMessage?: string;
}

export async function resolveFutureCapsulesBatchFromTmdb(
  items: BatchCapsuleLookupRowInput[]
): Promise<BatchCapsuleResolveResult[]> {
  await ensureFutureCapsulesTable();
  const cleanItems = Array.isArray(items) ? items.slice(0, 60) : [];
  if (cleanItems.length === 0) return [];

  const [moviesRes, capsulesRes] = await Promise.all([
    query(`SELECT id, tmdb_id, title, original_title, release_year FROM movies`).catch(() => ({ rows: [] })),
    query(`SELECT id, tmdb_id, title, release_year, status, is_lab FROM future_capsules`).catch(() => ({
      rows: [],
    })),
  ]);

  const watchedTmdbIds = new Set<number>();
  const watchedTitleYear = new Set<string>();
  for (const m of moviesRes.rows || []) {
    if (m.tmdb_id) watchedTmdbIds.add(Number(m.tmdb_id));
    const yr = m.release_year ? String(m.release_year) : '';
    if (m.title) watchedTitleYear.add(`${normalizeCompareStr(m.title)}__${yr}`);
    if (m.original_title) watchedTitleYear.add(`${normalizeCompareStr(m.original_title)}__${yr}`);
  }

  const capsuleByTmdb = new Map<number, { id: number; status: string; isLab: boolean }>();
  const capsuleByTitleYear = new Map<string, { id: number; status: string; isLab: boolean }>();
  for (const c of capsulesRes.rows || []) {
    const info = { id: Number(c.id), status: String(c.status), isLab: Boolean(c.is_lab) };
    if (c.tmdb_id) capsuleByTmdb.set(Number(c.tmdb_id), info);
    const yr = c.release_year ? String(c.release_year) : '';
    if (c.title) capsuleByTitleYear.set(`${normalizeCompareStr(c.title)}__${yr}`, info);
  }

  const tokenHeader = { Authorization: `Bearer ${process.env.TMDB_BEARER_TOKEN}` };
  const results: BatchCapsuleResolveResult[] = new Array(cleanItems.length);
  let cursor = 0;

  const resolveSingle = async (row: BatchCapsuleLookupRowInput): Promise<BatchCapsuleResolveResult> => {
    const title = String(row.title || '').trim();
    const originalTitle = String(row.originalTitle || '').trim();
    const hint = String(row.hint || '').trim();
    const yrNum =
      row.releaseYear != null && Number.isFinite(Number(row.releaseYear))
        ? Number(row.releaseYear)
        : null;

    if (!title && !originalTitle) {
      return {
        clientRowId: row.clientRowId,
        matchStatus: 'not_found',
        selectedCandidate: null,
        candidates: [],
      };
    }

    const { primary: searchQueries, fallbacks: fallbackQueries } = buildTmdbTitleSearchVariants(
      title,
      originalTitle
    );
    const candidateIdsMap = new Map<number, { score: number; matchedByHint: boolean }>();

    const registerId = (id: number, scoreBoost: number, matchedByHint = false) => {
      if (!id) return;
      const prev = candidateIdsMap.get(id);
      if (!prev) {
        candidateIdsMap.set(id, { score: scoreBoost, matchedByHint });
      } else {
        prev.score += scoreBoost;
        if (matchedByHint) prev.matchedByHint = true;
      }
    };

    const qNorms = [...searchQueries, ...fallbackQueries]
      .map((q) => normalizeCompareStr(q))
      .filter(Boolean);

    // 1. Se houver dica de pessoa (ator/diretor), consulta filmografia dela para desambiguar homônimos (ex: Shiver + Keanu Reeves)
    if (hint && !/^\d{4}$/.test(hint)) {
      try {
        const pRes = await axios.get('https://api.themoviedb.org/3/search/person', {
          headers: tokenHeader,
          params: { query: hint },
          timeout: 10000,
        });
        const personId = pRes.data?.results?.[0]?.id;
        if (personId) {
          const crRes = await axios.get(`https://api.themoviedb.org/3/person/${personId}/movie_credits`, {
            headers: tokenHeader,
            params: { language: 'pt-BR' },
            timeout: 10000,
          });
          const credits = [...(crRes.data?.cast || []), ...(crRes.data?.crew || [])];
          for (const c of credits) {
            const ct = normalizeCompareStr(c?.title);
            const co = normalizeCompareStr(c?.original_title);
            const matched = qNorms.some(
              (qn) => ct === qn || co === qn || ct.includes(qn) || co.includes(qn)
            );
            if (!matched) continue;
            const cYr = cleanYmdStr(c?.release_date) ? Number(cleanYmdStr(c?.release_date)!.slice(0, 4)) : null;
            if (yrNum && cYr && Math.abs(yrNum - cYr) > 2) continue;
            const exactBoost = qNorms.some((qn) => ct === qn || co === qn) ? 120 : 80;
            registerId(Number(c.id), exactBoost, true);
          }
        }
      } catch {
        // Ignora falha pontual na dica de pessoa
      }
    }

    // 2. Busca por título no TMDB /search/movie (queries principais e fallback sem palavras filler)
    const runSearchPass = async (queriesList: string[], isFallbackPass: boolean) => {
      for (const q of queriesList) {
        try {
          const sRes = await axios.get('https://api.themoviedb.org/3/search/movie', {
            headers: tokenHeader,
            params: { query: q, language: 'pt-BR' },
            timeout: 10000,
          });
          const list: any[] = Array.isArray(sRes.data?.results) ? sRes.data.results : [];
          const qn = normalizeCompareStr(q);
          list.slice(0, 12).forEach((item, idx) => {
            const itemYr = cleanYmdStr(item?.release_date)
              ? Number(cleanYmdStr(item?.release_date)!.slice(0, 4))
              : null;
            if (yrNum && itemYr && Math.abs(yrNum - itemYr) > 2) return;
            if (isFallbackPass && !yrNum && (!itemYr || itemYr < new Date().getFullYear())) return;
            const itNorm = normalizeCompareStr(item?.title);
            const ioNorm = normalizeCompareStr(item?.original_title);
            let sc = Math.max(10, (isFallbackPass ? 28 : 40) - idx * 3);
            if (itNorm === qn || ioNorm === qn) sc += 35;
            if (yrNum && itemYr === yrNum) sc += 45;
            registerId(Number(item.id), sc, false);
          });
        } catch {
          // segue para próxima query
        }
      }
    };

    await runSearchPass(searchQueries, false);
    if (candidateIdsMap.size === 0 && fallbackQueries.length > 0) {
      await runSearchPass(fallbackQueries, true);
    }

    const sortedIds = Array.from(candidateIdsMap.entries())
      .sort((a, b) => b[1].score - a[1].score)
      .slice(0, 5);

    if (sortedIds.length === 0) {
      return {
        clientRowId: row.clientRowId,
        matchStatus: 'not_found',
        selectedCandidate: null,
        candidates: [],
      };
    }

    const candidates: BatchCapsuleTmdbCandidate[] = [];
    for (const [tmdbId, meta] of sortedIds) {
      try {
        const [detRes, provData] = await Promise.all([
          axios.get(`https://api.themoviedb.org/3/movie/${tmdbId}`, {
            headers: tokenHeader,
            params: { language: 'pt-BR', append_to_response: 'release_dates,credits' },
            timeout: 10000,
          }),
          fetchTmdbWatchProvidersAntiSpoiler(tmdbId),
        ]);
        const d = detRes.data;
        const avail = resolveTmdbAvailabilityFromDetailsAndProviders(d, provData);
        const candidateYear = avail.primaryYear ?? avail.releaseYear ?? null;
        const yrKey = candidateYear ? String(candidateYear) : '';
        const tStr = String(d?.title || d?.original_title || '');
        const oStr = d?.original_title && d.original_title !== tStr ? String(d.original_title) : null;
        const era = resolveCapsuleVaultEra(avail.releaseDate, candidateYear);
        const availCopy = resolveCapsuleAvailabilityCopy({
          releaseChannel: avail.releaseChannel,
          releaseProvider: avail.releaseProvider,
          watchProvidersBr: avail.watchProvidersBr,
          releaseDate: avail.releaseDate,
          digitalReleaseDate: avail.digitalReleaseDate,
          todayYmd: getLocalTodayYmd(new Date()),
          activeAlertKind: null,
        });

        // ANTI-SPOILER ESTRITO: apenas título, data, canal, pôster e elenco/diretor (zero sinopse/notas)
        const directors: string[] = (d?.credits?.crew || [])
          .filter((c: any) => c?.job === 'Director' && c?.name)
          .slice(0, 2)
          .map((c: any) => String(c.name));
        const cast: string[] = (d?.credits?.cast || [])
          .filter((c: any) => c?.name)
          .slice(0, 3)
          .map((c: any) => String(c.name));

        const alreadyInCatalog =
          watchedTmdbIds.has(tmdbId) ||
          watchedTitleYear.has(`${normalizeCompareStr(tStr)}__${yrKey}`) ||
          (oStr ? watchedTitleYear.has(`${normalizeCompareStr(oStr)}__${yrKey}`) : false);

        const existingCapsule =
          capsuleByTmdb.get(tmdbId) ||
          capsuleByTitleYear.get(`${normalizeCompareStr(tStr)}__${yrKey}`) ||
          null;

        const hintLower = normalizeCompareStr(hint);
        const creditHit =
          Boolean(hintLower && !/^\d{4}$/.test(hintLower)) &&
          ([...directors, ...cast].some((n) => normalizeCompareStr(n).includes(hintLower)));

        candidates.push({
          tmdbId,
          title: tStr,
          originalTitle: oStr,
          releaseDate: avail.releaseDate,
          releaseYear: candidateYear,
          releaseChannel: avail.releaseChannel,
          releaseProvider: avail.releaseProvider,
          digitalReleaseDate: avail.digitalReleaseDate,
          watchProvidersBr: avail.watchProvidersBr,
          channelBadge: era === 'past' ? null : availCopy.cardLabel,
          posterUrl: d?.poster_path ? `https://image.tmdb.org/t/p/w500${d.poster_path}` : null,
          directors,
          cast,
          alreadyInCatalog,
          existingCapsule,
          matchedByHint: meta.matchedByHint || creditHit,
        });
      } catch {
        // ignora candidato com erro individual
      }
    }

    if (candidates.length === 0) {
      return {
        clientRowId: row.clientRowId,
        matchStatus: 'not_found',
        selectedCandidate: null,
        candidates: [],
      };
    }

    // Garante candidatos encontrados pela dica no topo
    candidates.sort((a, b) => Number(b.matchedByHint) - Number(a.matchedByHint));
    const top = candidates[0];
    const hasExactYear = Boolean(yrNum && top.releaseYear === yrNum);
    const hasExactTitle = qNorms.some(
      (qn) => normalizeCompareStr(top.title) === qn || normalizeCompareStr(top.originalTitle) === qn
    );
    const currentYrNow = new Date().getFullYear();

    // Evita pré-selecionar filmes antigos desconexos quando usuário busca título sem ficha ainda (ex: Michael 2)
    const likelyUnrelatedLegacy =
      !yrNum &&
      !top.matchedByHint &&
      !hasExactTitle &&
      Boolean(top.releaseYear && top.releaseYear < currentYrNow);

    const strongWinner =
      !likelyUnrelatedLegacy &&
      (top.matchedByHint ||
        candidates.length === 1 ||
        (hasExactYear && hasExactTitle) ||
        (hasExactYear && candidates.every((c) => c.tmdbId === top.tmdbId || c.releaseYear !== yrNum)));

    return {
      clientRowId: row.clientRowId,
      matchStatus: strongWinner ? 'matched' : 'ambiguous',
      selectedCandidate: likelyUnrelatedLegacy ? null : top,
      candidates,
    };
  };

  const worker = async () => {
    while (cursor < cleanItems.length) {
      const idx = cursor++;
      const item = cleanItems[idx];
      if (!item) continue;
      try {
        results[idx] = await resolveSingle(item);
      } catch (err: any) {
        results[idx] = {
          clientRowId: item.clientRowId,
          matchStatus: 'error',
          selectedCandidate: null,
          candidates: [],
          errorMessage: err?.message || 'Erro ao buscar no TMDB',
        };
      }
    }
  };

  await Promise.all(
    Array.from({ length: Math.min(3, Math.max(1, cleanItems.length)) }, () => worker())
  );

  return results;
}

export async function createFutureCapsulesBatch(
  capsules: Array<{
    tmdbId?: number | null;
    title: string;
    originalTitle?: string | null;
    releaseYear?: number | null;
    releaseDate?: string | null;
    posterUrl?: string | null;
    releaseChannel?: CapsuleReleaseChannel | null;
    releaseProvider?: string | null;
    digitalReleaseDate?: string | null;
    watchProvidersBr?: string[] | null;
    notifyOnDigital?: boolean;
    predictedUserRating: number;
    predictedCriticAvg?: number | null;
    predictedCinema?: boolean;
    predictedTags?: string[];
    predictedTrophiesCount?: number;
    predictedAlbumCount?: number;
    predictedTotalMilestones?: number;
    noteToFuture?: string | null;
    isLab?: boolean;
  }>,
  options: { includeLab?: boolean } = {}
) {
  await ensureFutureCapsulesTable();
  const list = Array.isArray(capsules) ? capsules.slice(0, 60) : [];
  if (list.length === 0) {
    throw new Error('Nenhuma cápsula enviada para criação em lote.');
  }

  const existingRes = await query(`SELECT id, tmdb_id, title, release_year FROM future_capsules`);
  const existingTmdb = new Set<number>();
  const existingTitles = new Set<string>();
  for (const r of existingRes.rows || []) {
    if (r.tmdb_id) existingTmdb.add(Number(r.tmdb_id));
    if (r.title) existingTitles.add(normalizeCompareStr(r.title));
  }

  const created: any[] = [];
  const skipped: Array<{ title: string; reason: string }> = [];

  for (const item of list) {
    const cleanTitle = String(item?.title || '').trim();
    if (!cleanTitle) continue;
    const tId = item?.tmdbId ? Number(item.tmdbId) : null;
    if ((tId && existingTmdb.has(tId)) || existingTitles.has(normalizeCompareStr(cleanTitle))) {
      skipped.push({ title: cleanTitle, reason: 'Já existe uma cápsula com esse filme no cofre.' });
      continue;
    }

    const row = await createFutureCapsule({
      ...item,
      isLab: options.includeLab ? Boolean(item.isLab) : false,
    });
    created.push(row);
    if (tId) existingTmdb.add(tId);
    existingTitles.add(normalizeCompareStr(cleanTitle));
  }

  const dashboard = await getFutureCapsulesDashboard({ includeLab: options.includeLab === true });
  return {
    createdCount: created.length,
    skippedCount: skipped.length,
    created,
    skipped,
    dashboard,
  };
}

export async function labTriggerCapsuleReleaseAlert(
  params: { capsuleId?: number | null; mode?: CapsuleAlertKind } = {}
) {
  await ensureFutureCapsulesTable();
  const mode: CapsuleAlertKind = params.mode === 'digital_arrival' ? 'digital_arrival' : 'premiere';
  let targetRow: any = null;

  if (params.capsuleId) {
    const r = await query(
      `SELECT * FROM future_capsules WHERE id = $1 AND status = 'sealed'`,
      [Number(params.capsuleId)]
    );
    targetRow = r.rows?.[0] || null;
    if (!targetRow) {
      throw new Error('Cápsula lacrada não encontrada para simular aviso.');
    }
    if (mode === 'digital_arrival') {
      const isLabRow = Boolean(targetRow.is_lab);
      const upd = await query(
        `
        UPDATE future_capsules
        SET lab_simulated_digital_alert = TRUE,
            digital_alert_dismissed_at = NULL,
            digital_alert_snoozed_until = NULL,
            watch_providers_br = CASE
              WHEN $2 AND jsonb_array_length(COALESCE(watch_providers_br, '[]'::jsonb)) = 0
                THEN '["Netflix"]'::jsonb
              ELSE watch_providers_br
            END,
            updated_at = CURRENT_TIMESTAMP
        WHERE id = $1
        RETURNING *
        `,
        [targetRow.id, isLabRow]
      );
      targetRow = upd.rows[0];
    } else {
      const upd = await query(
        `
        UPDATE future_capsules
        SET lab_simulated_alert = TRUE,
            release_alert_dismissed_at = NULL,
            release_alert_snoozed_until = NULL,
            updated_at = CURRENT_TIMESTAMP
        WHERE id = $1
        RETURNING *
        `,
        [targetRow.id]
      );
      targetRow = upd.rows[0];
    }
  } else {
    const todayYmd = getLocalTodayYmd(new Date());
    const todayYr = Number(todayYmd.slice(0, 4));
    const samplePool =
      mode === 'digital_arrival'
        ? [
            {
              title: 'Duna: Messias (Lab Streaming)',
              originalTitle: 'Dune: Messiah',
              posterUrl: 'https://image.tmdb.org/t/p/w500/1pdfLvkbY9ohJlCjQH2CZjjYVvJ.jpg',
              releaseChannel: 'cinema' as CapsuleReleaseChannel,
              releaseProvider: null as string | null,
              digitalReleaseDate: todayYmd,
              watchProvidersBr: ['Netflix'],
              notifyOnDigital: true,
            },
            {
              title: 'Interestelar (Lab Streaming)',
              originalTitle: 'Interstellar',
              posterUrl: 'https://image.tmdb.org/t/p/w500/nCbkOyOMTEwlEV0LtCOvCnwEONA.jpg',
              releaseChannel: 'cinema' as CapsuleReleaseChannel,
              releaseProvider: null as string | null,
              digitalReleaseDate: todayYmd,
              watchProvidersBr: ['Prime Video'],
              notifyOnDigital: true,
            },
          ]
        : [
            {
              title: 'Duna: Messias (Lab Estreia)',
              originalTitle: 'Dune: Messiah',
              posterUrl: 'https://image.tmdb.org/t/p/w500/1pdfLvkbY9ohJlCjQH2CZjjYVvJ.jpg',
              releaseChannel: 'cinema' as CapsuleReleaseChannel,
              releaseProvider: null as string | null,
              digitalReleaseDate: null as string | null,
              watchProvidersBr: [] as string[],
              notifyOnDigital: false,
            },
            {
              title: 'Interestelar: Edição Especial (Lab Estreia)',
              originalTitle: 'Interstellar',
              posterUrl: 'https://image.tmdb.org/t/p/w500/nCbkOyOMTEwlEV0LtCOvCnwEONA.jpg',
              releaseChannel: 'streaming' as CapsuleReleaseChannel,
              releaseProvider: 'Netflix' as string | null,
              digitalReleaseDate: todayYmd,
              watchProvidersBr: ['Netflix'],
              notifyOnDigital: false,
            },
            {
              title: 'A Chegada: Sessão do Futuro (Lab Estreia)',
              originalTitle: 'Arrival',
              posterUrl: 'https://image.tmdb.org/t/p/w500/pEzNVQfdzYAdn0FRgsmN03Gj2uM.jpg',
              releaseChannel: 'cinema' as CapsuleReleaseChannel,
              releaseProvider: null as string | null,
              digitalReleaseDate: null as string | null,
              watchProvidersBr: [] as string[],
              notifyOnDigital: false,
            },
          ];
    const pick = samplePool[Math.floor(Math.random() * samplePool.length)];
    const sealedPast = new Date(Date.now() - 12 * 86400000).toISOString();
    const created = await createFutureCapsule({
      title: pick.title,
      originalTitle: pick.originalTitle,
      releaseYear: todayYr,
      releaseDate: todayYmd,
      posterUrl: pick.posterUrl,
      releaseChannel: pick.releaseChannel,
      releaseProvider: pick.releaseProvider,
      digitalReleaseDate: pick.digitalReleaseDate,
      watchProvidersBr: pick.watchProvidersBr,
      notifyOnDigital: pick.notifyOnDigital,
      predictedUserRating: 8.7,
      predictedCriticAvg: 84,
      predictedCinema: pick.releaseChannel === 'cinema',
      predictedTags: ['EMOCIONANTE', 'FINAL ÉPICO'],
      predictedTrophiesCount: 19,
      predictedAlbumCount: 3,
      predictedTotalMilestones: 22,
      noteToFuture:
        mode === 'digital_arrival'
          ? '[LAB] Aviso simulado de saída do cinema para chegada no Streaming/Digital!'
          : '[LAB] Aviso de estreia simulado para testar o card e os botões de Soneca/Dispensar!',
      isLab: true,
    });
    const upd =
      mode === 'digital_arrival'
        ? await query(
            `
            UPDATE future_capsules
            SET sealed_at = $2::timestamptz,
                lab_simulated_digital_alert = TRUE,
                digital_alert_dismissed_at = NULL,
                digital_alert_snoozed_until = NULL
            WHERE id = $1
            RETURNING *
            `,
            [created.id, sealedPast]
          )
        : await query(
            `
            UPDATE future_capsules
            SET sealed_at = $2::timestamptz,
                lab_simulated_alert = TRUE,
                release_alert_dismissed_at = NULL,
                release_alert_snoozed_until = NULL
            WHERE id = $1
            RETURNING *
            `,
            [created.id, sealedPast]
          );
    targetRow = upd.rows[0];
  }

  const capsule = serializeCapsuleRow(targetRow);
  const dashboard = await getFutureCapsulesDashboard({ includeLab: true });
  return { capsule, dashboard };
}

export async function handleCapsuleReleaseAlertAction(
  capsuleId: number,
  action: 'dismiss' | 'snooze' | 'watch_digital' | 'reset',
  snoozeDays = 7,
  includeLab = true,
  alertKind: CapsuleAlertKind = 'premiere'
) {
  await ensureFutureCapsulesTable();
  const id = Number(capsuleId);
  if (!Number.isInteger(id) || id <= 0) throw new Error('ID de cápsula inválido.');

  const days = clamp(Math.round(Number(snoozeDays) || 7), 1, 90);
  if (action === 'watch_digital') {
    // Ativa monitoramento para avisar quando chegar em streaming/digital e dispensa o alerta de cinema atual
    await query(
      `
      UPDATE future_capsules
      SET notify_on_digital = TRUE,
          release_alert_dismissed_at = CURRENT_TIMESTAMP,
          release_alert_snoozed_until = NULL,
          lab_simulated_alert = FALSE,
          digital_alert_dismissed_at = NULL,
          digital_alert_snoozed_until = NULL,
          updated_at = CURRENT_TIMESTAMP
      WHERE id = $1
      `,
      [id]
    );
  } else if (alertKind === 'digital_arrival') {
    if (action === 'dismiss') {
      await query(
        `
        UPDATE future_capsules
        SET digital_alert_dismissed_at = CURRENT_TIMESTAMP,
            digital_alert_snoozed_until = NULL,
            lab_simulated_digital_alert = FALSE,
            updated_at = CURRENT_TIMESTAMP
        WHERE id = $1
        `,
        [id]
      );
    } else if (action === 'snooze') {
      const until = new Date(Date.now() + days * 86400000).toISOString();
      await query(
        `
        UPDATE future_capsules
        SET digital_alert_snoozed_until = $2::timestamptz,
            digital_alert_dismissed_at = NULL,
            updated_at = CURRENT_TIMESTAMP
        WHERE id = $1
        `,
        [id, until]
      );
    } else {
      await query(
        `
        UPDATE future_capsules
        SET lab_simulated_digital_alert = TRUE,
            digital_alert_dismissed_at = NULL,
            digital_alert_snoozed_until = NULL,
            updated_at = CURRENT_TIMESTAMP
        WHERE id = $1
        `,
        [id]
      );
    }
  } else if (action === 'dismiss') {
    await query(
      `
      UPDATE future_capsules
      SET release_alert_dismissed_at = CURRENT_TIMESTAMP,
          release_alert_snoozed_until = NULL,
          lab_simulated_alert = FALSE,
          updated_at = CURRENT_TIMESTAMP
      WHERE id = $1
      `,
      [id]
    );
  } else if (action === 'snooze') {
    const until = new Date(Date.now() + days * 86400000).toISOString();
    await query(
      `
      UPDATE future_capsules
      SET release_alert_snoozed_until = $2::timestamptz,
          release_alert_dismissed_at = NULL,
          updated_at = CURRENT_TIMESTAMP
      WHERE id = $1
      `,
      [id, until]
    );
  } else {
    await query(
      `
      UPDATE future_capsules
      SET lab_simulated_alert = TRUE,
          release_alert_dismissed_at = NULL,
          release_alert_snoozed_until = NULL,
          updated_at = CURRENT_TIMESTAMP
      WHERE id = $1
      `,
      [id]
    );
  }

  const dashboard = await getFutureCapsulesDashboard({ includeLab });
  return { dashboard };
}

export async function toggleCapsuleNotifyOnDigital(
  capsuleId: number,
  enabled: boolean,
  includeLab = false
) {
  await ensureFutureCapsulesTable();
  const id = Number(capsuleId);
  if (!Number.isInteger(id) || id <= 0) throw new Error('ID de cápsula inválido.');

  const upd = await query(
    `
    UPDATE future_capsules
    SET notify_on_digital = $2,
        digital_alert_dismissed_at = CASE WHEN $2 THEN NULL ELSE digital_alert_dismissed_at END,
        digital_alert_snoozed_until = CASE WHEN $2 THEN NULL ELSE digital_alert_snoozed_until END,
        lab_simulated_digital_alert = CASE WHEN $2 THEN lab_simulated_digital_alert ELSE FALSE END,
        updated_at = CURRENT_TIMESTAMP
    WHERE id = $1
    RETURNING *
    `,
    [id, Boolean(enabled)]
  );
  if (!upd.rows?.[0]) throw new Error('Cápsula não encontrada.');

  const capsule = serializeCapsuleRow(upd.rows[0]);
  const dashboard = await getFutureCapsulesDashboard({ includeLab });
  return { capsule, dashboard };
}

export async function labResetAllReleaseAlerts() {
  await ensureFutureCapsulesTable();
  await query(
    `
    UPDATE future_capsules
    SET lab_simulated_alert = CASE WHEN is_lab = TRUE OR release_alert_dismissed_at IS NOT NULL OR release_alert_snoozed_until IS NOT NULL THEN TRUE ELSE lab_simulated_alert END,
        release_alert_dismissed_at = NULL,
        release_alert_snoozed_until = NULL,
        lab_simulated_digital_alert = CASE WHEN digital_alert_dismissed_at IS NOT NULL OR digital_alert_snoozed_until IS NOT NULL THEN TRUE ELSE lab_simulated_digital_alert END,
        digital_alert_dismissed_at = NULL,
        digital_alert_snoozed_until = NULL,
        updated_at = CURRENT_TIMESTAMP
    WHERE status = 'sealed'
      AND (
        is_lab = TRUE
        OR release_alert_dismissed_at IS NOT NULL
        OR release_alert_snoozed_until IS NOT NULL
        OR digital_alert_dismissed_at IS NOT NULL
        OR digital_alert_snoozed_until IS NOT NULL
      )
    `
  );
  const dashboard = await getFutureCapsulesDashboard({ includeLab: true });
  return { dashboard };
}

export async function linkCapsuleToTmdb(
  capsuleId: number,
  input: {
    tmdbId: number;
    originalTitle?: string | null;
    releaseYear?: number | null;
    releaseDate?: string | null;
    posterUrl?: string | null;
  },
  options: { includeLab?: boolean } = {}
) {
  await ensureFutureCapsulesTable();
  const id = Number(capsuleId);
  const tmdbId = Number(input?.tmdbId);
  if (!Number.isInteger(id) || id <= 0) throw new Error('ID de cápsula inválido.');
  if (!Number.isInteger(tmdbId) || tmdbId <= 0) throw new Error('ID do TMDB inválido.');

  const curRes = await query(`SELECT * FROM future_capsules WHERE id = $1`, [id]);
  const row = curRes.rows?.[0];
  if (!row) throw new Error('Cápsula não encontrada.');

  let nextRelDate = cleanYmdStr(input.releaseDate);
  let nextRelYear = input.releaseYear != null ? Number(input.releaseYear) : null;
  let nextPoster = input.posterUrl ? String(input.posterUrl).trim() : null;
  let nextOriginalTitle = input.originalTitle ? String(input.originalTitle).trim() : null;
  let nextChannel: CapsuleReleaseChannel | null = null;
  let nextProvider: string | null = null;
  let nextDigitalDate: string | null = null;
  let nextWatchProviders: string[] = [];

  try {
    const avail = await fetchTmdbAvailabilityAntiSpoiler(tmdbId);
    nextRelDate = avail.releaseDate ?? nextRelDate;
    nextRelYear = avail.primaryYear ?? avail.releaseYear ?? nextRelYear;
    nextChannel = avail.releaseChannel;
    nextProvider = avail.releaseProvider;
    nextDigitalDate = avail.digitalReleaseDate;
    nextWatchProviders = avail.watchProvidersBr;
    if (avail.details?.poster_path) {
      nextPoster = `https://image.tmdb.org/t/p/w500${avail.details.poster_path}`;
    }
    if (avail.details?.original_title) {
      nextOriginalTitle = String(avail.details.original_title).trim();
    }
  } catch {
    // Fallback para os dados enviados pela seleção anti-spoiler
  }

  const todayYmd = getLocalTodayYmd(new Date());
  const movedToFuture = Boolean(nextRelDate && nextRelDate > todayYmd);

  const upd = await query(
    `
    UPDATE future_capsules
    SET tmdb_id = $2,
        original_title = COALESCE(NULLIF($3, ''), original_title),
        release_date = COALESCE($4, release_date),
        release_year = COALESCE($5, release_year),
        poster_url = COALESCE(NULLIF($6, ''), poster_url),
        release_channel = $8,
        release_provider = $9,
        digital_release_date = $10,
        watch_providers_br = $11::jsonb,
        release_alert_dismissed_at = CASE WHEN $7 THEN NULL ELSE release_alert_dismissed_at END,
        release_alert_snoozed_until = CASE WHEN $7 THEN NULL ELSE release_alert_snoozed_until END,
        updated_at = CURRENT_TIMESTAMP
    WHERE id = $1
    RETURNING *
    `,
    [
      id,
      tmdbId,
      nextOriginalTitle || '',
      nextRelDate,
      nextRelYear,
      nextPoster || '',
      movedToFuture,
      nextChannel,
      nextProvider,
      nextDigitalDate,
      JSON.stringify(nextWatchProviders),
    ]
  );

  const capsule = serializeCapsuleRow(upd.rows[0]);
  const dashboard = await getFutureCapsulesDashboard({ includeLab: options.includeLab === true });
  return { capsule, dashboard };
}
