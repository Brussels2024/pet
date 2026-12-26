import { redirect } from 'next/navigation';
import { query } from '@/lib/db';
import { getUser } from '@/lib/auth';
import { brl, dateTimeBr } from '@/lib/format';
import { formatCnpj } from '@/lib/cnpj';
import { ORDER_STEPS, normalizeOrderStatus, orderStatusLabel, orderStepIndex } from '@/lib/order-status';

export const dynamic = 'force-dynamic';

const STATUS_LABEL = {
  ativo: 'Ativa',
  pendente: 'Em análise',
  bloqueado: 'Bloqueada',
};

export default async function ContaPage({ searchParams }) {
  const user = await getUser();
  if (!user) redirect('/entrar?next=/conta');

  const sp = await searchParams;
  const novoPedido = sp?.pedido ? Number(sp.pedido) : null;

  const orders = await query(
    'SELECT id, status, payment_method, total, COALESCE(asaas_payment_url, asaas_invoice_url) AS payment_url, created_at FROM orders WHERE user_id = $1 ORDER BY id DESC LIMIT 50',
    [user.id]
  );

  return (
    <div className="wrap page">
      <h1>Minha conta</h1>

      {novoPedido && (
        <div className="msg ok">
          Pedido #{novoPedido} criado. Acompanhe as etapas abaixo: quando a cobrança estiver gerada, é só pagar pelo botão do pedido.
        </div>
      )}

      <div className="card">
        <p style={{ margin: 0 }}>
          <b>{user.razao_social || user.email}</b>
          {user.cnpj && <> · CNPJ {formatCnpj(user.cnpj)}</>}
        </p>
        <p style={{ margin: '6px 0 0' }}>
          Conta: <span className={`tag ${user.status}`}>{STATUS_LABEL[user.status] || user.status}</span>
        </p>
        {user.status === 'pendente' && (
          <p className="muted">Estamos analisando seu cadastro. Assim que for aprovado, os preços serão liberados.</p>
        )}
      </div>

      <h2>Meus pedidos</h2>
      {orders.length === 0 ? (
        <p className="muted">Você ainda não fez pedidos.</p>
      ) : (
        orders.map((o) => {
          const status = normalizeOrderStatus(o.status);
          const step = orderStepIndex(o.status);
          const awaitingPayment = status === 'em_analise' || status === 'aguardando_pagamento';
          return (
            <div className="card order-card" key={o.id}>
              <div className="order-head">
                <b>Pedido #{o.id}</b>
                <span className="muted">{dateTimeBr(o.created_at)}</span>
                <span className={`tag order-${status}`}>{orderStatusLabel(o.status)}</span>
              </div>
              <p className="muted" style={{ margin: '6px 0 0' }}>
                Total: <b>{brl(o.total)}</b> · Pagamento: <span style={{ textTransform: 'capitalize' }}>{o.payment_method}</span>
              </p>
              {status === 'cancelado' ? (
                <p className="muted">Este pedido foi cancelado. Se foi engano, fale com a gente no WhatsApp.</p>
              ) : (
                <ol className="order-steps" aria-label={`Etapa atual: ${orderStatusLabel(o.status)}`}>
                  {ORDER_STEPS.map((s, i) => (
                    <li key={s.value} className={i < step ? 'done' : i === step ? 'current' : ''}>
                      <span className="order-step-dot" aria-hidden="true">{i < step ? '✓' : i + 1}</span>
                      <span>{s.short}</span>
                    </li>
                  ))}
                </ol>
              )}
              {awaitingPayment && o.payment_url && (
                <p style={{ margin: '12px 0 0' }}>
                  <a className="btn" href={o.payment_url} target="_blank" rel="noreferrer">Pagar agora</a>
                </p>
              )}
            </div>
          );
        })
      )}
    </div>
  );
}
