import { Link } from 'react-router';
import type { TimelineEntry } from '../api/types';
import { dayHeading, timeOfDay } from '../lib/format';
import { StageBadge } from './Badge';
import { ActivityIcon } from './Timeline';

interface RecentActivityPanelProps {
  entries: TimelineEntry[];
  today: string;
}

export default function RecentActivityPanel({ entries, today }: RecentActivityPanelProps) {
  return (
    <section className="panel panel-pad">
      <h2>Recent activity</h2>
      {entries.length === 0 ? (
        <p className="muted" style={{ margin: '14px 0 0' }}>
          No recent activity yet.
        </p>
      ) : (
        <div className="feed">
          {entries.map((entry) => {
            const isStage = entry.kind === 'stage_change';
            const href = entry.deal_id
              ? `/deals/${entry.deal_id}`
              : `/contacts/${entry.contact_id}`;
            const recordName = entry.deal_name || entry.contact_name || 'Record';
            return (
              <div key={`${entry.kind}-${entry.id}`} className="feed-entry">
                <span className={`i ${isStage ? 'stage' : ''}`}>
                  <ActivityIcon type={entry.type} />
                </span>
                <div>
                  <div style={{ lineHeight: '20px' }}>
                    {isStage && entry.from_stage && entry.to_stage ? (
                      <>
                        Moved from <StageBadge stage={entry.from_stage} /> to{' '}
                        <StageBadge stage={entry.to_stage} />
                      </>
                    ) : (
                      entry.description
                    )}
                  </div>
                  <div className="m">
                    <Link to={href}>{recordName}</Link>
                    <span> · </span>
                    <span className="mono">
                      {dayHeading(entry.at.slice(0, 10), today)} {timeOfDay(entry.at)}
                    </span>
                    {entry.author_name ? (
                      <>
                        <span> · </span>
                        <span>{entry.author_name}</span>
                      </>
                    ) : null}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </section>
  );
}
