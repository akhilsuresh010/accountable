import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import type { ReactNode } from 'react';
import ActivityForm from './ActivityForm';
import ContactForm from './ContactForm';
import DealForm from './DealForm';
import OrganizationForm from './OrganizationForm';

function wrap(ui: ReactNode) {
  const qc = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  return render(<QueryClientProvider client={qc}>{ui}</QueryClientProvider>);
}

describe('forms (R-DATA-7, R-DATA-9, R-ACT-1)', () => {
  it('shows required and format errors next to organization fields', async () => {
    wrap(<OrganizationForm open onClose={vi.fn()} />);
    await userEvent.click(screen.getByRole('button', { name: 'Save organization' }));
    expect(screen.getByText('Enter a name')).toBeInTheDocument();

    await userEvent.type(screen.getByLabelText('Name'), 'Acme');
    await userEvent.type(screen.getByLabelText('Website'), 'not a website');
    await userEvent.click(screen.getByRole('button', { name: 'Save organization' }));
    expect(screen.getByText('Enter a website such as example.com')).toBeInTheDocument();
  });

  it('validates contact name and email', async () => {
    wrap(<ContactForm open onClose={vi.fn()} />);
    await userEvent.type(screen.getByLabelText('Email'), 'bad-email');
    await userEvent.click(screen.getByRole('button', { name: 'Save contact' }));
    expect(screen.getByText('Enter a name')).toBeInTheDocument();
    expect(screen.getByText('Enter an email address such as name@example.com')).toBeInTheDocument();
  });

  it('fills in usual probability when stage changes and validates deal fields', async () => {
    wrap(<DealForm open onClose={vi.fn()} />);
    const prob = screen.getByLabelText('Probability') as HTMLInputElement;
    expect(prob.value).toBe('10');

    await userEvent.selectOptions(screen.getByLabelText('Stage'), 'proposal');
    expect(prob.value).toBe('50');

    await userEvent.type(screen.getByLabelText('Value'), '-5');
    await userEvent.clear(prob);
    await userEvent.type(prob, '150');
    await userEvent.click(screen.getByRole('button', { name: 'Save deal' }));
    expect(screen.getByText('Enter a name')).toBeInTheDocument();
    expect(screen.getByText('Enter a value of 0 or more')).toBeInTheDocument();
    expect(screen.getByText('Enter a probability from 0 to 100')).toBeInTheDocument();
  });

  it('shows Done checkbox on activity form only when follow-up date is set', async () => {
    wrap(<ActivityForm open contactId={1} onClose={vi.fn()} />);
    expect(screen.queryByLabelText('Done')).not.toBeInTheDocument();

    await userEvent.type(screen.getByLabelText('Follow-up date'), '2026-12-10');
    expect(screen.getByLabelText('Done')).toBeInTheDocument();
  });

  it('preserves original occurred_at timestamp when editing an activity', async () => {
    const fetchSpy = vi.spyOn(globalThis, 'fetch').mockResolvedValue(
      new Response(JSON.stringify({ id: 7 }), {
        status: 200,
        headers: { 'Content-Type': 'application/json' },
      }),
    );
    wrap(
      <ActivityForm
        open
        initial={{
          kind: 'activity',
          id: 7,
          at: '2026-11-28T09:15:30',
          type: 'call',
          description: 'Initial call',
          occurred_at: '2026-11-28T09:15:30',
          contact_id: 1,
          contact_name: 'Priya Shah',
          deal_id: null,
          deal_name: null,
          follow_up_date: null,
          done: false,
          task_status: null,
          from_stage: null,
          to_stage: null,
          created_by_name: 'Sample data',
          updated_by_name: 'Sample data',
          author_name: 'Sample data',
        }}
        onClose={vi.fn()}
      />,
    );
    const desc = screen.getByLabelText('Description');
    await userEvent.clear(desc);
    await userEvent.type(desc, 'Updated call');
    await userEvent.click(screen.getByRole('button', { name: 'Save activity' }));

    const putCall = fetchSpy.mock.calls.find(
      ([url, init]) => String(url).includes('/api/activities/7') && init?.method === 'PUT',
    );
    expect(putCall).toBeTruthy();
    const sent = JSON.parse(String(putCall![1]!.body));
    expect(sent.occurred_at).toBe('2026-11-28T09:15:30');
    fetchSpy.mockRestore();
  });
});
