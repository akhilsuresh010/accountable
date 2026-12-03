import { useMemo, useState } from 'react';
import { useNavigate } from 'react-router';
import { Plus } from 'lucide-react';
import { useContacts } from '../api/hooks';
import type { Contact, StatusKey } from '../api/types';
import { StatusBadge, STATUS_LABELS } from '../components/Badge';
import DataTable, { type Column } from '../components/DataTable';
import QueryState, { TableSkeleton } from '../components/QueryState';
import ContactForm from '../components/forms/ContactForm';
import { useDeleteFlow } from '../components/forms/useDeleteFlow';

type StatusFilter = 'all' | StatusKey;

const FILTERS: { key: StatusFilter; label: string }[] = [
  { key: 'all', label: 'All' },
  { key: 'lead', label: 'Lead' },
  { key: 'qualified', label: 'Qualified' },
  { key: 'customer', label: 'Customer' },
];

export function filterContactsByStatus(rows: Contact[], filter: StatusFilter): Contact[] {
  return filter === 'all' ? rows : rows.filter((c) => c.status === filter);
}

export function countContactsByStatus(rows: Contact[]): Record<StatusFilter, number> {
  const counts: Record<StatusFilter, number> = {
    all: rows.length,
    lead: 0,
    qualified: 0,
    customer: 0,
  };
  for (const r of rows) counts[r.status] += 1;
  return counts;
}

export default function Contacts() {
  const navigate = useNavigate();
  const query = useContacts();
  const [statusFilter, setStatusFilter] = useState<StatusFilter>('all');
  const [editing, setEditing] = useState<Contact | null>(null);
  const [adding, setAdding] = useState(false);
  const { requestDelete, dialog } = useDeleteFlow('contacts', 'contact', 'Contact');

  const columns = useMemo<Column<Contact>[]>(
    () => [
      { id: 'name', header: 'Name', value: (c) => c.name, nameCol: true },
      { id: 'organization', header: 'Organization', value: (c) => c.organization_name },
      { id: 'job_title', header: 'Job title', value: (c) => c.job_title },
      { id: 'email', header: 'Email', value: (c) => c.email },
      { id: 'phone', header: 'Phone', value: (c) => c.phone },
      {
        id: 'status',
        header: 'Status',
        value: (c) => STATUS_LABELS[c.status],
        cell: (c) => <StatusBadge status={c.status} />,
      },
    ],
    [],
  );

  return (
    <>
      <div className="page-head">
        <h1>
          Contacts
          {query.data ? <span className="count">{query.data.length}</span> : null}
        </h1>
        <div className="tools">
          <button type="button" className="btn btn-primary" onClick={() => setAdding(true)}>
            <Plus size={16} aria-hidden="true" />
            Add contact
          </button>
        </div>
      </div>

      <QueryState query={query} what="contacts" skeleton={<TableSkeleton />}>
        {(rows) => {
          const counts = countContactsByStatus(rows);
          const visible = filterContactsByStatus(rows, statusFilter);
          return (
            <DataTable
              rows={visible}
              columns={columns}
              rowKey={(c) => c.id}
              rowName={(c) => c.name}
              noun="contact"
              addLabel="Add contact"
              emptyText={
                statusFilter === 'all'
                  ? 'No contacts yet. Add the first one.'
                  : `No ${STATUS_LABELS[statusFilter].toLowerCase()} contacts yet.`
              }
              onOpen={(c) => navigate(`/contacts/${c.id}`)}
              onEdit={(c) => setEditing(c)}
              onDelete={(c) => requestDelete(c.id, c.name)}
              onAdd={() => setAdding(true)}
              toolbarExtra={
                <div className="seg" role="group" aria-label="Status filter">
                  {FILTERS.map((f) => (
                    <button
                      key={f.key}
                      type="button"
                      aria-pressed={statusFilter === f.key}
                      onClick={() => setStatusFilter(f.key)}
                    >
                      {f.label}
                      <span className="n">{counts[f.key]}</span>
                    </button>
                  ))}
                </div>
              }
            />
          );
        }}
      </QueryState>

      <ContactForm open={adding} onClose={() => setAdding(false)} />
      <ContactForm open={!!editing} initial={editing} onClose={() => setEditing(null)} />
      {dialog}
    </>
  );
}
