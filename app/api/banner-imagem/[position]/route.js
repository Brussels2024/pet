import { query } from '@/lib/db';
import { dataUrlImageResponse } from '@/lib/image-response';

// Banner ativo fora do HTML, com cache longo no CDN/navegador.
// ?v=<md5 da data URL> libera o cache imutável.
export async function GET(request, { params }) {
  const { position } = await params;
  const pos = Number(position);
  if (!Number.isInteger(pos) || pos < 1 || pos > 3) {
    return new Response('Não encontrado', { status: 404 });
  }

  const rows = await query(
    'SELECT image_url FROM banners WHERE position = $1 AND active = true LIMIT 1',
    [pos]
  );
  if (!rows.length) return new Response('Não encontrado', { status: 404 });
  return dataUrlImageResponse(rows[0].image_url, request);
}
