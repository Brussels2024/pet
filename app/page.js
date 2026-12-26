import Link from 'next/link';
import { query } from '@/lib/db';
import { getUser, canSeePrices } from '@/lib/auth';
import { getActiveCategories, categoryTree, getHomeBanners } from '@/lib/storefront-cache';
import {
  FIRST_IMAGE_JOIN,
  FIRST_IMAGE_COLUMNS,
  withProductImage,
  bannerImageSrc,
} from '@/lib/product-image';
import CategoryMenu from '@/components/CategoryMenu';
import BannerCarousel from '@/components/BannerCarousel';
import { ProductRail, ProductGrid, StorePagination } from '@/components/ProductCarousel';

export const dynamic = 'force-dynamic';

const PAGE_SIZE = 24;
const RAIL_SIZE = 8;

// Colunas leves da listagem: sem description e sem a data URL da foto
// (só o endereço externo ou o hash; os bytes vão pela rota de imagem).
const LIST_COLUMNS = `p.id, p.name, p.sku, p.price, p.stock, p.min_quantity, ${FIRST_IMAGE_COLUMNS}`;

function storefront(rows, showPrice) {
  return rows.map((row) => {
    const product = withProductImage(row);
    if (!showPrice) {
      delete product.price;
      delete product.stock;
      delete product.min_quantity;
    }
    return product;
  });
}

export default async function Home({ searchParams }) {
  const sp = await searchParams;
  const q = String(sp?.q || '').trim().slice(0, 80);
  const catId = Number(sp?.cat) || null;
  const page = Math.max(1, Math.floor(Number(sp?.page) || 1));
  const isHomeFront = !q && !catId && page === 1;

  const [user, cats, bannerRows] = await Promise.all([
    getUser(),
    getActiveCategories(),
    isHomeFront ? getHomeBanners() : Promise.resolve([]),
  ]);
  const showPrice = canSeePrices(user);
  const tree = categoryTree(cats);
  const banners = bannerRows
    .map((banner) => ({ ...banner, image_url: bannerImageSrc(banner) }))
    .filter((banner) => banner.image_url);

  const where = ['p.active = true'];
  const params = [];
  if (catId) {
    params.push(catId);
    const n = params.length;
    // Usa o vínculo atual de múltiplas categorias e mantém compatibilidade
    // com produtos antigos que ainda possuem apenas products.category_id.
    where.push(
      `(EXISTS (
        SELECT 1
          FROM product_categories pc
          JOIN categories linked_category ON linked_category.id = pc.category_id
         WHERE pc.product_id = p.id
           AND (pc.category_id = $${n} OR linked_category.parent_id = $${n})
      ) OR p.category_id = $${n} OR p.category_id IN (SELECT id FROM categories WHERE parent_id = $${n}))`
    );
  }
  if (q) {
    params.push(`%${q}%`);
    const n = params.length;
    where.push(`(p.name ILIKE $${n} OR p.sku ILIKE $${n} OR p.description ILIKE $${n})`);
  }
  const whereSql = where.join(' AND ');

  const [countRows, gridRows, featuredRows, collections] = await Promise.all([
    query(`SELECT COUNT(*)::int AS total FROM products p WHERE ${whereSql}`, params),
    query(
      `SELECT ${LIST_COLUMNS}
         FROM products p
         ${FIRST_IMAGE_JOIN}
        WHERE ${whereSql}
        ORDER BY p.priority DESC, p.name, p.id
        LIMIT ${PAGE_SIZE} OFFSET ${(page - 1) * PAGE_SIZE}`,
      params
    ),
    isHomeFront
      ? query(
          `SELECT ${LIST_COLUMNS}
             FROM products p
             ${FIRST_IMAGE_JOIN}
            WHERE p.active = true AND p.priority = true
            ORDER BY p.name, p.id
            LIMIT ${RAIL_SIZE}`
        )
      : Promise.resolve([]),
    isHomeFront
      ? query(
          `SELECT fc.id, c.name AS title
             FROM featured_collections fc
             JOIN categories c ON c.id = fc.category_id AND c.active = true
            WHERE fc.active = true AND fc.category_id IS NOT NULL
            ORDER BY c.position, c.name, c.id`
        )
      : Promise.resolve([]),
  ]);

  const total = countRows[0]?.total || 0;
  const pageCount = Math.max(1, Math.ceil(total / PAGE_SIZE));
  const products = storefront(gridRows, showPrice);
  const featured = storefront(featuredRows, showPrice);

  // Vitrines: no máximo 8 produtos por coleção, numa query só.
  const collectionProductsById = new Map();
  if (collections.length) {
    const rows = await query(
      `SELECT collection_id, id, name, sku, price, stock, min_quantity,
              image_url, image_hash, image_position
         FROM (
           SELECT fcp.collection_id, ${LIST_COLUMNS},
                  ROW_NUMBER() OVER (
                    PARTITION BY fcp.collection_id
                    ORDER BY fcp.position, p.name, p.id
                  ) AS rn
             FROM featured_collection_products fcp
             JOIN products p ON p.id = fcp.product_id AND p.active = true
             ${FIRST_IMAGE_JOIN}
            WHERE fcp.collection_id = ANY($1::int[])
         ) ranked
        WHERE rn <= ${RAIL_SIZE}
        ORDER BY collection_id, rn`,
      [collections.map((item) => item.id)]
    );
    for (const product of storefront(rows, showPrice)) {
      if (!collectionProductsById.has(product.collection_id)) {
        collectionProductsById.set(product.collection_id, []);
      }
      collectionProductsById.get(product.collection_id).push(product);
    }
  }

  const activeName = catId ? cats.find((c) => c.id === catId)?.name : null;
  const heroImage = featured.find((p) => p.image_url)?.image_url
    || products.find((p) => p.image_url)?.image_url
    || '';

  return (
    <>
      {isHomeFront && (
        <div className="wrap">
          <section className="b2b-hero">
            <div className="b2b-hero-text">
              <span className="b2b-eyebrow">Distribuidora pet · B2B</span>
              <h1>Produtos pet para a sua empresa</h1>
              <p>Preços exclusivos para CNPJ.</p>
              <div className="b2b-hero-actions">
                <Link className="btn" href="/cadastro">Cadastrar empresa</Link>
                <a className="btn hero-outline" href="#catalogo">Ver produtos</a>
              </div>
            </div>
            <div className="b2b-hero-visual" aria-hidden="true">
              {heroImage
                ? <img src={heroImage} alt="" decoding="async" />
                : <img className="b2b-hero-logo" src="/logo.jpg" alt="" decoding="async" />}
            </div>
          </section>

          <ul className="b2b-seals" aria-label="Como funciona">
            <li><span aria-hidden="true">🏢</span> Só para CNPJ</li>
            <li><span aria-hidden="true">🗂️</span> Catálogo para empresas</li>
            <li><span aria-hidden="true">🛒</span> Pedido online</li>
          </ul>

          {banners.length > 0 && (
            <div className="home-banner-wrap">
              <BannerCarousel banners={banners} />
            </div>
          )}
        </div>
      )}

      <div className="wrap shop" id="catalogo">
        <CategoryMenu tree={tree} activeId={catId} />

        <section className="shop-main">
          <h2 className="shop-title">
            {q ? `Resultados para “${q}”` : activeName || 'Todos os produtos'}
          </h2>

          {!showPrice && (
            <div className="msg warn price-banner">
              Preços exclusivos para empresas.{' '}
              <Link href="/cadastro"><b>Cadastre seu CNPJ</b></Link> ou{' '}
              <Link href="/entrar"><b>entre</b></Link> para ver e comprar.
            </div>
          )}

          {isHomeFront && collections.map((collection) => (
            <ProductRail
              key={collection.id}
              title={collection.title}
              products={collectionProductsById.get(collection.id) || []}
              showPrice={showPrice}
            />
          ))}

          {isHomeFront && (
            <ProductRail title="Produtos em destaque" products={featured} showPrice={showPrice} />
          )}

          {isHomeFront && (collections.length > 0 || featured.length > 0) && (
            <div className="showcase-heading catalog-heading">
              <h2>Catálogo completo</h2>
            </div>
          )}

          <ProductGrid products={products} showPrice={showPrice} />
          <StorePagination page={page} pageCount={pageCount} q={q} catId={catId} />
        </section>
      </div>
    </>
  );
}
