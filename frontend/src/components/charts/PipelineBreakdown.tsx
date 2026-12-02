import { Link } from 'react-router';
import type { StageKey } from '../../api/types';
import { money } from '../../lib/format';
import { STAGE_COLORS, STAGE_LABELS } from '../Badge';

interface StageItem {
  stage: StageKey;
  count: number;
  value_cents: number;
  expected_cents: number;
}

export default function PipelineBreakdown({ stages }: { stages: StageItem[] }) {
  return (
    <section className="panel panel-pad">
      <div className="ttl">
        <h2>Open pipeline</h2>
        <Link to="/pipeline" style={{ fontSize: 13 }}>
          View board
        </Link>
      </div>
      <div className="sub">Share of open value by stage</div>
      <div className="stack-bar">
        {stages.map((s) =>
          s.value_cents > 0 ? (
            <div
              key={s.stage}
              style={{ flex: s.value_cents, background: STAGE_COLORS[s.stage] }}
              title={`${STAGE_LABELS[s.stage]}: ${money(s.value_cents)}`}
            />
          ) : null,
        )}
      </div>
      <div className="legend">
        {stages.map((s) => (
          <div key={s.stage} className="lg">
            <span className="sw" style={{ background: STAGE_COLORS[s.stage] }} />
            <span>
              {STAGE_LABELS[s.stage]} <span className="muted">· {s.count}</span>
            </span>
            <span className="mono">{money(s.value_cents)}</span>
            <span className="mono muted">{money(s.expected_cents)}</span>
          </div>
        ))}
        <div className="lg" style={{ fontSize: 11 }}>
          <span />
          <span />
          <span className="muted" style={{ textAlign: 'right' }}>
            Value
          </span>
          <span className="muted" style={{ textAlign: 'right', minWidth: 84 }}>
            Expected
          </span>
        </div>
      </div>
    </section>
  );
}
