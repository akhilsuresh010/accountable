import { useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router';
import { ArrowLeft, Pencil, Plus, Trash2 } from 'lucide-react';
import { useOrganization, useOrganizationRelated } from '../api/hooks';
import { CloseDate, StageBadge, StatusBadge } from '../components/Badge';
import QueryState, { RecordSkeleton } from '../components/QueryState';
import ContactForm from '../components/forms/ContactForm';
import DealForm from '../components/forms/DealForm';
import OrganizationForm from '../components/forms/OrganizationForm';
import { useDeleteFlow } from '../components/forms/useDeleteFlow';
import { money } from '../lib/format';

function websiteHref(site: string): string {
  return /^https?:\/\//i.test(site) ? site : `https://${site}`;
}

export default function OrganizationPage() {
  const { id } = useParams();
  const orgId = Number(id);
  const navigate = useNavigate();
  const orgQuery = useOrganization(orgId);
  const relatedQuery = useOrganizationRelated(orgId);

  const [editing, setEditing] = useState(false);
  const [addingContact, setAddingContact] = useState(false);
  const [addingDeal, setAddingDeal] = useState(false);
  const { requestDelete, dialog } = useDeleteFlow(
    'organizations',
    'organization',
    'Organization',
    () => navigate('/organizations'),
  );

  return (
    <>
      <div style={{ marginBottom: 14 }}>
        <Link
          to="/organizations"
          className="small"
          style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}
        >
          <ArrowLeft size={14} aria-hidden="true" />
          Organizations
        </Link>
      </div>

      <QueryState
        query={orgQuery}
        what="organization"
        backTo="/organizations"
        backLabel="Back to organizations"
        skeleton={<RecordSkeleton />}
      >
        {(org) => (
          <>
            <section className="panel record-head">
              <div>
                <h1>{org.name}</h1>
                <div className="facts">
                  <div className="fact">
                    <div className="l">Industry</div>
                    <div className="v">{org.industry || <span className="muted">—</span>}</div>
                  </div>
                  <div className="fact">
                    <div className="l">Website</div>
                    <div className="v">
                      {org.website ? (
                        <a href={websiteHref(org.website)} target="_blank" rel="noreferrer">
                          {org.website}
                        </a>
                      ) : (
                        <span className="muted">—</span>
                      )}
                    </div>
                  </div>
                  <div className="fact">
                    <div className="l">Contacts</div>
                    <div className="v mono">{org.contact_count}</div>
                  </div>
                  <div className="fact">
                    <div className="l">Open deals</div>
                    <div className="v mono">{org.open_deal_count}</div>
                  </div>
                  <div className="fact">
                    <div className="l">Open value</div>
                    <div className="v mono">{money(org.open_value_cents)}</div>
                  </div>
                  <div className="fact">
                    <div className="l">Added by</div>
                    <div className="v">{org.created_by_name}</div>
                  </div>
                  <div className="fact">
                    <div className="l">Last changed by</div>
                    <div className="v">{org.updated_by_name}</div>
                  </div>
                </div>
                {org.notes ? (
                  <p className="muted" style={{ margin: '14px 0 0', maxWidth: 680 }}>
                    {org.notes}
                  </p>
                ) : null}
              </div>
              <div className="actions">
                <button type="button" className="btn btn-plain" onClick={() => setEditing(true)}>
                  <Pencil size={14} aria-hidden="true" />
                  Edit
                </button>
                <button
                  type="button"
                  className="btn btn-plain"
                  onClick={() => requestDelete(org.id, org.name)}
                >
                  <Trash2 size={14} aria-hidden="true" />
                  Delete
                </button>
              </div>
            </section>

            <QueryState
              query={relatedQuery}
              what="organization records"
              skeleton={
                <div className="two-col even">
                  <div className="panel panel-pad">
                    <div className="skeleton" style={{ height: 180 }} />
                  </div>
                  <div className="panel panel-pad">
                    <div className="skeleton" style={{ height: 180 }} />
                  </div>
                </div>
              }
            >
              {({ contacts, deals }) => (
                <div className="two-col even">
                  <section className="panel panel-pad">
                    <div className="panel-title" style={{ marginBottom: 12 }}>
                      <h2>
                        Contacts <span className="muted mono small">· {contacts.length}</span>
                      </h2>
                      <button
                        type="button"
                        className="btn btn-plain btn-small"
                        onClick={() => setAddingContact(true)}
                      >
                        <Plus size={14} aria-hidden="true" />
                        Add contact
                      </button>
                    </div>
                    {contacts.length === 0 ? (
                      <p className="muted">No contacts linked to this organization yet.</p>
                    ) : (
                      <table className="compact">
                        <tbody>
                          {contacts.map((c) => (
                            <tr key={c.id}>
                              <td>
                                <Link to={`/contacts/${c.id}`} style={{ fontWeight: 600 }}>
                                  {c.name}
                                </Link>
                              </td>
                              <td className="muted">{c.job_title || '—'}</td>
                              <td style={{ textAlign: 'right' }}>
                                <StatusBadge status={c.status} />
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    )}
                  </section>

                  <section className="panel panel-pad">
                    <div className="panel-title" style={{ marginBottom: 12 }}>
                      <h2>
                        Deals <span className="muted mono small">· {deals.length}</span>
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
                    {deals.length === 0 ? (
                      <p className="muted">No deals linked to this organization yet.</p>
                    ) : (
                      <table className="compact">
                        <tbody>
                          {deals.map((d) => (
                            <tr key={d.id}>
                              <td>
                                <Link to={`/deals/${d.id}`} style={{ fontWeight: 600 }}>
                                  {d.name}
                                </Link>
                              </td>
                              <td>
                                <StageBadge stage={d.stage} />
                              </td>
                              <td className="num">{money(d.value_cents)}</td>
                              <td className="num">
                                <CloseDate date={d.close_date} late={d.is_late} />
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    )}
                  </section>
                </div>
              )}
            </QueryState>

            <OrganizationForm open={editing} initial={org} onClose={() => setEditing(false)} />
            <ContactForm
              open={addingContact}
              initialOrgId={org.id}
              onClose={() => setAddingContact(false)}
            />
            <DealForm
              open={addingDeal}
              initialOrgId={org.id}
              onClose={() => setAddingDeal(false)}
            />
          </>
        )}
      </QueryState>
      {dialog}
    </>
  );
}
