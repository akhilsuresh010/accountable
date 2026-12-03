import { cloneElement, isValidElement, type ReactElement, type ReactNode } from 'react';
import { fireEvent, render, screen, within } from '@testing-library/react';
import { MemoryRouter } from 'react-router';
import DealsWonChart from './DealsWonChart';
import PipelineBreakdown from './PipelineBreakdown';
import RevenueChart, { type MonthPoint } from './RevenueChart';
import SalesFunnel from './SalesFunnel';

vi.mock('recharts', async () => {
  const actual = await vi.importActual<typeof import('recharts')>('recharts');
  return {
    ...actual,
    ResponsiveContainer: ({ children }: { children: ReactNode }) => (
      <div style={{ width: 500, height: 240 }}>
        {isValidElement(children)
          ? cloneElement(children as ReactElement<{ width?: number; height?: number }>, {
              width: 500,
              height: 240,
            })
          : children}
      </div>
    ),
  };
});

const sampleMonths: MonthPoint[] = [
  { month: '2026-10', revenue_cents: 0, deals_won: 0 },
  { month: '2026-11', revenue_cents: 500_000, deals_won: 1 },
  { month: '2026-12', revenue_cents: 1_500_000, deals_won: 2 },
];

describe('RevenueChart', () => {
  it('renders the chart and month detail buttons, and toggles .chart-tip on focus/blur', () => {
    const { container } = render(<RevenueChart months={sampleMonths} />);

    expect(screen.getByRole('img', { name: 'Revenue won by month' })).toBeInTheDocument();
    expect(container.querySelector('svg')).toBeInTheDocument();
    expect(container.querySelector('.chart-tip')).not.toBeInTheDocument();

    const details = screen.getByLabelText('Revenue by month details');
    const buttons = within(details).getAllByRole('button');
    expect(buttons).toHaveLength(3);
    expect(buttons[0]).toHaveAccessibleName('October 2026: $0, 0 deals');
    expect(buttons[1]).toHaveAccessibleName('November 2026: $5,000, 1 deal');
    expect(buttons[2]).toHaveAccessibleName('December 2026: $15,000, 2 deals');

    fireEvent.focus(buttons[1]!);
    const tip = container.querySelector('.chart-tip');
    expect(tip).toBeInTheDocument();
    expect(tip).toHaveTextContent('November 2026');
    expect(tip).toHaveTextContent('$5,000');
    expect(tip).toHaveTextContent('1 deal');

    fireEvent.focus(buttons[2]!);
    expect(container.querySelector('.chart-tip')).toHaveTextContent('December 2026');
    expect(container.querySelector('.chart-tip')).toHaveTextContent('$15,000');
    expect(container.querySelector('.chart-tip')).toHaveTextContent('2 deals');

    fireEvent.blur(buttons[1]!);
    expect(container.querySelector('.chart-tip')).toHaveTextContent('December 2026');

    fireEvent.blur(buttons[2]!);
    expect(container.querySelector('.chart-tip')).not.toBeInTheDocument();
  });
});

describe('DealsWonChart', () => {
  it('renders the chart and toggles .chart-tip on month button focus and blur', () => {
    const { container } = render(<DealsWonChart months={sampleMonths} />);

    expect(screen.getByRole('img', { name: 'Deals won by month' })).toBeInTheDocument();
    expect(container.querySelector('svg')).toBeInTheDocument();
    expect(container.querySelector('.chart-tip')).not.toBeInTheDocument();

    const details = screen.getByLabelText('Deals won by month details');
    const buttons = within(details).getAllByRole('button');
    expect(buttons).toHaveLength(3);
    expect(buttons[1]).toHaveAccessibleName('November 2026: 1 deal won');
    expect(buttons[2]).toHaveAccessibleName('December 2026: 2 deals won');

    fireEvent.focus(buttons[1]!);
    const tip = container.querySelector('.chart-tip');
    expect(tip).toBeInTheDocument();
    expect(tip).toHaveTextContent('November 2026');
    expect(tip).toHaveTextContent('1 deal won');

    fireEvent.focus(buttons[2]!);
    expect(container.querySelector('.chart-tip')).toHaveTextContent('December 2026');
    expect(container.querySelector('.chart-tip')).toHaveTextContent('2 deals won');

    fireEvent.blur(buttons[1]!);
    expect(container.querySelector('.chart-tip')).toHaveTextContent('December 2026');

    fireEvent.blur(buttons[2]!);
    expect(container.querySelector('.chart-tip')).not.toBeInTheDocument();
  });
});

describe('PipelineBreakdown', () => {
  it('renders stage stack segments for non-zero stages, legend rows, and board link', () => {
    const { container } = render(
      <MemoryRouter>
        <PipelineBreakdown
          stages={[
            { stage: 'new', count: 2, value_cents: 1_000_000, expected_cents: 100_000 },
            { stage: 'qualified', count: 0, value_cents: 0, expected_cents: 0 },
            { stage: 'proposal', count: 1, value_cents: 2_500_000, expected_cents: 1_250_000 },
          ]}
        />
      </MemoryRouter>,
    );

    expect(screen.getByRole('heading', { name: 'Open pipeline' })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'View board' })).toHaveAttribute('href', '/pipeline');

    const stackBar = container.querySelector('.stack-bar');
    expect(stackBar?.children).toHaveLength(2);
    expect(screen.getByTitle('New: $10,000')).toBeInTheDocument();
    expect(screen.getByTitle('Proposal: $25,000')).toBeInTheDocument();
    expect(screen.queryByTitle(/Qualified:/)).not.toBeInTheDocument();

    expect(screen.getByText('New')).toBeInTheDocument();
    expect(screen.getByText('· 2')).toBeInTheDocument();
    expect(screen.getByText('$10,000')).toBeInTheDocument();
    expect(screen.getByText('$1,000')).toBeInTheDocument();
    expect(screen.getByText('Qualified')).toBeInTheDocument();
    expect(screen.getByText('$25,000')).toBeInTheDocument();
    expect(screen.getByText('$12,500')).toBeInTheDocument();
    expect(screen.getByText('Value')).toBeInTheDocument();
    expect(screen.getByText('Expected')).toBeInTheDocument();
  });
});

describe('SalesFunnel', () => {
  it('renders stage values, labels, and conversion percentages', () => {
    const { container } = render(
      <SalesFunnel
        funnel={[
          { stage: 'new', value_cents: 10_000_000, count: 10 },
          { stage: 'qualified', value_cents: 5_000_000, count: 5 },
          { stage: 'proposal', value_cents: 2_500_000, count: 3 },
          { stage: 'won', value_cents: 1_000_000, count: 1 },
        ]}
      />,
    );

    expect(screen.getByRole('heading', { name: 'Sales funnel' })).toBeInTheDocument();
    expect(screen.getByText('$100K')).toBeInTheDocument();
    expect(screen.getByText('$50K')).toBeInTheDocument();
    expect(screen.getByText('$25K')).toBeInTheDocument();
    expect(screen.getByText('$10K')).toBeInTheDocument();

    expect(screen.getByText('New')).toBeInTheDocument();
    expect(screen.getByText('Qualified')).toBeInTheDocument();
    expect(screen.getByText('Proposal')).toBeInTheDocument();
    expect(screen.getByText('Won')).toBeInTheDocument();

    const conversions = container.querySelector('.step-conv');
    expect(conversions).toHaveTextContent('50%');
    expect(conversions).toHaveTextContent('40%');
  });

  it('handles zero funnel values without dividing by zero', () => {
    const { container } = render(
      <SalesFunnel
        funnel={[
          { stage: 'new', value_cents: 0, count: 0 },
          { stage: 'qualified', value_cents: 0, count: 0 },
        ]}
      />,
    );

    const bars = container.querySelectorAll('.step .b');
    expect(bars[0]).toHaveStyle({ height: '4px' });
    expect(bars[1]).toHaveStyle({ height: '4px' });
    expect(container.querySelector('.step-conv')).toHaveTextContent('0%');
  });
});
