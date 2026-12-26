import './globals.css';
import Link from 'next/link';
import Header from '@/components/Header';
import StoreChrome from '@/components/StoreChrome';
import { getStoreSettings } from '@/lib/storefront-cache';
import { getUser } from '@/lib/auth';

export const metadata = {
  title: 'Brussels Pet — distribuidora de produtos pet para empresas',
  description: 'Distribuidora B2B de produtos pet. Preços exclusivos para empresas com CNPJ.',
};

export const dynamic = 'force-dynamic';

export default async function RootLayout({ children }) {
  const user = await getUser().catch(() => null);
  let whatsapp = '';
  let instagram = '';
  try {
    ({ whatsapp, instagram } = await getStoreSettings());
  } catch {
    whatsapp = '';
    instagram = '';
  }

  return (
    <html lang="pt-BR">
      <body>
        <StoreChrome
          header={<Header />}
          footer={
            <footer className="site-footer">
              <div className="wrap footer-inner">
                <div>
                  <b className="footer-brand">Brussels Pet</b>
                  <span>Since 2024 · Venda exclusiva para empresas (CNPJ)</span>
                </div>
                {user
                  ? <Link className="btn small" href="/conta">Minha conta</Link>
                  : <Link className="btn small" href="/cadastro">Cadastrar empresa</Link>}
              </div>
            </footer>
          }
          whatsapp={whatsapp}
          instagram={instagram}
        >
          {children}
        </StoreChrome>
      </body>
    </html>
  );
}
