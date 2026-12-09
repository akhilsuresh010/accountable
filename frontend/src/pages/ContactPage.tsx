import { useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router';
import { ArrowLeft, Pencil, Plus, Trash2 } from 'lucide-react';
import { useContact, useDeals, useTimeline } from '../api/hooks';
import { StageBadge, StatusBadge } from '../components/Badge';
import QueryState, { RecordSkeleton } from '../components/QueryState';
import Timeline from '../components/Timeline';
import ContactForm from '../components/forms/ContactForm';
import DealForm from '../components/forms/DealForm';
import { useDeleteFlow } from '../components/forms/useDeleteFlow';
import { money } from '../lib/format';

export default function ContactPage() {
  const { id } = useParams();
  const contactId = Number(id);
  const navigate = useNavigate();

  const contactQuery = useContact(contactId);
  const timelineQuery = useTimeline('contacts', contactId);
  const dealsQuery = useDeals();

  const [editing, setEditing] = useState(false);
  const [addingDeal, setAddingDeal] = useState(false);
  const { requestDelete, dialog } = useDeleteFlow('contacts', 'contact', 'Contact', () =>
    navigate('/contacts'),
  );

  return (
    <>
      <div style={{ marginBottom: 14 }}>
        <Link
          to="/contacts"
          className="small"
          style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}
        >
          <ArrowLeft size={14} aria-hidden="true" />
          Contacts
        </Link>
      </div>

      <QueryState
        query={contactQuery}
        what="contact"
        backTo="/contacts"
        backLabel="Back to contacts"
        skeleton={<RecordSkeleton />}
      >
        {(contact) => {
          const contactDeals = (dealsQuery.data ?? []).filter(
            (d) => d.main_contact_id === contact.id,
          );
          return (
            <>
              <section className="panel record-head">
                <div>
                  <h1>{contact.name}</h1>
                  <div className="facts">
                    <div className="fact">
                      <div className="l">Status</div>
                      <div className="v">
                        <StatusBadge status={contact.status} />
                      </div>
                    </div>
                    <div className="fact">
                      <div className="l">Organization</div>
                      <div className="v">
                        {contact.organization_id && contact.organization_name ? (
                          <Link to={`/organizations/${contact.organization_id}`}>
                            {contact.organization_name}
                          </Link>
                        ) : (
                          <span className="muted">—</span>
                        )}
                      </div>
                    </div>
                    <div className="fact">
                      <div className="l">Job title</div>
                      <div className="v">
                        {contact.job_title || <span className="muted">—</span>}
                      </div>
                    </div>
                    <div className="fact">
                      <div className="l">Email</div>
                      <div className="v">
                        {contact.email ? (
                          <a href={`mailto:${contact.email}`}>{contact.email}</a>
                        ) : (
                          <span className="muted">—</span>
                        )}
                      </div>
                    </div>
                    <div className="fact">
                      <div className="l">Phone</div>
                      <div className="v mono">
                        {contact.phone || <span className="muted">—</span>}
                      </div>
                    </div>
                    <div className="fact">
                      <div className="l">Added by</div>
                      <div className="v">{contact.created_by_name}</div>
                    </div>
                    <div className="fact">
                      <div className="l">Last changed by</div>
                      <div className="v">{contact.updated_by_name}</div>
                    </div>
                  </div>
                </div>
                <div className="actions">
                  <button type="button" className="btn btn-plain" onClick={() => setEditing(true)}>
                    <Pencil size={14} aria-hidden="true" />
                    Edit
                  </button>
                  <button
                    type="button"
                    className="btn btn-plain"
                    onClick={() => requestDelete(contact.id, contact.name)}
                  >
                    <Trash2 size={14} aria-hidden="true" />
                    Delete
                  </button>
                </div>
              </section>

              <div className="two-col">
                <QueryState
                  query={timelineQuery}
                  what="timeline"
                  skeleton={
                    <div className="panel panel-pad">
                      <div className="skeleton" style={{ height: 240 }} />
                    </div>
                  }
                >
                  {(entries) => <Timeline entries={entries} contactId={contact.id} showDeal />}
                </QueryState>

                <div className="stack-24">
                  <section className="panel panel-pad">
                    <h2>Organization</h2>
                    <div style={{ marginTop: 10 }}>
                      {contact.organization_id && contact.organization_name ? (
                        <Link
                          to={`/organizations/${contact.organization_id}`}
                          style={{ fontWeight: 600 }}
                        >
                          {contact.organization_name}
                        </Link>
                      ) : (
                        <p className="muted" style={{ margin: 0 }}>
                          No organization linked.
                        </p>
                      )}
                    </div>
                  </section>

                  <section className="panel panel-pad">
                    <div className="panel-title" style={{ marginBottom: 8 }}>
                      <h2>
                        Deals <span className="muted mono small">· {contactDeals.length}</span>
                      </h2>
                      <button
                        type="button"
                        className="btn btn-plain btn-small"
                        onClick={() => setAddingDeal(true)}
                      >
                        <Plus size={14} aria-hidden="true" />
                        Add deal
                      </button>
                    </div>
                    {contactDeals.length === 0 ? (
                      <p className="muted" style={{ margin: '10px 0 0' }}>
                        No deals with this contact yet.
                      </p>
                    ) : (
                      <ul className="side-list">
                        {contactDeals.map((d) => (
                          <li
                            key={d.id}
                            style={{
                              display: 'flex',
                              alignItems: 'center',
                              justifyContent: 'space-between',
                              gap: 10,
                            }}
                          >
                            <div>
                              <Link to={`/deals/${d.id}`} style={{ fontWeight: 600 }}>
                                {d.name}
                              </Link>
                              <div className="small muted">
                                {d.organization_name || 'No organization'}
                              </div>
                            </div>
                            <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                              <StageBadge stage={d.stage} />
                              <span className="mono">{money(d.value_cents)}</span>
                            </div>
                          </li>
                        ))}
                      </ul>
                    )}
                  </section>
                </div>
              </div>

              <ContactForm open={editing} initial={contact} onClose={() => setEditing(false)} />
              <DealForm
                open={addingDeal}
                initialContactId={contact.id}
                initialOrgId={contact.organization_id}
                onClose={() => setAddingDeal(false)}
              />
            </>
          );
        }}
      </QueryState>
      {dialog}
    </>
  );
}
