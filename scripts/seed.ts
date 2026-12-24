/** Loads the ingredient knowledge base and starter catalog. Safe to run again: it updates in place. */
import { sql } from 'drizzle-orm';

try {
  process.loadEnvFile('.env');
} catch {
  // Fine when the variables are already in the environment.
}

async function main() {
  const { getDb, ingredients } = await import('../src/server/db');
  const { INGREDIENTS } = await import('../src/server/data/ingredients');
  const { importProducts } = await import('../src/server/products');
  const { default: catalog } = await import('../src/server/data/products.json');

  await getDb()
    .insert(ingredients)
    .values(INGREDIENTS)
    .onConflictDoUpdate({
      target: ingredients.slug,
      set: {
        name: sql`excluded.name`, aliases: sql`excluded.aliases`, role: sql`excluded.role`, description: sql`excluded.description`,
        groups: sql`excluded.groups`, irritancy: sql`excluded.irritancy`, mayClog: sql`excluded.may_clog`,
        cautionFor: sql`excluded.caution_for`, helps: sql`excluded.helps`,
      },
    });
  const imported = await importProducts(catalog as Parameters<typeof importProducts>[0]);
  console.log(`Seeded ${INGREDIENTS.length} ingredients and ${imported.length} products.`);
}

main().then(() => process.exit(0), (error) => {
  console.error(error);
  process.exit(1);
});
