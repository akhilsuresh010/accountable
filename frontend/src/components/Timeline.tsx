import { useState } from 'react';
import { Link } from 'react-router';
import * as DropdownMenu from '@radix-ui/react-dropdown-menu';
import { ArrowRight, Check, FileText, Mail, MoreHorizontal, Phone, Plus } from 'lucide-react';
import type { Activity, ActivityType, TimelineEntry } from '../api/types';
import { useDelete, useMarkDone, useMeta } from '../api/hooks';
import { dayHeading, overdueText, shortDate, timeOfDay } from '../lib/format';
import { StageBadge } from './Badge';
import ConfirmDelete from './ConfirmDelete';
import { useToast } from './Toast';
import ActivityForm from './forms/ActivityForm';

export function ActivityIcon({ type }: { type: ActivityType | 'stage_change' }) {
  if (type === 'call') return <Phone size={14} aria-hidden="true" />;
  if (type === 'email') return <Mail size={14} aria-hidden="true" />;
  if (type === 'stage_change') return <ArrowRight size={14} aria-hidden="true" />;
  return <FileText size={14} aria-hidden="true" />;
}

interface TimelineProps {
  entries: TimelineEntry[];
  contactId?: number;
  dealId?: number;
  showDeal?: boolean;
}

export default function Timeline({ entries, contactId, dealId, showDeal = false }: TimelineProps) {
  const metaQuery = useMeta();
  const markDone = useMarkDone();
  const delActivity = useDelete('activities');
  const toast = useToast();

  const [logging, setLogging] = useState(false);
  const [editing, setEditing] = useState<Activity | null>(null);
  const [deleting, setDeleting] = useState<Activity | null>(null);

  const today = metaQuery.data?.today ?? new Date().toISOString().slice(0, 10);

  const groups: { day: string; label: string; items: TimelineEntry[] }[] = [];
  for (const entry of entries) {
    const day = entry.at.slice(0, 10);
    const last = groups[groups.length - 1];
    if (last && last.day === day) {
      last.items.push(entry);
    } else {
      groups.push({ day, label: dayHeading(day, today), items: [entry] });
    }
  }

  async function toggleDone(entry: Activity) {
    try {
      await markDone.mutateAsync({ id: entry.id, done: !entry.done });
      toast(entry.done ? 'Task reopened' : 'Task marked done');
    } catch (err) {
      toast(err instanceof Error ? err.message : "Couldn't update task", 'error');
    }
  }

  async function confirmDelete() {
    if (!deleting) return;
    try {
      await delActivity.mutateAsync(deleting.id);
      toast('Activity deleted');
      setDeleting(null);
    } catch (err) {
      toast(err instanceof Error ? err.message : "Couldn't delete activity", 'error');
    }
  }

  return (
    <section className="panel panel-pad">
      <div className="tl-head">
        <h2>Timeline</h2>
        <button type="button" className="btn btn-primary btn-small" onClick={() => setLogging(true)}>
          <Plus size={14} aria-hidden="true" />
          Log activity
        </button>
      </div>

      {entries.length === 0 ? (
        <div className="empty-state" style={{ padding: '36px 16px' }}>
          <p>No activity yet. Log the first one.</p>
          <button type="button" className="btn btn-primary" onClick={() => setLogging(true)}>
            Log activity
          </button>
        </div>
      ) : (
        groups.map((g) => (
          <div key={g.day}>
            <div className="tl-day">{g.label}</div>
            {g.items.map((entry) => {
              const isStage = entry.kind === 'stage_change';
              const act = !isStage ? (entry as Activity) : null;
              return (
                <div key={`${entry.kind}-${entry.id}`} className={`tl-entry ${isStage ? 'stage' : ''}`}>
                  <span className={`tl-icon ${isStage ? 'stage' : ''}`}>
                    <ActivityIcon type={entry.type} />
                  </span>
                  <div>
                    <div className="text">
                      {isStage && entry.from_stage && entry.to_stage ? (
                        <>
                          Moved from <StageBadge stage={entry.from_stage} /> to <StageBadge stage={entry.to_stage} />
                        </>
                      ) : (
                        entry.description
                      )}
                    </div>
                    <div className="meta">
                      <span className="mono">{timeOfDay(entry.at)}</span>
                      {showDeal && entry.deal_id && entry.deal_name ? (
                        <>
                          <span>·</span>
                          <Link to={`/deals/${entry.deal_id}`}>{entry.deal_name}</Link>
                        </>
                      ) : null}
                    </div>
                    {act && act.follow_up_date ? (
                      <div className="task">
                        {act.done ? (
                          <>
                            <span className="pill">Done · {shortDate(act.follow_up_date)}</span>
                            <button
                              type="button"
                              className="link-btn small"
                              onClick={() => toggleDone(act)}
                            >
                              Reopen
                            </button>
                          </>
                        ) : (
                          <>
                            <span
                              className={`pill ${
                                act.task_status === 'overdue'
                                  ? 'overdue'
                                  : act.task_status === 'today'
                                    ? 'today'
                                    : ''
                              }`}
                            >
                              {act.task_status === 'overdue'
                                ? overdueText(act.follow_up_date, today)
                                : act.task_status === 'today'
                                  ? 'Due today'
                                  : `Due ${shortDate(act.follow_up_date)}`}
                            </span>
                            <button
                              type="button"
                              className="btn btn-plain btn-small"
                              onClick={() => toggleDone(act)}
                            >
                              <Check size={13} aria-hidden="true" />
                              Mark done
                            </button>
                          </>
                        )}
                      </div>
                    ) : null}
                  </div>
                  {act ? (
                    <div>
                      <DropdownMenu.Root>
                        <DropdownMenu.Trigger asChild>
                          <button type="button" className="icon-btn" aria-label={`Actions for ${act.description}`}>
                            <MoreHorizontal size={16} aria-hidden="true" />
                          </button>
                        </DropdownMenu.Trigger>
                        <DropdownMenu.Portal>
                          <DropdownMenu.Content className="menu" align="end" sideOffset={4}>
                            <DropdownMenu.Item className="menu-item" onSelect={() => setEditing(act)}>
                              Edit
                            </DropdownMenu.Item>
                            <DropdownMenu.Item className="menu-item danger" onSelect={() => setDeleting(act)}>
                              Delete
                            </DropdownMenu.Item>
                          </DropdownMenu.Content>
                        </DropdownMenu.Portal>
                      </DropdownMenu.Root>
                    </div>
                  ) : (
                    <div />
                  )}
                </div>
              );
            })}
          </div>
        ))
      )}

      <ActivityForm
        open={logging}
        contactId={contactId ?? null}
        dealId={dealId ?? null}
        onClose={() => setLogging(false)}
      />
      <ActivityForm open={!!editing} initial={editing} onClose={() => setEditing(null)} />
      {deleting ? (
        <ConfirmDelete
          open
          noun="activity"
          name="this activity"
          sentence="This activity will be deleted."
          busy={delActivity.isPending}
          onConfirm={confirmDelete}
          onCancel={() => setDeleting(null)}
        />
      ) : null}
    </section>
  );
}
