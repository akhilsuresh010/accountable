import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { act, render, renderHook, screen, waitFor } from '@testing-library/react';
import type { ReactNode } from 'react';
import { ToastProvider, useToast } from '../components/Toast';
import { ApiError, api, get, setAuthTokenProvider, setUnauthorizedHandler } from './client';
import {
  fetchDeleteImpact,
  moveDeal,
  useContact,
  useContacts,
  useDashboard,
  useDeal,
  useDeals,
  useDelete,
  useMarkDone,
  useMeta,
  useOrganization,
  useOrganizationRelated,
  useOrganizations,
  useSave,
  useSaveActivity,
  useSearch,
  useTimeline,
} from './hooks';

function makeClient() {
  return new QueryClient({
    defaultOptions: {
      queries: { retry: false },
      mutations: { retry: false },
    },
  });
}

function createWrapper(qc = makeClient()) {
  return function Wrapper({ children }: { children: ReactNode }) {
    return <QueryClientProvider client={qc}>{children}</QueryClientProvider>;
  };
}

function jsonResponse(body: unknown, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/json' },
  });
}

describe('api client', () => {
  afterEach(() => {
    setAuthTokenProvider(() => null);
    setUnauthorizedHandler(null);
    vi.restoreAllMocks();
  });

  it('sends GET requests without body or Content-Type header and parses JSON', async () => {
    const fetchSpy = vi.spyOn(globalThis, 'fetch').mockResolvedValue(jsonResponse({ ok: true }));

    const result = await get<{ ok: boolean }>('/meta');

    expect(result).toEqual({ ok: true });
    expect(fetchSpy).toHaveBeenCalledWith('/api/meta', {
      method: 'GET',
      headers: undefined,
      body: undefined,
    });
  });

  it('sends JSON body with Content-Type header and handles 204 No Content', async () => {
    const fetchSpy = vi
      .spyOn(globalThis, 'fetch')
      .mockResolvedValue(new Response(null, { status: 204 }));

    const result = await api<void>('DELETE', '/contacts/5');

    expect(result).toBeUndefined();
    expect(fetchSpy).toHaveBeenCalledWith('/api/contacts/5', {
      method: 'DELETE',
      headers: undefined,
      body: undefined,
    });

    fetchSpy.mockResolvedValue(jsonResponse({ id: 1 }, 201));
    const created = await api<{ id: number }>('POST', '/contacts', { name: 'Ada' });
    expect(created).toEqual({ id: 1 });
    expect(fetchSpy).toHaveBeenLastCalledWith('/api/contacts', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ name: 'Ada' }),
    });
  });

  it('throws ApiError with field and errors on 422', async () => {
    vi.spyOn(globalThis, 'fetch').mockResolvedValue(
      jsonResponse(
        {
          message: 'Validation failed',
          field: 'email',
          errors: [{ field: 'email', message: 'Invalid email' }],
        },
        422,
      ),
    );

    await expect(api('POST', '/contacts', { name: 'Ada' })).rejects.toMatchObject({
      name: 'Error',
      status: 422,
      message: 'Validation failed',
      field: 'email',
      errors: [{ field: 'email', message: 'Invalid email' }],
    });

    vi.spyOn(globalThis, 'fetch').mockResolvedValue(
      jsonResponse({ message: 'Duplicate name', field: 'name' }, 422),
    );
    await expect(api('POST', '/organizations', { name: 'Acme' })).rejects.toMatchObject({
      status: 422,
      message: 'Duplicate name',
      field: 'name',
      errors: [],
    });
  });

  it('throws ApiError on 404, 500, and network failure', async () => {
    vi.spyOn(globalThis, 'fetch').mockResolvedValue(new Response('Not found', { status: 404 }));
    await expect(get('/contacts/999')).rejects.toEqual(
      new ApiError(404, 'That record no longer exists.'),
    );

    vi.spyOn(globalThis, 'fetch').mockResolvedValue(new Response('Server error', { status: 500 }));
    await expect(get('/dashboard')).rejects.toEqual(
      new ApiError(500, "Couldn't reach the app. Check it's running, then try again."),
    );

    vi.spyOn(globalThis, 'fetch').mockRejectedValue(new TypeError('Failed to fetch'));
    await expect(get('/meta')).rejects.toEqual(
      new ApiError(0, "Couldn't reach the app. Check it's running, then try again."),
    );
  });

  it('attaches bearer token when present and calls unauthorized handler on 401', async () => {
    setAuthTokenProvider(() => 'tok-123');
    const onUnauthorized = vi.fn();
    setUnauthorizedHandler(onUnauthorized);

    const fetchSpy = vi
      .spyOn(globalThis, 'fetch')
      .mockResolvedValueOnce(jsonResponse({ status: 'ok' }))
      .mockResolvedValueOnce(jsonResponse({ detail: 'Sign in to continue' }, 401));

    await get('/meta');
    expect(fetchSpy).toHaveBeenCalledWith('/api/meta', {
      method: 'GET',
      headers: { Authorization: 'Bearer tok-123' },
      body: undefined,
    });

    await expect(get('/organizations')).rejects.toMatchObject({
      status: 401,
      message: 'Sign in to continue',
    });
    expect(onUnauthorized).toHaveBeenCalledTimes(1);
  });
});

describe('api hooks', () => {
  afterEach(() => {
    setAuthTokenProvider(() => null);
    setUnauthorizedHandler(null);
    vi.restoreAllMocks();
  });

  it('fetches resource collections and detail endpoints', async () => {
    const fetchSpy = vi.spyOn(globalThis, 'fetch').mockImplementation(async (input) => {
      const url = String(input);
      if (url === '/api/meta')
        return jsonResponse({ today: '2026-12-02', stages: [], statuses: [], activity_types: [] });
      if (url === '/api/organizations') return jsonResponse([{ id: 1, name: 'Acme' }]);
      if (url === '/api/contacts') return jsonResponse([{ id: 2, name: 'Ada' }]);
      if (url === '/api/deals') return jsonResponse([{ id: 3, name: 'Big Deal' }]);
      if (url === '/api/dashboard') return jsonResponse({ today: '2026-12-02' });
      if (url === '/api/organizations/1') return jsonResponse({ id: 1, name: 'Acme' });
      if (url === '/api/organizations/1/related') return jsonResponse({ contacts: [], deals: [] });
      if (url === '/api/contacts/2') return jsonResponse({ id: 2, name: 'Ada' });
      if (url === '/api/deals/3') return jsonResponse({ id: 3, name: 'Big Deal' });
      if (url === '/api/contacts/2/timeline') return jsonResponse([{ id: 10, kind: 'activity' }]);
      if (url === '/api/deals/3/timeline') return jsonResponse([{ id: 11, kind: 'stage_change' }]);
      if (url === '/api/contacts/2/delete-impact')
        return jsonResponse({ name: 'Ada', activities: 1, deals: 0 });
      return new Response(null, { status: 404 });
    });

    const wrapper = createWrapper();
    const meta = renderHook(() => useMeta(), { wrapper });
    const orgs = renderHook(() => useOrganizations(), { wrapper });
    const contacts = renderHook(() => useContacts(), { wrapper });
    const deals = renderHook(() => useDeals(), { wrapper });
    const dash = renderHook(() => useDashboard(), { wrapper });
    const org = renderHook(() => useOrganization(1), { wrapper });
    const orgRel = renderHook(() => useOrganizationRelated(1), { wrapper });
    const contact = renderHook(() => useContact(2), { wrapper });
    const deal = renderHook(() => useDeal(3), { wrapper });
    const contactTimeline = renderHook(() => useTimeline('contacts', 2), { wrapper });
    const dealTimeline = renderHook(() => useTimeline('deals', 3), { wrapper });

    await waitFor(() => {
      expect(meta.result.current.data).toMatchObject({ today: '2026-12-02' });
      expect(orgs.result.current.data).toEqual([{ id: 1, name: 'Acme' }]);
      expect(contacts.result.current.data).toEqual([{ id: 2, name: 'Ada' }]);
      expect(deals.result.current.data).toEqual([{ id: 3, name: 'Big Deal' }]);
      expect(dash.result.current.data).toEqual({ today: '2026-12-02' });
      expect(org.result.current.data).toEqual({ id: 1, name: 'Acme' });
      expect(orgRel.result.current.data).toEqual({ contacts: [], deals: [] });
      expect(contact.result.current.data).toEqual({ id: 2, name: 'Ada' });
      expect(deal.result.current.data).toEqual({ id: 3, name: 'Big Deal' });
      expect(contactTimeline.result.current.data).toEqual([{ id: 10, kind: 'activity' }]);
      expect(dealTimeline.result.current.data).toEqual([{ id: 11, kind: 'stage_change' }]);
    });

    const impact = await fetchDeleteImpact('contacts', 2);
    expect(impact).toEqual({ name: 'Ada', activities: 1, deals: 0 });
    expect(fetchSpy).toHaveBeenCalledWith('/api/contacts/2/delete-impact', {
      method: 'GET',
      headers: undefined,
      body: undefined,
    });

    fetchSpy.mockResolvedValueOnce(
      jsonResponse({ organizations: [{ id: 1, name: 'Acme' }], contacts: [], deals: [] }),
    );
    const searchHook = renderHook(() => useSearch(' Acme '), { wrapper });
    await waitFor(() =>
      expect(searchHook.result.current.data).toEqual({
        organizations: [{ id: 1, name: 'Acme' }],
        contacts: [],
        deals: [],
      }),
    );
    expect(fetchSpy).toHaveBeenLastCalledWith('/api/search?q=Acme', {
      method: 'GET',
      headers: undefined,
      body: undefined,
    });
  });

  it('creates and updates records with useSave, useSaveActivity, useMarkDone, and moveDeal', async () => {
    const fetchSpy = vi.spyOn(globalThis, 'fetch').mockResolvedValue(jsonResponse({ id: 10 }));
    const qc = makeClient();
    const invalidateSpy = vi.spyOn(qc, 'invalidateQueries');
    const wrapper = createWrapper(qc);

    const saveOrg = renderHook(() => useSave('organizations'), { wrapper });
    await act(async () => {
      await saveOrg.result.current.mutateAsync({
        body: { name: 'Acme', website: null, industry: null, notes: null },
      });
    });
    expect(fetchSpy).toHaveBeenLastCalledWith('/api/organizations', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ name: 'Acme', website: null, industry: null, notes: null }),
    });

    await act(async () => {
      await saveOrg.result.current.mutateAsync({
        id: 4,
        body: { name: 'Acme Co', website: 'acme.test', industry: 'Tech', notes: 'Note' },
      });
    });
    expect(fetchSpy).toHaveBeenLastCalledWith('/api/organizations/4', {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        name: 'Acme Co',
        website: 'acme.test',
        industry: 'Tech',
        notes: 'Note',
      }),
    });

    const saveActivity = renderHook(() => useSaveActivity(), { wrapper });
    await act(async () => {
      await saveActivity.result.current.mutateAsync({
        body: {
          type: 'note',
          description: 'Met today',
          occurred_at: null,
          contact_id: 2,
          deal_id: null,
          follow_up_date: null,
          done: false,
        },
      });
    });
    expect(fetchSpy).toHaveBeenLastCalledWith('/api/activities', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: expect.any(String),
    });

    await act(async () => {
      await saveActivity.result.current.mutateAsync({
        id: 8,
        body: {
          type: 'call',
          description: 'Follow up',
          occurred_at: '2026-12-01T10:00:00',
          contact_id: 2,
          deal_id: null,
          follow_up_date: '2026-12-05',
          done: true,
        },
      });
    });
    expect(fetchSpy).toHaveBeenLastCalledWith('/api/activities/8', {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: expect.any(String),
    });

    const markDone = renderHook(() => useMarkDone(), { wrapper });
    await act(async () => {
      await markDone.result.current.mutateAsync({ id: 8, done: true });
    });
    expect(fetchSpy).toHaveBeenLastCalledWith('/api/activities/8/done', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ done: true }),
    });

    expect(invalidateSpy).toHaveBeenCalledTimes(5);

    await moveDeal(3, { stage: 'proposal', before_id: 1, after_id: 2 });
    expect(fetchSpy).toHaveBeenLastCalledWith('/api/deals/3/move', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ stage: 'proposal', before_id: 1, after_id: 2 }),
    });
  });

  it('useDelete excludes deleted entity detail query from invalidation except for activities', async () => {
    vi.spyOn(globalThis, 'fetch').mockResolvedValue(new Response(null, { status: 204 }));
    const qc = makeClient();
    qc.setQueryData(['organizations'], [{ id: 5 }]);
    qc.setQueryData(['organizations', 5], { id: 5 });
    qc.setQueryData(['organizations', 6], { id: 6 });
    qc.setQueryData(['activities', 9], { id: 9 });

    const wrapper = createWrapper(qc);
    const delOrg = renderHook(() => useDelete('organizations'), { wrapper });
    await act(async () => {
      await delOrg.result.current.mutateAsync(5);
    });

    expect(qc.getQueryState(['organizations'])?.isInvalidated).toBe(true);
    expect(qc.getQueryState(['organizations', 6])?.isInvalidated).toBe(true);
    expect(qc.getQueryState(['organizations', 5])?.isInvalidated).toBe(false);

    const delAct = renderHook(() => useDelete('activities'), { wrapper });
    await act(async () => {
      await delAct.result.current.mutateAsync(9);
    });
    expect(qc.getQueryState(['activities', 9])?.isInvalidated).toBe(true);
  });
});

describe('Toast', () => {
  afterEach(() => {
    vi.useRealTimers();
  });

  function ToastHarness() {
    const show = useToast();
    return (
      <div>
        <button type="button" onClick={() => show('Saved record')}>
          Show info
        </button>
        <button type="button" onClick={() => show('Delete failed', 'error')}>
          Show error
        </button>
      </div>
    );
  }

  it('shows info and error toasts and auto-dismisses after 4 seconds', () => {
    vi.useFakeTimers();

    render(
      <ToastProvider>
        <ToastHarness />
      </ToastProvider>,
    );

    const status = screen.getByRole('status');
    expect(status).toBeEmptyDOMElement();

    act(() => {
      screen.getByRole('button', { name: 'Show info' }).click();
    });
    const infoToast = screen.getByText('Saved record');
    expect(infoToast).toHaveClass('toast');
    expect(infoToast).not.toHaveClass('error');

    act(() => {
      vi.advanceTimersByTime(2000);
      screen.getByRole('button', { name: 'Show error' }).click();
    });
    const errorToast = screen.getByText('Delete failed');
    expect(errorToast).toHaveClass('toast', 'error');

    act(() => {
      vi.advanceTimersByTime(1999);
    });
    expect(screen.getByText('Saved record')).toBeInTheDocument();

    act(() => {
      vi.advanceTimersByTime(1);
    });
    expect(screen.queryByText('Saved record')).not.toBeInTheDocument();
    expect(screen.getByText('Delete failed')).toBeInTheDocument();

    act(() => {
      vi.advanceTimersByTime(2000);
    });
    expect(screen.queryByText('Delete failed')).not.toBeInTheDocument();
  });

  it('provides a safe no-op default outside ToastProvider', () => {
    const { result } = renderHook(() => useToast());
    expect(() => result.current('Ignored')).not.toThrow();
  });
});
