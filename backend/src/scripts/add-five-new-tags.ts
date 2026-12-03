import pool from '../config/database';
import { evaluateTrophies } from '../services/trophyService';

interface TagAssignmentBatch {
  tagName: string;
  tagSlug: string;
  movieIds: number[];
}

const FIVE_TAG_BATCHES: TagAssignmentBatch[] = [
  {
    tagName: 'Baseado em Livro',
    tagSlug: 'baseado-em-livro',
    movieIds: [
      706, 1294, 1304, 1311, 1314, 1315, 1321, 1329, 1333, 1339, 1347, 1363,
      1374, 1375, 2434, 2436, 2446, 2451, 2458, 2461, 2466, 2467, 2471, 2478,
      2480, 2482, 2489, 2490, 2491, 2494, 2495, 2501, 2502, 2507, 2508, 2509,
      2516, 2517, 2520, 2522, 2525, 2527, 2538, 2553, 2580, 2593, 2599, 2606,
      2609, 2612, 2613, 2646, 2656, 2668, 2672, 2684, 2686, 2689, 2704,
    ],
  },
  {
    tagName: 'Espaço',
    tagSlug: 'espaco',
    movieIds: [
      2214, 2459, 2479, 2544, 2545, 2546, 2550, 2551, 2557, 2558, 2579, 2589,
      2613, 2660, 2674,
    ],
  },
  {
    tagName: 'Serial Killer',
    tagSlug: 'serial-killer',
    movieIds: [
      1306, 1323, 1349, 1357, 1381, 1569, 2465, 2492, 2493, 2500, 2538, 2542,
      2588, 2608, 2646, 2677, 2680, 2694,
    ],
  },
  {
    tagName: 'Vírus / Epidemia',
    tagSlug: 'virus-epidemia',
    movieIds: [1340, 1360, 1387, 2480, 2489, 2502, 2536, 2537, 2598],
  },
  {
    tagName: 'Remake',
    tagSlug: 'remake',
    movieIds: [
      1294, 1320, 2436, 2442, 2467, 2491, 2499, 2508, 2511, 2516, 2613, 2629,
      2653,
    ],
  },
];

async function main() {
  const allTargetIds = Array.from(
    new Set(FIVE_TAG_BATCHES.flatMap((b) => b.movieIds))
  ).sort((a, b) => a - b);

  const client = await pool.connect();
  try {
    console.log('=== APLICANDO 5 NOVAS TAGS VALIDADAS NO BANCO ===');
    await client.query('BEGIN');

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

    for (const batch of FIVE_TAG_BATCHES) {
      let tagRes = await client.query(
        `SELECT id, name, slug FROM user_tags WHERE name = $1 OR slug = $2`,
        [batch.tagName, batch.tagSlug]
      );

      if (tagRes.rows.length === 0) {
        tagRes = await client.query(
          `INSERT INTO user_tags (name, slug) VALUES ($1, $2) RETURNING id, name, slug`,
          [batch.tagName, batch.tagSlug]
        );
        console.log(`\n✨ Tag criada: "${batch.tagName}" [ID ${tagRes.rows[0].id}, slug: ${batch.tagSlug}]`);
      } else {
        console.log(`\n🏷️ Tag existente: "${tagRes.rows[0].name}" [ID ${tagRes.rows[0].id}, slug: ${tagRes.rows[0].slug}]`);
      }

      const tagId = tagRes.rows[0].id;
      let inserted = 0;

      for (const movieId of batch.movieIds) {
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

      console.log(`  Total inserido em "${batch.tagName}": ${inserted}/${batch.movieIds.length}`);
    }

    await client.query('COMMIT');
    console.log('\n[DB] COMMIT concluído com sucesso.');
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

  const summaryRes = await pool.query(
    `SELECT ut.id, ut.name, ut.slug, COUNT(DISTINCT mt.movie_id)::int AS movie_count
     FROM user_tags ut
     LEFT JOIN movie_tags mt ON mt.tag_id = ut.id
     WHERE ut.name IN ('Baseado em Livro', 'Espaço', 'Serial Killer', 'Vírus / Epidemia', 'Remake')
     GROUP BY ut.id
     ORDER BY movie_count DESC, ut.name ASC`
  );
  console.log('\n=== RESUMO DAS 5 NOVAS TAGS NO BANCO ===');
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
