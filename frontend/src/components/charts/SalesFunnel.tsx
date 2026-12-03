import type { StageKey } from '../../api/types';
import { shortMoney } from '../../lib/format';
import { STAGE_COLORS, STAGE_LABELS } from '../Badge';

interface FunnelItem {
  stage: StageKey;
  value_cents: number;
  count: number;
}

export default function SalesFunnel({ funnel }: { funnel: FunnelItem[] }) {
  const max = funnel[0]?.value_cents ?? 0;

  return (
    <section className="panel panel-pad">
      <h2>Sales funnel</h2>
      <div className="sub">Value of deals that reached each stage</div>
      <div className="steps">
        {funnel.map((f) => {
          const height = max > 0 ? Math.max(4, Math.round((f.value_cents / max) * 145)) : 4;
          return (
            <div key={f.stage} className="step">
              <span className="v">{shortMoney(f.value_cents)}</span>
              <div className="b" style={{ height, background: STAGE_COLORS[f.stage] }} />
            </div>
          );
        })}
      </div>
      <div className="step-lbl">
        {funnel.map((f) => (
          <span key={f.stage}>{STAGE_LABELS[f.stage]}</span>
        ))}
      </div>
      <div className="step-conv">
        {funnel.map((f, idx) => {
          if (idx === 0) return <span key={f.stage} />;
          const prev = funnel[idx - 1]!;
          const pct =
            prev.value_cents > 0 ? Math.round((f.value_cents / prev.value_cents) * 100) : 0;
          return <span key={f.stage}>{pct}%</span>;
        })}
      </div>
    </section>
  );
}
