import { useMemo, useState } from 'react';
import { useNavigate } from 'react-router';
import { Plus } from 'lucide-react';
import { useDeals } from '../api/hooks';
import type { Deal } from '../api/types';
import { CloseDate, StageBadge, STAGE_LABELS } from '../components/Badge';
import DataTable, { type Column } from '../components/DataTable';
import QueryState, { TableSkeleton } from '../components/QueryState';
import DealForm from '../components/forms/DealForm';
import { useDeleteFlow } from '../components/forms/useDeleteFlow';
import { formatDate, money, percent } from '../lib/format';

export default function Deals() {
  const navigate = useNavigate();
  const query = useDeals();
  const [editing, setEditing] = useState<Deal | null>(null);
  const [adding, setAdding] = useState(false);
  const { requestDelete, dialog } = useDeleteFlow('deals', 'deal', 'Deal');

  const columns = useMemo<Column<Deal>[]>(
    () => [
      { id: 'name', header: 'Name', value: (d) => d.name, nameCol: true },
      { id: 'organization', header: 'Organization', value: (d) => d.organization_name },
      { id: 'main_contact', header: 'Main contact', value: (d) => d.main_contact_name },
      {
        id: 'stage',
        header: 'Stage',
        value: (d) => STAGE_LABELS[d.stage],
        cell: (d) => <StageBadge stage={d.stage} />,
      },
      {
        id: 'value',
        header: 'Value',
        value: (d) => d.value_cents,
        searchText: (d) => `${money(d.value_cents)} ${d.value_cents / 100}`,
        numeric: true,
        cell: (d) => money(d.value_cents),
      },
      {
        id: 'probability',
        header: 'Probability',
        value: (d) => d.probability,
        searchText: (d) => percent(d.probability),
        numeric: true,
        cell: (d) => percent(d.probability),
      },
      {
        id: 'close_date',
        header: 'Close date',
        value: (d) => d.close_date ?? '',
        searchText: (d) =>
          d.close_date ? `${formatDate(d.close_date)}${d.is_late ? ' Late' : ''}` : '',
        numeric: true,
        cell: (d) => <CloseDate date={d.close_date} late={d.is_late} />,
      },
    ],
    [],
  );

  return (
    <>
      <div className="page-head">
        <h1>
          Deals
          {query.data ? <span className="count">{query.data.length}</span> : null}
        </h1>
        <div className="tools">
          <button type="button" className="btn btn-primary" onClick={() => setAdding(true)}>
            <Plus size={16} aria-hidden="true" />
            Add deal
          </button>
        </div>
      </div>

      <QueryState query={query} what="deals" skeleton={<TableSkeleton />}>
        {(rows) => (
          <DataTable
            rows={rows}
            columns={columns}
            rowKey={(d) => d.id}
            rowName={(d) => d.name}
            noun="deal"
            addLabel="Add deal"
            emptyText="No deals yet. Add the first one."
            onOpen={(d) => navigate(`/deals/${d.id}`)}
            onEdit={(d) => setEditing(d)}
            onDelete={(d) => requestDelete(d.id, d.name)}
            onAdd={() => setAdding(true)}
          />
        )}
      </QueryState>

      <DealForm open={adding} onClose={() => setAdding(false)} />
      <DealForm open={!!editing} initial={editing} onClose={() => setEditing(null)} />
      {dialog}
    </>
  );
}
