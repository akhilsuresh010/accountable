import { useState } from 'react';
import { Link } from 'react-router';
import { Check } from 'lucide-react';
import type { Task } from '../api/types';
import { useMarkDone } from '../api/hooks';
import { dueLabel } from '../lib/format';
import { ActivityIcon } from './Timeline';
import { useToast } from './Toast';

interface FollowUpsPanelProps {
  dueNow: Task[];
  comingUp: Task[];
  today: string;
}

export default function FollowUpsPanel({ dueNow, comingUp, today }: FollowUpsPanelProps) {
  const [view, setView] = useState<'due_now' | 'coming_up'>('due_now');
  const markDone = useMarkDone();
  const toast = useToast();

  const items = view === 'due_now' ? dueNow : comingUp;

  async function handleDone(task: Task) {
    try {
      await markDone.mutateAsync({ id: task.id, done: true });
      toast('Task marked done');
    } catch (err) {
      toast(err instanceof Error ? err.message : "Couldn't mark task done", 'error');
    }
  }

  return (
    <section className="panel panel-pad">
      <div className="ttl" style={{ marginBottom: 8 }}>
        <h2>Follow-ups</h2>
        <div className="seg" role="group" aria-label="Follow-up view">
          <button
            type="button"
            aria-pressed={view === 'due_now'}
            onClick={() => setView('due_now')}
          >
            Due now · <span className="mono">{dueNow.length}</span>
          </button>
          <button
            type="button"
            aria-pressed={view === 'coming_up'}
            onClick={() => setView('coming_up')}
          >
            Coming up · <span className="mono">{comingUp.length}</span>
          </button>
        </div>
      </div>

      {items.length === 0 ? (
        <p className="muted" style={{ margin: '18px 0 6px' }}>
          {view === 'due_now' ? 'Nothing due right now.' : 'Nothing coming up in the next 14 days.'}
        </p>
      ) : (
        <div>
          {items.map((t) => {
            const href = t.deal_id ? `/deals/${t.deal_id}` : `/contacts/${t.contact_id}`;
            const label = t.deal_name || t.contact_name || 'Record';
            const pillCls =
              t.status === 'overdue' ? 'overdue' : t.status === 'today' ? 'today' : '';
            return (
              <div key={t.id} className="fu">
                <button
                  type="button"
                  className="chk-btn"
                  role="checkbox"
                  aria-checked="false"
                  aria-label={`Mark ${t.description} done`}
                  title="Mark done"
                  onClick={() => handleDone(t)}
                >
                  <Check size={12} aria-hidden="true" style={{ opacity: 0.35 }} />
                </button>
                <div>
                  <div className="t">{t.description}</div>
                  <div className="r">
                    <ActivityIcon type={t.type} />
                    <Link to={href}>{label}</Link>
                  </div>
                </div>
                {t.follow_up_date ? (
                  <span className={`pill ${pillCls}`}>{dueLabel(t.follow_up_date, today)}</span>
                ) : null}
              </div>
            );
          })}
        </div>
      )}
    </section>
  );
}
