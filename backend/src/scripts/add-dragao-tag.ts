import pool from '../config/database';
import { evaluateTrophies } from '../services/trophyService';

const DRAGAO_MOVIE_IDS = [1301, 1322, 2444, 2445, 2499, 2551];
const TAG_NAME = 'Dragão';
const TAG_SLUG = 'dragao';

async function main() {
  const client = await pool.connect();
  try {
    console.log('=== APLICANDO TAG "DRAGÃO" NO BANCO ===');
    await client.query('BEGIN');

    const moviesRes = await client.query(
      `SELECT id, title, release_year FROM movies WHERE id = ANY($1) ORDER BY id`,
      [DRAGAO_MOVIE_IDS]
    );
    const movieMap = new Map<number, { id: number; title: string; release_year: number }>();
    for (const row of moviesRes.rows) {
      movieMap.set(row.id, row);
    }

    const missing = DRAGAO_MOVIE_IDS.filter((id) => !movieMap.has(id));
    if (missing.length > 0) {
      throw new Error(`Filmes não encontrados no banco: ${missing.join(', ')}`);
    }

    let tagRes = await client.query(
      `SELECT id, name, slug FROM user_tags WHERE name = $1 OR slug = $2`,
      [TAG_NAME, TAG_SLUG]
    );

    if (tagRes.rows.length === 0) {
      tagRes = await client.query(
        `INSERT INTO user_tags (name, slug) VALUES ($1, $2) RETURNING id, name, slug`,
        [TAG_NAME, TAG_SLUG]
      );
      console.log(`✨ Tag criada: "${TAG_NAME}" [ID ${tagRes.rows[0].id}, slug: ${TAG_SLUG}]`);
    } else {
      console.log(`🏷️ Tag existente: "${tagRes.rows[0].name}" [ID ${tagRes.rows[0].id}, slug: ${tagRes.rows[0].slug}]`);
    }

    const tagId = tagRes.rows[0].id;
    let inserted = 0;

    for (const movieId of DRAGAO_MOVIE_IDS) {
      const ins = await client.query(
        `INSERT INTO movie_tags (movie_id, tag_id) VALUES ($1, $2) ON CONFLICT DO NOTHING RETURNING movie_id`,
        [movieId, tagId]
      );
      const m = movieMap.get(movieId)!;
      if (ins.rows.length > 0) {
        inserted++;
        console.log(`  + [${m.id}] ${m.title} (${m.release_year})`);
      } else {
        console.log(`  = [${m.id}] ${m.title} (${m.release_year}) (já possuía)`);
      }
    }

    await client.query('COMMIT');
    console.log(`\n[DB] COMMIT concluído. Inseridos em "${TAG_NAME}": ${inserted}/${DRAGAO_MOVIE_IDS.length}`);
  } catch (err) {
    await client.query('ROLLBACK');
    throw err;
  } finally {
    client.release();
  }

  console.log('\n[Trophies] Reavaliando troféus...');
  const evalSummary = await evaluateTrophies();
  console.log(
    `[Trophies] Concluído! Troféus desbloqueados: ${evalSummary.unlockedCount}/${evalSummary.totalTrophies}`
  );
}

main()
  .then(async () => {
    await pool.end();
    process.exit(0);
  })
  .catch(async (err) => {
    console.error('ERRO:', err);
    await pool.end().catch(() => {});
    process.exit(1);
  });
