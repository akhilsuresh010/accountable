import { useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router';
import { ArrowLeft, Pencil, Trash2 } from 'lucide-react';
import { useDeal, useTimeline } from '../api/hooks';
import { CloseDate, StageBadge } from '../components/Badge';
import QueryState, { RecordSkeleton } from '../components/QueryState';
import Timeline from '../components/Timeline';
import DealForm from '../components/forms/DealForm';
import { useDeleteFlow } from '../components/forms/useDeleteFlow';
import { money, percent } from '../lib/format';

export default function DealPage() {
  const { id } = useParams();
  const dealId = Number(id);
  const navigate = useNavigate();

  const dealQuery = useDeal(dealId);
  const timelineQuery = useTimeline('deals', dealId);

  const [editing, setEditing] = useState(false);
  const { requestDelete, dialog } = useDeleteFlow('deals', 'deal', 'Deal', () =>
    navigate('/deals'),
  );

  return (
    <>
      <div style={{ marginBottom: 14 }}>
        <Link
          to="/deals"
          className="small"
          style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}
        >
          <ArrowLeft size={14} aria-hidden="true" />
          Deals
        </Link>
      </div>

      <QueryState
        query={dealQuery}
        what="deal"
        backTo="/deals"
        backLabel="Back to deals"
        skeleton={<RecordSkeleton />}
      >
        {(deal) => (
          <>
            <section className="panel record-head">
              <div>
                <h1>{deal.name}</h1>
                <div className="facts">
                  <div className="fact">
                    <div className="l">Stage</div>
                    <div className="v">
                      <StageBadge stage={deal.stage} />
                    </div>
                  </div>
                  <div className="fact">
                    <div className="l">Value</div>
                    <div className="v mono">{money(deal.value_cents)}</div>
                  </div>
                  <div className="fact">
                    <div className="l">Probability</div>
                    <div className="v mono">{percent(deal.probability)}</div>
                  </div>
                  <div className="fact">
                    <div className="l">Expected value</div>
                    <div className="v mono">{money(deal.expected_value_cents)}</div>
                  </div>
                  <div className="fact">
                    <div className="l">Close date</div>
                    <div className="v">
                      <CloseDate date={deal.close_date} late={deal.is_late} />
                    </div>
                  </div>
                  <div className="fact">
                    <div className="l">Added by</div>
                    <div className="v">{deal.created_by_name}</div>
                  </div>
                  <div className="fact">
                    <div className="l">Last changed by</div>
                    <div className="v">{deal.updated_by_name}</div>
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
                  onClick={() => requestDelete(deal.id, deal.name)}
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
                {(entries) => <Timeline entries={entries} dealId={deal.id} />}
              </QueryState>

              <div className="stack-24">
                <section className="panel panel-pad">
                  <h2>Organization</h2>
                  <div style={{ marginTop: 10 }}>
                    {deal.organization_id && deal.organization_name ? (
                      <Link
                        to={`/organizations/${deal.organization_id}`}
                        style={{ fontWeight: 600 }}
                      >
                        {deal.organization_name}
                      </Link>
                    ) : (
                      <p className="muted" style={{ margin: 0 }}>
                        No organization linked.
                      </p>
                    )}
                  </div>
                </section>

                <section className="panel panel-pad">
                  <h2>Main contact</h2>
                  <div style={{ marginTop: 10 }}>
                    {deal.main_contact_id && deal.main_contact_name ? (
                      <Link to={`/contacts/${deal.main_contact_id}`} style={{ fontWeight: 600 }}>
                        {deal.main_contact_name}
                      </Link>
                    ) : (
                      <p className="muted" style={{ margin: 0 }}>
                        No main contact linked.
                      </p>
                    )}
                  </div>
                </section>
              </div>
            </div>

            <DealForm open={editing} initial={deal} onClose={() => setEditing(false)} />
          </>
        )}
      </QueryState>
      {dialog}
    </>
  );
}
