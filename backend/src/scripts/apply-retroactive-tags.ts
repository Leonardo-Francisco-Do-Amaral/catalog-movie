import pool from '../config/database';
import { evaluateTrophies } from '../services/trophyService';

interface TagAssignmentBatch {
  tagName: string;
  tagSlug: string;
  createIfMissing: boolean;
  movieIds: number[];
}

const RETROACTIVE_BATCHES: TagAssignmentBatch[] = [
  {
    tagName: 'Halloween',
    tagSlug: 'halloween',
    createIfMissing: true,
    movieIds: [2446, 2461, 2482, 2500, 2507, 2612, 2633],
  },
  {
    tagName: 'Robô',
    tagSlug: 'robo',
    createIfMissing: true,
    movieIds: [
      1302, 1351, 2440, 2479, 2485, 2486, 2498, 2530, 2543, 2544, 2545, 2546,
      2556, 2557, 2558, 2586, 2614, 2674, 2704,
    ],
  },
  {
    tagName: 'Dystopia/Apocalipse',
    tagSlug: 'dystopiaapocalipse',
    createIfMissing: false,
    movieIds: [1305, 1340, 1387, 2434, 2448, 2457, 2498, 2502, 2527, 2542, 2552, 2579, 2599],
  },
];

async function main() {
  const allTargetIds = Array.from(
    new Set(RETROACTIVE_BATCHES.flatMap((b) => b.movieIds))
  ).sort((a, b) => a - b);

  const client = await pool.connect();
  try {
    console.log('=== APLICACAO RETROATIVA DE TAGS VALIDADAS ===');
    await client.query('BEGIN');

    // Garante que todos os movie_ids informados existem no banco
    const moviesRes = await client.query(
      `SELECT id, title, release_year FROM movies WHERE id = ANY($1) ORDER BY id`,
      [allTargetIds]
    );
    const movieMap = new Map<number, { id: number; title: string; release_year: number }>();
    for (const row of moviesRes.rows) {
      movieMap.set(row.id, row);
    }

    const missingIds = allTargetIds.filter((id) => !movieMap.has(id));
    if (missingIds.length > 0) {
      throw new Error(`Filmes não encontrados no banco: ${missingIds.join(', ')}`);
    }

    for (const batch of RETROACTIVE_BATCHES) {
      let tagRes = await client.query(
        `SELECT id, name, slug FROM user_tags WHERE name = $1 OR slug = $2`,
        [batch.tagName, batch.tagSlug]
      );

      if (tagRes.rows.length === 0) {
        if (!batch.createIfMissing) {
          throw new Error(`Tag obrigatória não encontrada no banco: ${batch.tagName}`);
        }
        tagRes = await client.query(
          `INSERT INTO user_tags (name, slug) VALUES ($1, $2) RETURNING id, name, slug`,
          [batch.tagName, batch.tagSlug]
        );
        console.log(`\n✨ Tag criada: "${batch.tagName}" [ID ${tagRes.rows[0].id}, slug: ${batch.tagSlug}]`);
      } else {
        console.log(`\n🏷️ Tag existente: "${tagRes.rows[0].name}" [ID ${tagRes.rows[0].id}, slug: ${tagRes.rows[0].slug}]`);
      }

      const tagId = tagRes.rows[0].id;
      let insertedCount = 0;

      for (const movieId of batch.movieIds) {
        const ins = await client.query(
          `INSERT INTO movie_tags (movie_id, tag_id)
           VALUES ($1, $2)
           ON CONFLICT DO NOTHING
           RETURNING movie_id`,
          [movieId, tagId]
        );
        const m = movieMap.get(movieId)!;
        if (ins.rows.length > 0) {
          insertedCount++;
          console.log(`  + [${m.id}] ${m.title} (${m.release_year})`);
        } else {
          console.log(`  = [${m.id}] ${m.title} (${m.release_year}) (já possuía)`);
        }
      }

      console.log(`  Total inserido em "${batch.tagName}": ${insertedCount}/${batch.movieIds.length}`);
    }

    await client.query('COMMIT');
    console.log('\n[DB] COMMIT concluído com sucesso.');
  } catch (err) {
    await client.query('ROLLBACK');
    throw err;
  } finally {
    client.release();
  }

  console.log('\n[Trophies] Reavaliando troféus após tags retroativas...');
  const evalSummary = await evaluateTrophies();
  console.log(
    `[Trophies] Concluído! Troféus desbloqueados: ${evalSummary.unlockedCount}/${evalSummary.totalTrophies}`
  );

  const summaryRes = await pool.query(
    `SELECT ut.id, ut.name, ut.slug, COUNT(DISTINCT mt.movie_id)::int AS movie_count
     FROM user_tags ut
     LEFT JOIN movie_tags mt ON mt.tag_id = ut.id
     WHERE ut.name IN ('Halloween', 'Robô', 'Dystopia/Apocalipse')
     GROUP BY ut.id
     ORDER BY ut.name ASC`
  );
  console.log('\n=== RESUMO DAS 3 TAGS NO BANCO ===');
  for (const row of summaryRes.rows) {
    console.log(`- ${row.name} (id=${row.id}, slug=${row.slug}): ${row.movie_count} filmes`);
  }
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
