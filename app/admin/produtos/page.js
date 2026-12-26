import Link from 'next/link';
import { query } from '@/lib/db';
import { brl } from '@/lib/format';
import { setAllStocks } from '../actions';
import { FIRST_IMAGE_JOIN, FIRST_IMAGE_COLUMNS, productImageSrc } from '@/lib/product-image';

export const dynamic = 'force-dynamic';

export default async function ProdutosPage({ searchParams }) {
  const sp = await searchParams;
  const q = String(sp?.q || '').trim();
  const FILTERS = [
    { value: '', label: 'Todos', test: () => true },
    { value: 'ativos', label: 'Ativos', test: (p) => p.active },
    { value: 'ocultos', label: 'Ocultos', test: (p) => !p.active },
    { value: 'sem-estoque', label: 'Sem estoque', test: (p) => Number(p.stock) <= 0 },
    { value: 'destaques', label: 'Destaques', test: (p) => p.priority },
  ];
  const filtro = FILTERS.find((f) => f.value === sp?.filtro) || FILTERS[0];

  const params = [];
  let where = '';
  if (q) {
    params.push(`%${q}%`);
    where = 'WHERE p.name ILIKE $1 OR p.sku ILIKE $1';
  }

  // Miniatura sem data URL no HTML (antes: até 300 fotos embutidas).
  // A rota de imagem só serve produto ativo; oculto mostra só foto externa.
  const rows = await query(
    `SELECT p.id, p.name, p.sku, p.price, p.stock, p.active, p.priority, c.name AS category,
            ${FIRST_IMAGE_COLUMNS}
       FROM products p
       LEFT JOIN categories c ON c.id = p.category_id
       ${FIRST_IMAGE_JOIN}
       ${where}
       ORDER BY p.name
       LIMIT 300`,
    params
  );
  const allProducts = rows.map((p) => ({
    ...p,
    image_url: p.active ? productImageSrc(p) : (p.image_url || ''),
  }));
  const products = allProducts.filter(filtro.test);
  const filterHref = (value) => {
    const params = new URLSearchParams();
    if (q) params.set('q', q);
    if (value) params.set('filtro', value);
    const qs = params.toString();
    return '/admin/produtos' + (qs ? `?${qs}` : '');
  };

  return (
    <>
      <h1>Produtos e estoque</h1>
      <p className="muted">Edite o estoque direto na lista e toque em Salvar estoques. Oculto não aparece na loja.</p>
      <nav className="order-filters" aria-label="Filtrar produtos">
        {FILTERS.map((f) => (
          <Link key={f.value || 'todos'} href={filterHref(f.value)}
            className={'order-filter' + (filtro.value === f.value ? ' active' : '')}>
            {f.label} <b>{allProducts.filter(f.test).length}</b>
          </Link>
        ))}
      </nav>
      <div className="inline-form" style={{ marginBottom: 16 }}>
        <Link className="btn" href="/admin/produtos/novo">Novo produto</Link>
        <form action="/admin/produtos" method="get" className="inline-form">
          <input name="q" defaultValue={q} placeholder="Buscar por nome ou código" />
          {filtro.value && <input type="hidden" name="filtro" value={filtro.value} />}
          <button className="btn outline" type="submit">Buscar</button>
        </form>
        <button className="btn" type="submit" form="bulk-stock-form">Salvar estoques</button>
      </div>
      <details className="order-fix" style={{ marginBottom: 16 }}>
        <summary>Importar catálogo</summary>
        <div className="row-actions" style={{ marginTop: 8 }}>
          <Link className="btn outline" href="/admin/importar-catalogo">Importar catálogo ZIP</Link>
          <Link className="btn outline" href="/admin/importar-sku-precos">Importar catálogo da tabela</Link>
        </div>
      </details>

      {products.length === 0 ? (
        <p className="muted">{allProducts.length === 0 ? 'Nenhum produto cadastrado.' : 'Nenhum produto neste filtro.'}</p>
      ) : (
        <form id="bulk-stock-form" action={setAllStocks}>
        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                <th>Foto</th>
                <th>Produto</th>
                <th>Categoria</th>
                <th>Preço</th>
                <th>Estoque</th>
                <th>Destaque</th>
                <th>Situação</th>
                <th></th>
              </tr>
            </thead>
            <tbody>
              {products.map((p) => (
                <tr key={p.id}>
                  <td style={{ width: 64 }}>
                    {p.image_url ? (
                      <img src={p.image_url} alt="" width={48} height={48} loading="lazy" decoding="async" style={{ objectFit: 'cover', borderRadius: 6 }} />
                    ) : (
                      <span className="muted">—</span>
                    )}
                  </td>
                  <td>
                    <b>{p.name}</b>
                    {p.sku && <div className="muted">Cód. {p.sku}</div>}
                  </td>
                  <td>{p.category || <span className="muted">Sem categoria</span>}</td>
                  <td>{brl(p.price)}</td>
                  <td>
                    <input name={`stock_${p.id}`} type="number" min="0" defaultValue={p.stock} style={{ width: 90 }} />
                  </td>
                  <td>{p.priority ? <span className="tag product-featured-tag">Prioritário</span> : <span className="muted">—</span>}</td>
                  <td>{p.active ? <span className="tag ativo">Ativo</span> : <span className="tag">Oculto</span>}</td>
                  <td><Link className="btn small" href={`/admin/produtos/${p.id}`}>Editar</Link></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        </form>
      )}
    </>
  );
}
