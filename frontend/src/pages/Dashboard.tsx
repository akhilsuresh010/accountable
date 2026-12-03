import { useDashboard } from '../api/hooks';
import FollowUpsPanel from '../components/FollowUpsPanel';
import QueryState from '../components/QueryState';
import RecentActivityPanel from '../components/RecentActivityPanel';
import DealsWonChart from '../components/charts/DealsWonChart';
import PipelineBreakdown from '../components/charts/PipelineBreakdown';
import RevenueChart from '../components/charts/RevenueChart';
import SalesFunnel from '../components/charts/SalesFunnel';
import { heroSummary } from '../lib/dashboard';
import { longDate, money, plural } from '../lib/format';

function DashboardSkeleton() {
  return (
    <div className="stack-24" aria-busy="true" aria-label="Loading">
      <div className="panel panel-pad">
        <div className="skeleton" style={{ height: 280 }} />
      </div>
      <div className="grid3">
        <div className="panel panel-pad">
          <div className="skeleton" style={{ height: 220 }} />
        </div>
        <div className="panel panel-pad">
          <div className="skeleton" style={{ height: 220 }} />
        </div>
        <div className="panel panel-pad">
          <div className="skeleton" style={{ height: 220 }} />
        </div>
      </div>
      <div className="grid2">
        <div className="panel panel-pad">
          <div className="skeleton" style={{ height: 220 }} />
        </div>
        <div className="panel panel-pad">
          <div className="skeleton" style={{ height: 220 }} />
        </div>
      </div>
    </div>
  );
}

export default function Dashboard() {
  const query = useDashboard();

  return (
    <>
      <h1 className="visually-hidden">Dashboard</h1>
      <QueryState query={query} what="dashboard" skeleton={<DashboardSkeleton />}>
        {(data) => {
          const h = data.headline;
          const summary = heroSummary(h.won_today_count, h.due_now_count);
          const totalRev12m = data.months.reduce((sum, m) => sum + m.revenue_cents, 0);
          const totalDeals12m = data.months.reduce((sum, m) => sum + m.deals_won, 0);

          return (
            <>
              <section className="panel hero">
                <div className="hero-l">
                  <div className="date">{longDate(data.today)}</div>
                  <div className="say">
                    {summary.before}
                    <em>{summary.emphasis}</em>
                    {summary.after}
                  </div>
                  <div className="hero-figs">
                    <div className="hf">
                      <div className="l">Open pipeline</div>
                      <div className="v">{money(h.open_value_cents)}</div>
                      <div className="c">{plural(h.open_count, 'open deal')}</div>
                    </div>
                    <div className="hf">
                      <div className="l">Expected revenue</div>
                      <div className="v">{money(h.expected_cents)}</div>
                      <div className="c">value × probability of close</div>
                    </div>
                    <div className="hf">
                      <div className="l">Won this month</div>
                      <div className="v">{money(h.won_this_month_cents)}</div>
                      <div className="c">{plural(h.won_this_month_count, 'deal')}</div>
                    </div>
                    <div className="hf">
                      <div className="l">Overdue follow-ups</div>
                      <div className={`v ${h.overdue_count > 0 ? 'alert' : ''}`}>
                        {h.overdue_count}
                      </div>
                      <div className="c">{plural(h.late_deal_count, 'deal')} running late</div>
                    </div>
                  </div>
                </div>

                <div className="hero-r">
                  <div className="ttl" style={{ marginBottom: 10 }}>
                    <div>
                      <h2>Revenue won</h2>
                      <div className="sub">By month, last 12 months, in US dollars</div>
                    </div>
                    <div style={{ textAlign: 'right' }}>
                      <div className="big mono">{money(totalRev12m)}</div>
                      <div className="sub">won in the last 12 months</div>
                    </div>
                  </div>
                  <RevenueChart months={data.months} />
                </div>
              </section>

              <section className="grid3">
                <section className="panel panel-pad">
                  <div className="ttl">
                    <h2>Deals won</h2>
                    <span className="mono">{plural(totalDeals12m, 'deal')}</span>
                  </div>
                  <div className="sub" style={{ marginBottom: 12 }}>
                    Number of deals by month
                  </div>
                  <DealsWonChart months={data.months} />
                </section>

                <PipelineBreakdown stages={data.stages} />
                <SalesFunnel funnel={data.funnel} />
              </section>

              <section className="grid2">
                <FollowUpsPanel
                  dueNow={data.follow_ups.due_now}
                  comingUp={data.follow_ups.coming_up}
                  today={data.today}
                />
                <RecentActivityPanel entries={data.recent} today={data.today} />
              </section>
            </>
          );
        }}
      </QueryState>
    </>
  );
}
