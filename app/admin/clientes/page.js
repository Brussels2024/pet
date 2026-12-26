import Link from 'next/link';
import { query } from '@/lib/db';
import { formatCnpj } from '@/lib/cnpj';
import { dateBr } from '@/lib/format';
import { setUserStatus } from '../actions';

export const dynamic = 'force-dynamic';

const FILTERS = [
  { value: '', label: 'Todos' },
  { value: 'pendente', label: 'Pendentes' },
  { value: 'ativo', label: 'Ativos' },
  { value: 'bloqueado', label: 'Bloqueados' },
];
const STATUS_LABEL = { pendente: 'Pendente', ativo: 'Ativo', bloqueado: 'Bloqueado' };

export default async function ClientesPage({ searchParams }) {
  const sp = await searchParams;
  const situacao = FILTERS.some((f) => f.value === sp?.situacao) ? sp.situacao : '';
  const users = await query(
    `SELECT id, email, status, razao_social, nome_fantasia, cnpj, telefone, cidade, uf, situacao_cnpj, created_at
       FROM users WHERE role = 'cliente'
       ORDER BY (status = 'pendente') DESC, id DESC`
  );

  const counts = {};
  for (const u of users) counts[u.status] = (counts[u.status] || 0) + 1;
  const visible = users.filter((u) => !situacao || u.status === situacao);

  return (
    <>
      <h1>Clientes</h1>
      <p className="muted">Empresas cadastradas. Pendente ainda não vê preço; ative para liberar as compras.</p>
      <nav className="order-filters" aria-label="Filtrar clientes por situação">
        {FILTERS.map((f) => (
          <Link key={f.value || 'todos'} href={f.value ? `/admin/clientes?situacao=${f.value}` : '/admin/clientes'}
            className={'order-filter' + (situacao === f.value ? ' active' : '')}>
            {f.label} <b>{f.value ? counts[f.value] || 0 : users.length}</b>
          </Link>
        ))}
      </nav>
      {visible.length === 0 ? (
        <p className="muted">{users.length === 0 ? 'Nenhum cliente cadastrado ainda.' : 'Nenhum cliente nesta situação.'}</p>
      ) : (
        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                <th>Empresa</th>
                <th>CNPJ</th>
                <th>Contato</th>
                <th>Cidade</th>
                <th>Cadastro</th>
                <th>Conta</th>
                <th>Ações</th>
              </tr>
            </thead>
            <tbody>
              {visible.map((u) => (
                <tr key={u.id}>
                  <td>
                    <b>{u.razao_social}</b>
                    {u.nome_fantasia && <div className="muted">{u.nome_fantasia}</div>}
                  </td>
                  <td>
                    {formatCnpj(u.cnpj)}
                    <div className="muted">{u.situacao_cnpj}</div>
                  </td>
                  <td>
                    {u.email}
                    <div className="muted">{u.telefone}</div>
                  </td>
                  <td>{[u.cidade, u.uf].filter(Boolean).join(' / ')}</td>
                  <td>{dateBr(u.created_at)}</td>
                  <td><span className={`tag ${u.status}`}>{STATUS_LABEL[u.status] || u.status}</span></td>
                  <td>
                    <div className="row-actions">
                      {u.status !== 'ativo' && (
                        <form action={setUserStatus}>
                          <input type="hidden" name="id" value={u.id} />
                          <input type="hidden" name="status" value="ativo" />
                          <button className="btn small" type="submit">Ativar</button>
                        </form>
                      )}
                      {u.status !== 'bloqueado' && (
                        <form action={setUserStatus}>
                          <input type="hidden" name="id" value={u.id} />
                          <input type="hidden" name="status" value="bloqueado" />
                          <button className="btn small danger" type="submit">Bloquear</button>
                        </form>
                      )}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </>
  );
}
