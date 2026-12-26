import { query } from '@/lib/db';
import { dataUrlImageResponse } from '@/lib/image-response';

// Foto de produto ativo fora do HTML, com cache longo no CDN/navegador.
// ?pos=0 é a foto principal (products.image_url); ?pos=N é product_images.
// ?v=<md5 da data URL> libera o cache imutável. Foto externa (http) não
// passa por aqui: a listagem aponta direto para ela.
export async function GET(request, { params }) {
  const { id } = await params;
  const productId = Number(id);
  const pos = Number(new URL(request.url).searchParams.get('pos') || 0);
  if (!Number.isInteger(productId) || productId < 1 || !Number.isInteger(pos) || pos < 0 || pos > 50) {
    return new Response('Não encontrado', { status: 404 });
  }

  const rows = pos === 0
    ? await query(
        'SELECT image_url FROM products WHERE id = $1 AND active = true LIMIT 1',
        [productId]
      )
    : await query(
        `SELECT pi.image_url
           FROM product_images pi
           JOIN products p ON p.id = pi.product_id AND p.active = true
          WHERE pi.product_id = $1 AND pi.position = $2
          LIMIT 1`,
        [productId, pos]
      );

  if (!rows.length) return new Response('Não encontrado', { status: 404 });
  return dataUrlImageResponse(rows[0].image_url, request);
}
