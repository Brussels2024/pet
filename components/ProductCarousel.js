import Link from 'next/link';
import { brl } from '@/lib/format';
import AddToCart from '@/components/AddToCart';

// Cards renderizados no servidor: antes a home mandava TODOS os produtos
// (com todas as fotos) para um componente de cliente que só mostrava 25.
// Agora o servidor pagina e o navegador recebe só os cards da página.

export function ProductCard({ product: p, showPrice }) {
  return (
    <article className="product">
      <Link
        className="product-main-link"
        href={`/produto/${encodeURIComponent(String(p.id))}`}
        aria-label={'Ver detalhes de ' + p.name}
        title={'Ver detalhes de ' + p.name}
      >
        <div className="photo">
          {p.image_url
            ? <img src={p.image_url} alt={p.name} loading="lazy" decoding="async" />
            : <span className="photo-empty">Sem foto</span>}
        </div>
        <div className="info">
          <div className="name">{p.name}</div>
          {p.sku && <div className="sku">Cód. {p.sku}</div>}
        </div>
      </Link>
      <div className="info product-purchase-info">
        {showPrice ? (
          <>
            <div className="price">{brl(p.price)}</div>
            <AddToCart
              product={{
                id: p.id,
                name: p.name,
                price: Number(p.price),
                stock: Number(p.stock),
                image_url: p.image_url,
                min_quantity: Number(p.min_quantity) || 1,
              }}
            />
          </>
        ) : (
          <Link className="price-locked" href="/cadastro">
            <span aria-hidden="true">🔒</span> Preço para empresas
            <b>Cadastrar CNPJ</b>
          </Link>
        )}
      </div>
    </article>
  );
}

export function ProductRail({ title, subtitle, products, showPrice }) {
  if (!products?.length) return null;
  return (
    <section className="product-showcase" aria-label={title}>
      <div className="showcase-heading">
        <div>
          <h2>{title}</h2>
          {subtitle && <p className="muted">{subtitle}</p>}
        </div>
      </div>
      <div className="products showcase-products">
        {products.map((p) => (
          <ProductCard key={p.id} product={p} showPrice={showPrice} />
        ))}
      </div>
    </section>
  );
}

export function ProductGrid({ products, showPrice }) {
  if (!products?.length) return <p className="muted">Nenhum produto encontrado.</p>;
  return (
    <div className="products">
      {products.map((p) => (
        <ProductCard key={p.id} product={p} showPrice={showPrice} />
      ))}
    </div>
  );
}

// Paginação no servidor, preservando busca/categoria na URL.
export function StorePagination({ page, pageCount, q, catId }) {
  if (pageCount < 2) return null;
  const href = (target) => {
    const params = new URLSearchParams();
    if (q) params.set('q', q);
    if (catId) params.set('cat', String(catId));
    if (target > 1) params.set('page', String(target));
    const query = params.toString();
    return query ? `/?${query}#catalogo` : '/#catalogo';
  };
  return (
    <nav className="store-pagination" aria-label="Páginas de produtos">
      {page > 1
        ? <Link className="btn outline small" href={href(page - 1)}>‹ Anterior</Link>
        : <span className="btn outline small is-disabled" aria-disabled="true">‹ Anterior</span>}
      <span className="store-pagination-info">Página {page} de {pageCount}</span>
      {page < pageCount
        ? <Link className="btn small" href={href(page + 1)}>Próxima ›</Link>
        : <span className="btn small is-disabled" aria-disabled="true">Próxima ›</span>}
    </nav>
  );
}
