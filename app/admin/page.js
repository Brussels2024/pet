import Link from 'next/link';
import { query } from '@/lib/db';
import { brl } from '@/lib/format';

export const dynamic = 'force-dynamic';

export default async function AdminHome() {
  const [clientes] = await query(
    `SELECT COUNT(*)::int AS total,
            COUNT(*) FILTER (WHERE status = 'pendente')::int AS pendentes
       FROM users WHERE role = 'cliente'`
  );
  const [produtos] = await query(
    `SELECT COUNT(*)::int AS total,
            COUNT(*) FILTER (WHERE stock <= 0)::int AS sem_estoque
       FROM products`
  );
  const [pedidos] = await query(
    `SELECT COUNT(*)::int AS total,
            COUNT(*) FILTER (WHERE status IN ('novo', 'em_analise'))::int AS novos,
            COUNT(*) FILTER (WHERE status IN ('confirmado', 'aguardando_pagamento'))::int AS aguardando,
            COUNT(*) FILTER (WHERE status IN ('pago', 'preparando_envio'))::int AS preparando,
            COUNT(*) FILTER (WHERE status = 'enviado')::int AS enviados,
            COALESCE(SUM(total) FILTER (WHERE status <> 'cancelado'), 0) AS faturamento
       FROM orders`
  );
  const [banners] = await query(
    `SELECT COUNT(*)::int AS total,
            COUNT(*) FILTER (WHERE active = true)::int AS ativos
       FROM banners`
  );

  return (
    <>
      <h1>Painel</h1>
      <div className="stats">
        <div className="stat"><b>{clientes.total}</b>Clientes ({clientes.pendentes} pendentes)</div>
        <div className="stat"><b>{produtos.total}</b>Produtos ({produtos.sem_estoque} sem estoque)</div>
        <Link className="stat" href="/admin/pedidos?etapa=aguardando_pagamento"><b>{pedidos.aguardando}</b>Aguardando pagamento</Link>
        <Link className="stat" href="/admin/pedidos?etapa=preparando_envio"><b>{pedidos.preparando}</b>Preparando envio</Link>
        <Link className="stat" href="/admin/pedidos?etapa=enviado"><b>{pedidos.enviados}</b>Enviados</Link>
        <div className="stat"><b>{pedidos.total}</b>Pedidos no total</div>
        <div className="stat"><b>{brl(pedidos.faturamento)}</b>Total em pedidos</div>
        <div className="stat"><b>{banners.ativos}/3</b>Banners ativos</div>
      </div>
      <h2>Vendas</h2>
      <div className="row-actions">
        <Link className="btn" href="/admin/pedidos">Pedidos</Link>
        <Link className="btn secondary" href="/admin/clientes">Clientes</Link>
      </div>
      <h2>Loja</h2>
      <div className="row-actions">
        <Link className="btn" href="/admin/produtos/novo">Cadastrar produto</Link>
        <Link className="btn secondary" href="/admin/produtos">Produtos e estoque</Link>
        <Link className="btn secondary" href="/admin/banners">Banners</Link>
        <Link className="btn secondary" href="/admin/vitrines">Vitrines por linha</Link>
        <Link className="btn secondary" href="/admin/configuracoes/categorias">Categorias</Link>
      </div>
      <h2>Configurações</h2>
      <div className="row-actions">
        <Link className="btn secondary" href="/admin/configuracoes">Configurações da loja</Link>
      </div>
    </>
  );
}
