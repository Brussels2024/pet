// Fotos de produto/banner ficam no banco como data URL (até ~650 mil
// caracteres cada). Embutir isso no HTML fazia cada visita baixar todas as
// fotos de novo, sem cache. Aqui a listagem só traz o endereço externo ou o
// hash da foto; os bytes saem pela rota /api/produto-imagem com cache longo.

// Primeira foto do produto (product_images) com fallback para products.image_url.
// Pressupõe a tabela products com alias "p".
export const FIRST_IMAGE_JOIN = `
  LEFT JOIN LATERAL (
    SELECT pi.image_url, pi.position
      FROM product_images pi
     WHERE pi.product_id = p.id
     ORDER BY pi.position
     LIMIT 1
  ) first_image ON true`;

const EFFECTIVE_IMAGE = 'COALESCE(first_image.image_url, p.image_url)';

// Colunas leves da primeira foto: nunca transfere a data URL na listagem.
export const FIRST_IMAGE_COLUMNS = `
  CASE WHEN ${EFFECTIVE_IMAGE} ~* '^https?://' THEN ${EFFECTIVE_IMAGE} END AS image_url,
  CASE WHEN ${EFFECTIVE_IMAGE} LIKE 'data:%' THEN md5(${EFFECTIVE_IMAGE}) END AS image_hash,
  CASE WHEN ${EFFECTIVE_IMAGE} LIKE 'data:%'
       THEN COALESCE(first_image.position, 0) END AS image_position`;

// Linha de listagem (image_url externo OU image_hash+image_position) -> src.
export function productImageSrc(row) {
  if (!row) return '';
  if (row.image_url && /^https?:\/\//i.test(row.image_url)) return row.image_url;
  if (row.image_hash) {
    const pos = Number(row.image_position) || 0;
    return `/api/produto-imagem/${row.id}?pos=${pos}&v=${row.image_hash}`;
  }
  return '';
}

// Linha da galeria (position + image_url externo ou image_hash) -> src.
export function galleryImageSrc(productId, row) {
  if (!row) return '';
  if (row.image_url && /^https?:\/\//i.test(row.image_url)) return row.image_url;
  if (row.image_hash) {
    return `/api/produto-imagem/${productId}?pos=${Number(row.position) || 0}&v=${row.image_hash}`;
  }
  return '';
}

// Banner da home (position + image_url externo ou image_hash) -> src.
export function bannerImageSrc(row) {
  if (!row) return '';
  if (row.image_url && /^https?:\/\//i.test(row.image_url)) return row.image_url;
  if (row.image_hash) return `/api/banner-imagem/${row.position}?v=${row.image_hash}`;
  return '';
}

// Aplica o src leve e tira os campos de hash do objeto que vai para o cliente.
export function withProductImage(row) {
  if (!row) return row;
  const { image_hash, image_position, ...rest } = row;
  return { ...rest, image_url: productImageSrc(row) };
}
