import { query } from '@/lib/db';
import { FIRST_IMAGE_JOIN, FIRST_IMAGE_COLUMNS, withProductImage } from '@/lib/product-image';
import FeaturedVitrinesManager from '../../../components/FeaturedVitrinesManager';

export const dynamic = 'force-dynamic';

export default async function FeaturedCollectionsPage() {
  // Sincroniza somente a tabela de vitrines com as categorias já cadastradas,
  // numa query só (antes era um upsert por categoria a cada abertura).
  // Nenhum dado da tabela categories é criado, alterado ou removido aqui.
  await query(
    `INSERT INTO featured_collections (title, position, active, category_id)
     SELECT name, position, false, id FROM categories
     ON CONFLICT (category_id) WHERE category_id IS NOT NULL
     DO UPDATE SET title = EXCLUDED.title, position = EXCLUDED.position`
  );

  const [collections, productRows, assignments] = await Promise.all([
    query(
      `SELECT fc.id, c.name AS title, fc.active, fc.position
         FROM featured_collections fc
         JOIN categories c ON c.id = fc.category_id
        ORDER BY c.position, c.name, c.id`
    ),
    // Sem data URL: antes todas as fotos iam embutidas para o navegador.
    query(
      `SELECT p.id, p.name, p.sku, ${FIRST_IMAGE_COLUMNS}
         FROM products p
         ${FIRST_IMAGE_JOIN}
        WHERE p.active = true
        ORDER BY p.name`
    ),
    query(
      `SELECT fcp.collection_id, fcp.product_id
         FROM featured_collection_products fcp
         JOIN featured_collections fc ON fc.id = fcp.collection_id
        WHERE fc.category_id IS NOT NULL`
    ),
  ]);
  const products = productRows.map(withProductImage);

  return (
    <>
      <h1>Vitrines por linha</h1>
      <p className="muted">As vitrines usam as categorias já cadastradas. Escolha quais aparecem na loja e quais produtos ficam em cada uma.</p>
      <FeaturedVitrinesManager collections={collections} products={products} assignments={assignments} />
    </>
  );
}
