import pool from '../config/database';
import { seedTrophies, evaluateTrophies } from '../services/trophyService';
import { fetchMovieDetailsByTitle } from '../services/movieIntegration';

interface RenameRule {
  oldNames: string[];
  newName: string;
  newSlug: string;
}

const RENAME_RULES: RenameRule[] = [
  { oldNames: ['"invocaversus"', 'invocaversus'], newName: 'Invocaverso', newSlug: 'invocaverso' },
  { oldNames: ['Colegio/Escola'], newName: 'Colégio/Escola', newSlug: 'colegioescola' },
  { oldNames: ['Final Epico'], newName: 'Final Épico', newSlug: 'final-epico' },
  { oldNames: ['Animais antropomorficos'], newName: 'Animais Antropomórficos', newSlug: 'animais-antropomorficos' },
  { oldNames: ['Dystopia'], newName: 'Dystopia/Apocalipse', newSlug: 'dystopiaapocalipse' },
  { oldNames: ['SK'], newName: 'Stephen King', newSlug: 'stephen-king' },
  { oldNames: ['Crime real'], newName: 'Crime Real', newSlug: 'crime-real' },
  { oldNames: ['Baseado em jogo'], newName: 'Baseado em Jogo', newSlug: 'baseado-em-jogo' },
  { oldNames: ['Preto e branco'], newName: 'Preto e Branco', newSlug: 'preto-e-branco' },
];

async function main() {
  const client = await pool.connect();
  try {
    console.log('=== PADRONIZAÇÃO DE TAGS NO BANCO ===');
    await client.query('BEGIN');

    for (const rule of RENAME_RULES) {
      const existingRes = await client.query(
        `SELECT id, name, slug FROM user_tags WHERE name = ANY($1) OR slug = $2`,
        [rule.oldNames, rule.newSlug]
      );

      if (existingRes.rows.length === 0) {
        console.log(`- Ignorada (não encontrada no banco): ${rule.oldNames.join(', ')} -> ${rule.newName}`);
        continue;
      }

      // Se já houver exatamente 1 registro correspondente, apenas atualiza name e slug
      if (existingRes.rows.length === 1) {
        const row = existingRes.rows[0];
        await client.query(
          `UPDATE user_tags SET name = $1, slug = $2 WHERE id = $3`,
          [rule.newName, rule.newSlug, row.id]
        );
        console.log(`✅ Atualizada [ID ${row.id}]: "${row.name}" -> "${rule.newName}" (slug: ${rule.newSlug})`);
      } else {
        // Caso exista mais de uma linha (ex: legado), mescla movie_tags para a primeira e remove as extras
        const primary = existingRes.rows.find((r: any) => r.name === rule.newName) || existingRes.rows[0];
        const duplicateIds = existingRes.rows.filter((r: any) => r.id !== primary.id).map((r: any) => r.id);

        for (const dupId of duplicateIds) {
          await client.query(
            `INSERT INTO movie_tags (movie_id, tag_id)
             SELECT movie_id, $1 FROM movie_tags WHERE tag_id = $2
             ON CONFLICT DO NOTHING`,
            [primary.id, dupId]
          );
          await client.query(`DELETE FROM movie_tags WHERE tag_id = $1`, [dupId]);
          await client.query(`DELETE FROM user_tags WHERE id = $1`, [dupId]);
        }

        await client.query(
          `UPDATE user_tags SET name = $1, slug = $2 WHERE id = $3`,
          [rule.newName, rule.newSlug, primary.id]
        );
        console.log(`✅ Mesclada e atualizada [ID ${primary.id}]: -> "${rule.newName}" (${duplicateIds.length} duplicadas unificadas)`);
      }
    }

    await client.query('COMMIT');
    console.log('\n[DB] COMMIT concluído.');
  } catch (err) {
    await client.query('ROLLBACK');
    throw err;
  } finally {
    client.release();
  }

  console.log('\n[Trophies] Sincronizando definições e reavaliando troféus...');
  await seedTrophies(true);
  const evalSummary = await evaluateTrophies();
  console.log(`[Trophies] Concluído! Troféus desbloqueados: ${evalSummary.unlockedCount}/${evalSummary.totalTrophies}`);

  console.log('\n[Test Integration] Testando fetchMovieDetailsByTitle com suggested_tags...');
  const sample1 = await fetchMovieDetailsByTitle('', undefined, 694); // O Iluminado
  const sample2 = await fetchMovieDetailsByTitle('', undefined, 84892); // As Vantagens de Ser Invisível
  console.log(`- "${sample1.title}" => suggested_tags:`, sample1.suggested_tags);
  console.log(`- "${sample2.title}" => suggested_tags:`, sample2.suggested_tags);

  const finalTags = await pool.query(
    `SELECT ut.id, ut.name, ut.slug, COUNT(DISTINCT mt.movie_id)::int AS movie_count
     FROM user_tags ut
     LEFT JOIN movie_tags mt ON mt.tag_id = ut.id
     GROUP BY ut.id
     ORDER BY movie_count DESC, ut.name ASC`
  );
  console.log('\n=== TAGS FINAIS NO BANCO ===');
  console.log(JSON.stringify(finalTags.rows));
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
