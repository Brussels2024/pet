import { createHash } from 'crypto';

// Converte a data URL guardada no banco em resposta de imagem cacheável.
// Só aceita imagens raster comuns; qualquer outra coisa vira 404.
// Cache imutável de 1 ano somente quando ?v= é o md5 da data URL atual
// (a URL muda quando a foto muda). Sem hash válido, cache curto.
const ALLOWED_TYPES = new Set(['image/jpeg', 'image/png', 'image/webp', 'image/gif', 'image/avif']);
const MAX_BYTES = 8 * 1024 * 1024;

export function dataUrlImageResponse(value, request) {
  const match = typeof value === 'string'
    ? value.match(/^data:([a-z]+\/[a-z0-9.+-]+);base64,([A-Za-z0-9+/=\s]+)$/i)
    : null;
  if (!match) return new Response('Não encontrado', { status: 404 });

  const contentType = match[1].toLowerCase();
  if (!ALLOWED_TYPES.has(contentType)) return new Response('Não encontrado', { status: 404 });

  const base64 = match[2].replace(/\s/g, '');
  if (base64.length > Math.ceil(MAX_BYTES / 3) * 4 + 4) {
    return new Response('Não encontrado', { status: 404 });
  }
  const bytes = Buffer.from(base64, 'base64');
  if (!bytes.length || bytes.length > MAX_BYTES) {
    return new Response('Não encontrado', { status: 404 });
  }

  const version = new URL(request.url).searchParams.get('v') || '';
  const currentHash = createHash('md5').update(value).digest('hex');
  const immutable = version === currentHash;
  const etag = `"${createHash('sha256').update(bytes).digest('hex')}"`;
  const cacheControl = immutable
    ? 'public, max-age=31536000, immutable'
    : 'public, max-age=300, stale-while-revalidate=86400';

  if (request.headers.get('if-none-match') === etag) {
    return new Response(null, {
      status: 304,
      headers: { ETag: etag, 'Cache-Control': cacheControl },
    });
  }

  return new Response(bytes, {
    headers: {
      'Content-Type': contentType,
      'Content-Length': String(bytes.length),
      'Cache-Control': cacheControl,
      ETag: etag,
      'X-Content-Type-Options': 'nosniff',
    },
  });
}
