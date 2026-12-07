import { query } from '../config/database';

let retroTablesEnsured = false;

export function getSaoPauloYear(dateInput: Date | string | number = new Date()): number {
  const d = dateInput instanceof Date ? dateInput : new Date(dateInput);
  if (Number.isNaN(d.getTime())) {
    const nowStr = new Intl.DateTimeFormat('en-CA', {
      timeZone: 'America/Sao_Paulo',
    }).format(new Date());
    return Number(nowStr.slice(0, 4)) || new Date().getFullYear();
  }
  const formatted = new Intl.DateTimeFormat('en-CA', {
    timeZone: 'America/Sao_Paulo',
  }).format(d);
  return Number(formatted.slice(0, 4)) || d.getFullYear();
}

export async function ensureRetrospectiveTables(): Promise<void> {
  if (retroTablesEnsured) return;
  await query(`
    CREATE TABLE IF NOT EXISTS retrospective_gold_ledger (
      id SERIAL PRIMARY KEY,
      year INTEGER NOT NULL,
      source VARCHAR(48) NOT NULL,
      kind VARCHAR(24) NOT NULL DEFAULT 'gold_earn',
      amount INTEGER NOT NULL DEFAULT 0,
      label TEXT NULL,
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
    );

    CREATE INDEX IF NOT EXISTS idx_retro_gold_ledger_year
      ON retrospective_gold_ledger (year);

    CREATE TABLE IF NOT EXISTS retrospective_year_snapshots (
      year INTEGER PRIMARY KEY,
      level INTEGER NOT NULL DEFAULT 1,
      level_title VARCHAR(120) NOT NULL DEFAULT '',
      total_xp INTEGER NOT NULL DEFAULT 0,
      coins_balance INTEGER NOT NULL DEFAULT 0,
      total_gold_earned INTEGER NOT NULL DEFAULT 0,
      payload_json JSONB NOT NULL DEFAULT '{}'::jsonb,
      updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
    );
  `);
  retroTablesEnsured = true;
}

export async function recordRetrospectiveGoldEvent(params: {
  source: string;
  kind: 'gold_earn' | 'gold_spend';
  amount: number;
  label?: string | null;
  year?: number;
}): Promise<void> {
  const safeAmount = Math.max(0, Math.floor(Number(params.amount) || 0));
  if (safeAmount <= 0) return;

  try {
    await ensureRetrospectiveTables();
    const eventYear = Number(params.year) || getSaoPauloYear(new Date());
    await query(
      `INSERT INTO retrospective_gold_ledger (year, source, kind, amount, label)
       VALUES ($1, $2, $3, $4, $5)`,
      [eventYear, String(params.source || 'bonus'), params.kind, safeAmount, params.label || null]
    );
  } catch (err: any) {
    console.warn('[RetrospectiveLedger] Falha não bloqueante ao gravar evento:', err?.message);
  }
}

export async function upsertRetrospectiveSnapshot(params: {
  year: number;
  level: number;
  levelTitle: string;
  totalXp: number;
  coinsBalance: number;
  totalGoldEarned: number;
  payload: Record<string, any>;
}): Promise<void> {
  await ensureRetrospectiveTables();
  await query(
    `INSERT INTO retrospective_year_snapshots (
       year, level, level_title, total_xp, coins_balance, total_gold_earned, payload_json, updated_at
     )
     VALUES ($1, $2, $3, $4, $5, $6, $7::jsonb, CURRENT_TIMESTAMP)
     ON CONFLICT (year) DO UPDATE SET
       level = EXCLUDED.level,
       level_title = EXCLUDED.level_title,
       total_xp = EXCLUDED.total_xp,
       coins_balance = EXCLUDED.coins_balance,
       total_gold_earned = EXCLUDED.total_gold_earned,
       payload_json = EXCLUDED.payload_json,
       updated_at = CURRENT_TIMESTAMP`,
    [
      Number(params.year),
      Math.max(1, Math.floor(Number(params.level) || 1)),
      String(params.levelTitle || ''),
      Math.max(0, Math.floor(Number(params.totalXp) || 0)),
      Math.max(0, Math.floor(Number(params.coinsBalance) || 0)),
      Math.max(0, Math.floor(Number(params.totalGoldEarned) || 0)),
      JSON.stringify(params.payload || {}),
    ]
  );
}

export async function readRetrospectiveSnapshot(year: number): Promise<any | null> {
  await ensureRetrospectiveTables();
  const res = await query(
    `SELECT year, level, level_title, total_xp, coins_balance, total_gold_earned, payload_json, updated_at
     FROM retrospective_year_snapshots
     WHERE year = $1`,
    [Number(year)]
  );
  const row = res.rows?.[0];
  if (!row) return null;
  return {
    year: Number(row.year),
    level: Number(row.level || 1),
    levelTitle: String(row.level_title || ''),
    totalXp: Number(row.total_xp || 0),
    coinsBalance: Number(row.coins_balance || 0),
    totalGoldEarned: Number(row.total_gold_earned || 0),
    payload: row.payload_json || {},
    updatedAt: row.updated_at ? new Date(row.updated_at).toISOString() : null,
  };
}
