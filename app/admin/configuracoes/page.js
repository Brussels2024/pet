import Link from 'next/link';
import { getSetting } from '@/lib/db';
import { saveSettings } from '../actions';

export const dynamic = 'force-dynamic';

export default async function ConfiguracoesPage() {
  const minOrder = await getSetting('min_order', '300');
  const whatsapp = await getSetting('whatsapp', '');
  const instagram = await getSetting('instagram', '');

  return (
    <>
      <h1>Configurações</h1>
      <p className="muted">Catálogo, entrega, cobrança e dados da loja, cada um no seu cartão.</p>

      <h2>Catálogo e entrega</h2>
      <div className="card" style={{ maxWidth: 560, marginBottom: 20 }}>
        <h2 style={{ marginTop: 0 }}>Categorias</h2>
        <p className="muted">Crie, renomeie, ordene e ative ou desative categorias e subcategorias do menu lateral.</p>
        <Link className="btn" href="/admin/configuracoes/categorias">Gerenciar categorias</Link>
      </div>

      <div className="card" style={{ maxWidth: 560, marginBottom: 20 }}>
        <h2 style={{ marginTop: 0 }}>Frete grátis por cidade</h2>
        <p className="muted">Ative somente as cidades que terão frete grátis. Nas demais, o cliente consulta o valor pelo WhatsApp.</p>
        <Link className="btn" href="/admin/configuracoes/frete">Gerenciar cidades</Link>
      </div>

      <h2>Pagamentos</h2>
      <div className="card" style={{ maxWidth: 560, marginBottom: 20 }}>
        <h2 style={{ marginTop: 0 }}>Cobranças Asaas</h2>
        <p className="muted">Conecte a confirmação automática dos pagamentos aos pedidos da Brussels Pet.</p>
        <form action="/api/admin/asaas/setup" method="post">
          <button className="btn" type="submit">Conectar cobrança Asaas</button>
        </form>
      </div>

      <h2>Loja</h2>
      <form action={saveSettings} className="card" style={{ maxWidth: 560 }}>
        <h2 style={{ marginTop: 0 }}>Loja</h2>
        <div className="field">
          <label htmlFor="min_order">Pedido mínimo (R$)</label>
          <input id="min_order" name="min_order" inputMode="decimal" defaultValue={minOrder} required />
        </div>
        <div className="field">
          <label htmlFor="whatsapp">WhatsApp de atendimento (com DDD, ex.: 11999998888)</label>
          <input id="whatsapp" name="whatsapp" defaultValue={whatsapp} inputMode="tel" />
        </div>
        <div className="field">
          <label htmlFor="instagram">Instagram da loja (link do perfil)</label>
          <input id="instagram" name="instagram" type="url" defaultValue={instagram} placeholder="https://www.instagram.com/seu_perfil/" />
        </div>
        <button className="btn" type="submit">Salvar configurações</button>
      </form>
    </>
  );
}
