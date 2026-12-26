import Link from 'next/link';
import { notFound } from 'next/navigation';
import { query } from '@/lib/db';
import { getUser, canSeePrices } from '@/lib/auth';
import { brl } from '@/lib/format';
import AddToCart from '@/components/AddToCart';
import ProductGallery from '@/components/ProductGallery';
import { galleryImageSrc, productImageSrc } from '@/lib/product-image';

export const dynamic = 'force-dynamic';

// Nomes das cores para todo visitante ver (sem preço e sem comprar).
// Mesmo formato aceito no AddToCart: texto ou objeto {name/color/cor}.
function colorNames(raw) {
  let list = raw;
  if (typeof list === 'string') {
    try { list = JSON.parse(list); } catch { list = []; }
  }
  if (!Array.isArray(list)) return [];
  const names = list
    .map((item) => (typeof item === 'string'
      ? item.trim()
      : String(item?.name || item?.color || item?.cor || '').trim()))
    .filter(Boolean);
  return [...new Set(names)];
}

export default async function ProductDetailPage({ params }) {
  const { id } = await params;
  const productId = Number(id);
  if (!Number.isInteger(productId) || productId < 1) notFound();

  const rows = await query(
    `SELECT p.id, p.name, p.description, p.sku, p.price, p.stock,
            CASE WHEN p.image_url ~* '^https?://' THEN p.image_url END AS image_url,
            CASE WHEN p.image_url LIKE 'data:%' THEN md5(p.image_url) END AS image_hash,
            CASE WHEN p.image_url LIKE 'data:%' THEN 0 END AS image_position,
            p.priority, p.min_quantity, p.package_price, p.colors, c.name AS category
       FROM products p
       LEFT JOIN categories c ON c.id = p.category_id
      WHERE p.id = $1 AND p.active = true
      LIMIT 1`,
    [productId]
  );
  if (!rows.length) notFound();

  const product = rows[0];
  // Galeria sem data URL no HTML: só endereço externo ou hash da foto.
  const savedImages = await query(
    `SELECT position,
            CASE WHEN image_url ~* '^https?://' THEN image_url END AS image_url,
            CASE WHEN image_url LIKE 'data:%' THEN md5(image_url) END AS image_hash
       FROM product_images
      WHERE product_id = $1
      ORDER BY position
      LIMIT 6`,
    [productId]
  );
  const galleryImages = savedImages
    .map((image) => galleryImageSrc(productId, image))
    .filter(Boolean);
  const mainImage = productImageSrc(product);
  const images = galleryImages.length ? galleryImages : (mainImage ? [mainImage] : []);
  const user = await getUser();
  const showPrice = canSeePrices(user);
  const colors = colorNames(product.colors);
  if (!showPrice) {
    // Preço, pacote, mínimo e estoque nem saem do servidor para visitante
    // sem cadastro aprovado: ele vê galeria, cores e descrição, só isso.
    delete product.price;
    delete product.package_price;
    delete product.min_quantity;
    delete product.stock;
  }

  return (
    <div className="wrap product-detail-page">
      <p className="product-breadcrumb"><Link href="/">Início</Link> / {product.category || 'Produtos'} / {product.name}</p>
      <div className="product-detail-grid">
        <ProductGallery images={images} name={product.name} />
        <section className="product-detail-info">
          {product.priority && <span className="tag product-featured-tag">Anúncio em destaque</span>}
          <h1>{product.name}</h1>
          {product.sku && <p className="muted">Código: {product.sku}</p>}
          {product.category && <p className="muted">Categoria: {product.category}</p>}
          <div className="product-detail-description">
            <h2>Descrição</h2>
            {product.description
              ? <p>{product.description}</p>
              : <p className="muted">Nenhuma descrição informada para este produto.</p>}
          </div>
          {!showPrice && colors.length > 0 && (
            <div className="product-colors">
              <h2>Cores disponíveis</h2>
              <ul className="product-color-chips">
                {colors.map((name) => <li key={name}>{name}</li>)}
              </ul>
            </div>
          )}
          {showPrice ? (
            <div className="product-detail-buy">
              <div className="price">{brl(product.price)} <span className="muted">/ unidade</span></div>
              {product.package_price !== null && product.package_price !== undefined && <p className="muted">Preço do pacote: {brl(product.package_price)}</p>}
              <p className="muted">Quantidade mínima: {Math.max(1, Number(product.min_quantity) || 1)} unidades</p>
              <p className="muted">{Number(product.stock) > 0 ? 'Disponível em estoque' : 'Sem estoque no momento'}</p>
              <AddToCart
                product={{
                  id: product.id,
                  name: product.name,
                  price: Number(product.price),
                  stock: Number(product.stock),
                  image_url: images[0] || '',
                  min_quantity: Number(product.min_quantity) || 1,
                  colors: Array.isArray(product.colors) ? product.colors : [],
                }}
              />
            </div>
          ) : (
            <div className="msg warn product-price-notice">
              Os preços são exclusivos para empresas com cadastro aprovado.
              <div className="product-auth-links">
                {user
                  ? <Link className="btn" href="/conta">Minha conta</Link>
                  : <><Link className="btn" href="/cadastro">Cadastrar empresa</Link>
                    <Link className="btn outline" href="/entrar">Entrar</Link></>}
              </div>
            </div>
          )}
          <Link className="btn outline product-back-link" href="/">Voltar para a loja</Link>
        </section>
      </div>
    </div>
  );
}
