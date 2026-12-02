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
});
