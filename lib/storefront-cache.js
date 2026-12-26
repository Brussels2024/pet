import { unstable_cache } from 'next/cache';
import { query } from './db';

// Dados da vitrine que mudam pouco: cache de 60s corta queries repetidas
// (layout + cabeçalho + home buscavam as mesmas coisas a cada visita).
// Preço, usuário e pedido mínimo NÃO passam por aqui — sempre frescos.
// Mudança no admin aparece na loja em até 60 segundos.

export const getActiveCategories = unstable_cache(
  async () => query(
    'SELECT id, name, parent_id FROM categories WHERE active = true ORDER BY position, name, id'
  ),
  ['brussels-active-categories'],
  { revalidate: 60 }
);

export function categoryTree(cats) {
  return cats
    .filter((c) => !c.parent_id)
    .map((parent) => ({
      id: parent.id,
      name: parent.name,
      children: cats
        .filter((c) => c.parent_id === parent.id)
        .map((c) => ({ id: c.id, name: c.name })),
    }));
}

// WhatsApp + Instagram numa query só (antes eram duas, em toda página).
export const getStoreSettings = unstable_cache(
  async () => {
    const rows = await query(
      "SELECT key, value FROM settings WHERE key IN ('whatsapp', 'instagram')"
    );
    const values = Object.fromEntries(rows.map((row) => [row.key, row.value || '']));
    return {
      whatsapp: String(values.whatsapp || '').replace(/\D/g, ''),
      instagram: values.instagram || '',
    };
  },
  ['brussels-store-settings'],
  { revalidate: 60 }
);

// Banners da home sem a data URL: só endereço externo ou hash da foto.
export const getHomeBanners = unstable_cache(
  async () => query(
    `SELECT id, position, title, active,
            CASE WHEN image_url ~* '^https?://' THEN image_url END AS image_url,
            CASE WHEN image_url LIKE 'data:%' THEN md5(image_url) END AS image_hash
       FROM banners
      WHERE active = true
      ORDER BY position`
  ),
  ['brussels-home-banners'],
  { revalidate: 60 }
);
