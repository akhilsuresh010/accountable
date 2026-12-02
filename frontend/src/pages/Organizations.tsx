import { useMemo, useState } from 'react';
import { useNavigate } from 'react-router';
import { Plus } from 'lucide-react';
import { useOrganizations } from '../api/hooks';
import type { Organization } from '../api/types';
import DataTable, { type Column } from '../components/DataTable';
import QueryState, { TableSkeleton } from '../components/QueryState';
import OrganizationForm from '../components/forms/OrganizationForm';
import { useDeleteFlow } from '../components/forms/useDeleteFlow';
import { money } from '../lib/format';

export default function Organizations() {
  const navigate = useNavigate();
  const query = useOrganizations();
  const [editing, setEditing] = useState<Organization | null>(null);
  const [adding, setAdding] = useState(false);
  const { requestDelete, dialog } = useDeleteFlow('organizations', 'organization', 'Organization');

  const columns = useMemo<Column<Organization>[]>(
    () => [
      { id: 'name', header: 'Name', value: (o) => o.name, nameCol: true },
      { id: 'industry', header: 'Industry', value: (o) => o.industry },
      { id: 'website', header: 'Website', value: (o) => o.website },
      { id: 'contacts', header: 'Contacts', value: (o) => o.contact_count, numeric: true },
      { id: 'open_deals', header: 'Open deals', value: (o) => o.open_deal_count, numeric: true },
      {
        id: 'open_value',
        header: 'Open value',
        value: (o) => o.open_value_cents,
        searchText: (o) => `${money(o.open_value_cents)} ${o.open_value_cents / 100}`,
        numeric: true,
        cell: (o) => money(o.open_value_cents),
      },
    ],
    [],
  );

  return (
    <>
      <div className="page-head">
        <h1>
          Organizations
          {query.data ? <span className="count">{query.data.length}</span> : null}
        </h1>
        <div className="tools">
          <button type="button" className="btn btn-primary" onClick={() => setAdding(true)}>
            <Plus size={16} aria-hidden="true" />
            Add organization
          </button>
        </div>
      </div>

      <QueryState query={query} what="organizations" skeleton={<TableSkeleton />}>
        {(rows) => (
          <DataTable
            rows={rows}
            columns={columns}
            rowKey={(o) => o.id}
            rowName={(o) => o.name}
            noun="organization"
            addLabel="Add organization"
            emptyText="No organizations yet. Add the first one."
            onOpen={(o) => navigate(`/organizations/${o.id}`)}
            onEdit={(o) => setEditing(o)}
            onDelete={(o) => requestDelete(o.id, o.name)}
            onAdd={() => setAdding(true)}
          />
        )}
      </QueryState>

      <OrganizationForm open={adding} onClose={() => setAdding(false)} />
      <OrganizationForm open={!!editing} initial={editing} onClose={() => setEditing(null)} />
      {dialog}
    </>
  );
}
