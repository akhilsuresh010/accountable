import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { useState, type ReactNode } from 'react';
import type { UseFormSetError } from 'react-hook-form';
import { ApiError } from '../../api/client';
import { ToastProvider } from '../Toast';
import Combobox, { type ComboOption } from './Combobox';
import { useDeleteFlow } from './useDeleteFlow';
import { applyApiErrors } from './validation';

function wrapWithProviders(ui: ReactNode) {
  const qc = new QueryClient({
    defaultOptions: {
      queries: { retry: false },
      mutations: { retry: false },
    },
  });
  return render(
    <QueryClientProvider client={qc}>
      <ToastProvider>{ui}</ToastProvider>
    </QueryClientProvider>,
  );
}

describe('applyApiErrors', () => {
  it('sets form errors from 422 errors array and returns null', () => {
    const setError = vi.fn();
    const err = new ApiError(422, 'Validation failed', null, [
      { field: 'name', message: 'Name required' },
      { field: 'email', message: 'Invalid email' },
    ]);

    const formMessage = applyApiErrors<{ name: string; email: string }>(
      err,
      setError as unknown as UseFormSetError<{ name: string; email: string }>,
    );

    expect(formMessage).toBeNull();
    expect(setError).toHaveBeenCalledTimes(2);
    expect(setError).toHaveBeenNthCalledWith(1, 'name', { message: 'Name required' });
    expect(setError).toHaveBeenNthCalledWith(2, 'email', { message: 'Invalid email' });
  });

  it('falls back to single field on 422 when errors array is empty and supports custom mapField', () => {
    const setError = vi.fn();
    const err = new ApiError(422, 'Organization not found', 'org_id', []);

    const formMessage = applyApiErrors<{ organization_id: number }>(
      err,
      setError as unknown as UseFormSetError<{ organization_id: number }>,
      (field) => (field === 'org_id' ? 'organization_id' : null),
    );

    expect(formMessage).toBeNull();
    expect(setError).toHaveBeenCalledWith('organization_id', { message: 'Organization not found' });
  });

  it('returns err.message when 422 has no mappable fields or for non-422 ApiError', () => {
    const setError = vi.fn();

    const unmapped422 = new ApiError(422, 'General validation error', 'unknown_field', []);
    expect(
      applyApiErrors<{ name: string }>(
        unmapped422,
        setError as unknown as UseFormSetError<{ name: string }>,
        () => null,
      ),
    ).toBe('General validation error');

    const empty422 = new ApiError(422, 'Unprocessable', null, []);
    expect(
      applyApiErrors<{ name: string }>(
        empty422,
        setError as unknown as UseFormSetError<{ name: string }>,
      ),
    ).toBe('Unprocessable');

    const serverErr = new ApiError(500, 'Server unavailable');
    expect(
      applyApiErrors<{ name: string }>(
        serverErr,
        setError as unknown as UseFormSetError<{ name: string }>,
      ),
    ).toBe('Server unavailable');

    expect(setError).not.toHaveBeenCalled();
  });

  it('returns generic message for non-ApiError errors', () => {
    const setError = vi.fn();
    expect(
      applyApiErrors<{ name: string }>(
        new Error('Boom'),
        setError as unknown as UseFormSetError<{ name: string }>,
      ),
    ).toBe('Something went wrong. Please try again.');
    expect(
      applyApiErrors<{ name: string }>(
        'unexpected',
        setError as unknown as UseFormSetError<{ name: string }>,
      ),
    ).toBe('Something went wrong. Please try again.');
    expect(setError).not.toHaveBeenCalled();
  });
});

describe('Combobox', () => {
  const options: ComboOption[] = [
    { id: 1, label: 'Acme Corp', hint: 'Software' },
    { id: 2, label: 'Globex', hint: 'Manufacturing' },
    { id: 3, label: 'Initech', hint: null },
  ];

  function ComboboxHarness({
    initial = null,
    onSelectSpy,
  }: {
    initial?: number | null;
    onSelectSpy?: (value: number | null) => void;
  }) {
    const [value, setValue] = useState<number | null>(initial);
    return (
      <Combobox
        id="org-combo"
        label="Organization"
        options={options}
        value={value}
        onChange={(next) => {
          setValue(next);
          onSelectSpy?.(next);
        }}
        placeholder="Select organization"
        noneLabel="None"
      />
    );
  }

  it('opens popover, filters by label and hint, and shows No matches when empty', async () => {
    const user = userEvent.setup();
    render(<ComboboxHarness />);

    const trigger = screen.getByRole('button', { name: 'Select organization' });
    expect(trigger).toHaveAttribute('aria-expanded', 'false');

    await user.click(trigger);
    expect(trigger).toHaveAttribute('aria-expanded', 'true');

    const search = screen.getByLabelText('Search Organization');
    expect(screen.getByRole('listbox', { name: 'Organization' })).toBeInTheDocument();
    expect(screen.getByRole('option', { name: 'None' })).toBeInTheDocument();
    expect(screen.getByRole('option', { name: /Acme Corp/ })).toBeInTheDocument();

    // Filter by hint
    await user.type(search, 'manuf');
    expect(screen.getByRole('option', { name: /Globex/ })).toBeInTheDocument();
    expect(screen.queryByRole('option', { name: /Acme Corp/ })).not.toBeInTheDocument();
    expect(screen.queryByText('No matches')).not.toBeInTheDocument();

    // Filter with no matches
    await user.clear(search);
    await user.type(search, 'zzzz');
    expect(screen.getByText('No matches')).toBeInTheDocument();
    expect(screen.getByRole('option', { name: 'None' })).toBeInTheDocument();
  });

  it('supports ArrowDown, ArrowUp, and Enter keyboard selection', async () => {
    const user = userEvent.setup();
    const onSelect = vi.fn();
    render(<ComboboxHarness onSelectSpy={onSelect} />);

    await user.click(screen.getByRole('button', { name: 'Select organization' }));
    const search = screen.getByLabelText('Search Organization');

    // Options are: 0=None, 1=Acme Corp, 2=Globex, 3=Initech
    await user.keyboard('{ArrowDown}{ArrowDown}{ArrowUp}');
    expect(screen.getByRole('option', { name: /Acme Corp/ })).toHaveClass('hl');

    await user.keyboard('{ArrowDown}');
    expect(screen.getByRole('option', { name: /Globex/ })).toHaveClass('hl');

    await user.keyboard('{Enter}');
    expect(onSelect).toHaveBeenCalledWith(2);
    expect(screen.queryByRole('listbox')).not.toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Globex' })).toHaveAttribute(
      'aria-expanded',
      'false',
    );

    // Re-open, navigate up past 0 (clamped) and press Enter to clear to None
    await user.click(screen.getByRole('button', { name: 'Globex' }));
    expect(search).not.toBeInTheDocument();
    await user.keyboard('{ArrowUp}{Enter}');
    expect(onSelect).toHaveBeenLastCalledWith(null);
    expect(screen.getByRole('button', { name: 'Select organization' })).toBeInTheDocument();
  });

  it('selects an option by click, highlights on hover, and clears to None by click', async () => {
    const user = userEvent.setup();
    const onSelect = vi.fn();
    render(<ComboboxHarness onSelectSpy={onSelect} />);

    await user.click(screen.getByRole('button', { name: 'Select organization' }));
    const initech = screen.getByRole('option', { name: 'Initech' });
    await user.hover(initech);
    expect(initech).toHaveClass('hl');

    await user.click(initech);
    expect(onSelect).toHaveBeenCalledWith(3);
    expect(screen.getByRole('button', { name: 'Initech' })).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'Initech' }));
    await user.click(screen.getByRole('option', { name: 'None' }));
    expect(onSelect).toHaveBeenLastCalledWith(null);
    expect(screen.getByRole('button', { name: 'Select organization' })).toBeInTheDocument();
  });
});

describe('useDeleteFlow', () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  function DeleteHarness({
    onDeleted,
    fallbackName = 'Fallback Corp',
  }: {
    onDeleted?: () => void;
    fallbackName?: string;
  }) {
    const { requestDelete, dialog } = useDeleteFlow(
      'organizations',
      'organization',
      'Organization',
      onDeleted,
    );
    return (
      <div>
        <button type="button" onClick={() => requestDelete(42, fallbackName)}>
          Delete record
        </button>
        {dialog}
      </div>
    );
  }

  it('fetches delete impact, allows cancel, and confirms delete with toast and callback', async () => {
    const user = userEvent.setup();
    const onDeleted = vi.fn();
    const fetchSpy = vi.spyOn(globalThis, 'fetch').mockImplementation(async (input, init) => {
      const url = String(input);
      if (url === '/api/organizations/42/delete-impact') {
        return new Response(JSON.stringify({ name: 'Northwind', contacts: 2, deals: 1 }), {
          status: 200,
          headers: { 'Content-Type': 'application/json' },
        });
      }
      if (url === '/api/organizations/42' && init?.method === 'DELETE') {
        return new Response(null, { status: 204 });
      }
      return new Response(null, { status: 404 });
    });

    wrapWithProviders(<DeleteHarness onDeleted={onDeleted} />);

    // Open and cancel
    await user.click(screen.getByRole('button', { name: 'Delete record' }));
    expect(
      await screen.findByRole('alertdialog', { name: 'Delete Northwind?' }),
    ).toBeInTheDocument();
    expect(
      screen.getByText('Its 2 contacts and 1 deal will be kept, with no organization.'),
    ).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'Cancel' }));
    await waitFor(() => {
      expect(screen.queryByRole('alertdialog')).not.toBeInTheDocument();
    });
    expect(onDeleted).not.toHaveBeenCalled();

    // Open again with empty name -> uses fallbackName, then confirm delete
    fetchSpy.mockImplementation(async (input, init) => {
      const url = String(input);
      if (url === '/api/organizations/42/delete-impact') {
        return new Response(JSON.stringify({ name: '', contacts: 0, deals: 0 }), {
          status: 200,
          headers: { 'Content-Type': 'application/json' },
        });
      }
      if (url === '/api/organizations/42' && init?.method === 'DELETE') {
        return new Response(null, { status: 204 });
      }
      return new Response(null, { status: 404 });
    });

    await user.click(screen.getByRole('button', { name: 'Delete record' }));
    expect(
      await screen.findByRole('alertdialog', { name: 'Delete Fallback Corp?' }),
    ).toBeInTheDocument();
    expect(screen.getByText('Nothing else is linked to it.')).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'Delete organization' }));
    await waitFor(() => {
      expect(screen.queryByRole('alertdialog')).not.toBeInTheDocument();
    });
    expect(screen.getByText('Organization deleted')).toHaveClass('toast');
    expect(onDeleted).toHaveBeenCalledTimes(1);
  });

  it('shows error toasts when fetching impact or deleting fails', async () => {
    const user = userEvent.setup();
    const fetchSpy = vi
      .spyOn(globalThis, 'fetch')
      .mockResolvedValueOnce(new Response(null, { status: 404 }));

    wrapWithProviders(<DeleteHarness />);

    // Impact fetch returns 404 ApiError
    await user.click(screen.getByRole('button', { name: 'Delete record' }));
    expect(await screen.findByText('That record no longer exists.')).toHaveClass('toast', 'error');
    expect(screen.queryByRole('alertdialog')).not.toBeInTheDocument();

    // Impact succeeds, delete fails with 500 ApiError
    fetchSpy.mockImplementation(async (input, init) => {
      const url = String(input);
      if (url === '/api/organizations/42/delete-impact') {
        return new Response(JSON.stringify({ name: 'Acme', contacts: 0, deals: 0 }), {
          status: 200,
          headers: { 'Content-Type': 'application/json' },
        });
      }
      if (url === '/api/organizations/42' && init?.method === 'DELETE') {
        return new Response(null, { status: 500 });
      }
      return new Response(null, { status: 404 });
    });

    await user.click(screen.getByRole('button', { name: 'Delete record' }));
    expect(await screen.findByRole('alertdialog', { name: 'Delete Acme?' })).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'Delete organization' }));
    expect(
      await screen.findByText("Couldn't reach the app. Check it's running, then try again."),
    ).toHaveClass('toast', 'error');
    expect(screen.getByRole('alertdialog')).toBeInTheDocument();
  });
});
