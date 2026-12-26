import Link from 'next/link';
import { getUser } from '@/lib/auth';
import { getActiveCategories, categoryTree } from '@/lib/storefront-cache';
import CartCount from './CartCount';
import Logo from './Logo';
import StoreCategoryDrawer from './StoreCategoryDrawer';

export default async function Header() {
  let user = null;
  let tree = [];
  try {
    user = await getUser();
    tree = categoryTree(await getActiveCategories());
  } catch { user = null; }
  return (
    <>
      <div className="topbar">
        <div className="wrap topbar-inner">
          <span><b aria-hidden="true">●</b> Venda exclusiva para empresas · CNPJ</span>
          <span className="topbar-right">Catálogo B2B</span>
        </div>
      </div>
      <header className="site-header"><div className="wrap header-inner">
        <StoreCategoryDrawer tree={tree} authenticated={!!user} />
        <Link href={user?.role === 'admin' ? '/admin' : '/'} className="logo-link" aria-label={user?.role === 'admin' ? 'Brussels Pet — painel administrativo' : 'Brussels Pet — página inicial'}><Logo /></Link>
        <form action="/" method="get" className="search"><input name="q" placeholder="Buscar produto ou código..." aria-label="Buscar produtos" /><button type="submit">Buscar</button></form>
        <nav className="nav"><CartCount authenticated={!!user} />
          {user ? <><Link href="/conta">Minha conta</Link><form action="/api/logout" method="post"><button type="submit" className="link-btn">Sair</button></form></> : <><Link href="/entrar">Entrar</Link><Link href="/cadastro" className="btn small">Cadastrar empresa</Link></>}
        </nav>
      </div></header>
    </>
  );
}
