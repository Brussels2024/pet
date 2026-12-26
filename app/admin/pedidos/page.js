import Link from 'next/link';
import { query } from '@/lib/db';
import { brl, dateTimeBr } from '@/lib/format';
import { formatCnpj } from '@/lib/cnpj';
import { setOrderStatus, advanceOrderStatus } from '../actions';
import { ORDER_STATUSES, normalizeOrderStatus, orderStatusLabel } from '@/lib/order-status';

const ADVANCE_LABEL = {
  em_analise: 'Cobrança gerada — aguardando pagamento',
  aguardando_pagamento: 'Pagamento confirmado — preparando envio',
  preparando_envio: 'Marcar enviado',
  enviado: 'Marcar recebido',
};

const FILTERS = [
  { value: '', label: 'Todos' },
  { value: 'em_analise', label: 'Em análise' },
  { value: 'aguardando_pagamento', label: 'Aguardando pagamento' },
  { value: 'preparando_envio', label: 'Preparando envio' },
  { value: 'enviado', label: 'Enviado' },
  { value: 'entregue', label: 'Recebido' },
  { value: 'cancelado', label: 'Cancelado' },
];

const STAGE_ORDER = Object.fromEntries(FILTERS.slice(1).map((f, i) => [f.value, i]));

export const dynamic = 'force-dynamic';

export default async function PedidosPage({ searchParams }) {
  const sp = await searchParams;
  const etapa = FILTERS.some((f) => f.value === sp?.etapa) ? sp.etapa : '';

  const orders = await query(
    `SELECT o.id, o.status, o.payment_method, o.total, o.notes, o.created_at,
            u.razao_social, u.cnpj, u.telefone, u.email
       FROM orders o
       LEFT JOIN users u ON u.id = o.user_id
       ORDER BY o.id DESC
       LIMIT 200`
  );
  const items = orders.length
    ? await query(
        'SELECT order_id, name, price, qty FROM order_items WHERE order_id = ANY($1::int[]) ORDER BY id',
        [orders.map((o) => o.id)]
      )
    : [];

  const counts = {};
  for (const o of orders) {
    const s = normalizeOrderStatus(o.status);
    counts[s] = (counts[s] || 0) + 1;
  }
  const visible = orders
    .filter((o) => !etapa || normalizeOrderStatus(o.status) === etapa)
    .sort((a, b) =>
      (STAGE_ORDER[normalizeOrderStatus(a.status)] ?? 99) - (STAGE_ORDER[normalizeOrderStatus(b.status)] ?? 99)
      || b.id - a.id);

  return (
    <>
      <h1>Pedidos</h1>
      <nav className="order-filters" aria-label="Filtrar pedidos por etapa">
        {FILTERS.map((f) => (
          <Link
            key={f.value || 'todos'}
            href={f.value ? `/admin/pedidos?etapa=${f.value}` : '/admin/pedidos'}
            className={'order-filter' + (etapa === f.value ? ' active' : '')}
          >
            {f.label} <b>{f.value ? counts[f.value] || 0 : orders.length}</b>
          </Link>
        ))}
      </nav>

      {visible.length === 0 ? (
        <p className="muted">{orders.length === 0 ? 'Nenhum pedido ainda.' : 'Nenhum pedido nesta etapa.'}</p>
      ) : (
        visible.map((o) => {
          const status = normalizeOrderStatus(o.status);
          return (
            <div className="card order-card" key={o.id}>
              <div className="order-head">
                <b>Pedido #{o.id}</b>
                <span className="muted">{dateTimeBr(o.created_at)}</span>
                <span className={`tag order-${status}`}>{status === 'entregue' ? 'Recebido ✓' : orderStatusLabel(o.status)}</span>
              </div>
              <p className="muted" style={{ margin: '6px 0 0' }}>
                {o.razao_social} · CNPJ {formatCnpj(o.cnpj)} · {o.email} · {o.telefone}
              </p>

              <table style={{ marginTop: 10 }}>
                <tbody>
                  {items
                    .filter((i) => i.order_id === o.id)
                    .map((i, idx) => (
                      <tr key={idx}>
                        <td>{i.name}</td>
                        <td>{i.qty} × {brl(i.price)}</td>
                        <td>{brl(Number(i.price) * i.qty)}</td>
                      </tr>
                    ))}
                </tbody>
              </table>
              <p style={{ margin: '10px 0 0' }}>
                <b>Total: {brl(o.total)}</b> · Pagamento: <span style={{ textTransform: 'capitalize' }}>{o.payment_method}</span>
              </p>
              {o.notes && <p className="muted">Obs.: {o.notes}</p>}

              {ADVANCE_LABEL[status] && (
                <form action={advanceOrderStatus} style={{ marginTop: 12 }}>
                  <input type="hidden" name="id" value={o.id} />
                  <button className="btn order-advance" type="submit">{ADVANCE_LABEL[status]} →</button>
                </form>
              )}
              <details className="order-fix">
                <summary>Corrigir etapa</summary>
                <form action={setOrderStatus} className="inline-form" style={{ marginTop: 8 }}>
                  <input type="hidden" name="id" value={o.id} />
                  <select name="status" defaultValue={status} aria-label="Etapa do pedido">
                    {ORDER_STATUSES.map((s) => (
                      <option key={s} value={s}>{s === 'entregue' ? 'Recebido' : orderStatusLabel(s)}</option>
                    ))}
                  </select>
                  <button className="btn small" type="submit">Atualizar</button>
                </form>
              </details>
            </div>
          );
        })
      )}
    </>
  );
}
