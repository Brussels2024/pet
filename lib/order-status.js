// Etapas do pedido, na linguagem do cliente.
// Fluxo: em análise -> aguardando pagamento (cobrança gerada) ->
// preparando envio (pagamento confirmado) -> enviado -> entregue.
export const ORDER_STEPS = [
  { value: 'em_analise', label: 'Pedido em análise', short: 'Em análise' },
  { value: 'aguardando_pagamento', label: 'Aguardando pagamento', short: 'Pagamento' },
  { value: 'preparando_envio', label: 'Preparando envio', short: 'Preparando' },
  { value: 'enviado', label: 'Enviado', short: 'Enviado' },
  { value: 'entregue', label: 'Entregue', short: 'Entregue' },
];

export const ORDER_STATUSES = [...ORDER_STEPS.map((s) => s.value), 'cancelado'];

// Status antigos continuam legíveis sem precisar migrar o banco.
const LEGACY = {
  novo: 'em_analise',
  confirmado: 'aguardando_pagamento',
  pago: 'preparando_envio',
};

export function normalizeOrderStatus(status) {
  return LEGACY[status] || status;
}

export function orderStatusLabel(status) {
  const normalized = normalizeOrderStatus(status);
  if (normalized === 'cancelado') return 'Cancelado';
  return ORDER_STEPS.find((s) => s.value === normalized)?.label || status;
}

export function orderStepIndex(status) {
  return ORDER_STEPS.findIndex((s) => s.value === normalizeOrderStatus(status));
}
