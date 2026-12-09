// Query hooks for each resource. After any change, every query is fetched
// again, so all figures come from the server (R-DASH-7).
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { api, get } from './client';
import type {
  Activity,
  ActivityIn,
  Contact,
  ContactIn,
  Dashboard,
  Deal,
  DealIn,
  DeleteImpact,
  Kind,
  Meta,
  Organization,
  OrganizationIn,
  SearchResults,
  StageKey,
  TimelineEntry,
} from './types';

export const useMeta = () =>
  useQuery({ queryKey: ['meta'], queryFn: () => get<Meta>('/meta'), staleTime: Infinity });
export const useOrganizations = () =>
  useQuery({ queryKey: ['organizations'], queryFn: () => get<Organization[]>('/organizations') });
export const useContacts = () =>
  useQuery({ queryKey: ['contacts'], queryFn: () => get<Contact[]>('/contacts') });
export const useDeals = () =>
  useQuery({ queryKey: ['deals'], queryFn: () => get<Deal[]>('/deals') });
export const useDashboard = () =>
  useQuery({ queryKey: ['dashboard'], queryFn: () => get<Dashboard>('/dashboard') });
export const useSearch = (query: string) => {
  const trimmed = query.trim();
  return useQuery({
    queryKey: ['search', trimmed],
    queryFn: () => get<SearchResults>(`/search?q=${encodeURIComponent(trimmed)}`),
    enabled: trimmed.length > 0,
  });
};

export const useOrganization = (id: number) =>
  useQuery({
    queryKey: ['organizations', id],
    queryFn: () => get<Organization>(`/organizations/${id}`),
  });
export const useOrganizationRelated = (id: number) =>
  useQuery({
    queryKey: ['organizations', id, 'related'],
    queryFn: () => get<{ contacts: Contact[]; deals: Deal[] }>(`/organizations/${id}/related`),
  });
export const useContact = (id: number) =>
  useQuery({ queryKey: ['contacts', id], queryFn: () => get<Contact>(`/contacts/${id}`) });
export const useDeal = (id: number) =>
  useQuery({ queryKey: ['deals', id], queryFn: () => get<Deal>(`/deals/${id}`) });
export const useTimeline = (kind: 'contacts' | 'deals', id: number) =>
  useQuery({
    queryKey: [kind, id, 'timeline'],
    queryFn: () => get<TimelineEntry[]>(`/${kind}/${id}/timeline`),
  });

export const fetchDeleteImpact = (kind: Kind, id: number) =>
  get<DeleteImpact>(`/${kind}/${id}/delete-impact`);

function useChange<V, R>(fn: (v: V) => Promise<R>) {
  const qc = useQueryClient();
  return useMutation({ mutationFn: fn, onSuccess: () => qc.invalidateQueries() });
}

type Saveable = {
  organizations: [OrganizationIn, Organization];
  contacts: [ContactIn, Contact];
  deals: [DealIn, Deal];
};

export function useSave<K extends Kind>(kind: K) {
  return useChange(({ id, body }: { id?: number; body: Saveable[K][0] }) =>
    id
      ? api<Saveable[K][1]>('PUT', `/${kind}/${id}`, body)
      : api<Saveable[K][1]>('POST', `/${kind}`, body),
  );
}

export function useDelete(kind: Kind | 'activities') {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: number) => api<void>('DELETE', `/${kind}/${id}`),
    onSuccess: (_data, id) =>
      qc.invalidateQueries({
        predicate: (q) =>
          !(kind !== 'activities' && q.queryKey[0] === kind && q.queryKey[1] === id),
      }),
  });
}

export const useSaveActivity = () =>
  useChange(({ id, body }: { id?: number; body: ActivityIn }) =>
    id
      ? api<Activity>('PUT', `/activities/${id}`, body)
      : api<Activity>('POST', '/activities', body),
  );

export const useMarkDone = () =>
  useChange(({ id, done }: { id: number; done: boolean }) =>
    api<Activity>('POST', `/activities/${id}/done`, { done }),
  );

export interface MoveBody {
  stage: StageKey;
  before_id: number | null;
  after_id: number | null;
}
export const moveDeal = (id: number, body: MoveBody) =>
  api<Deal>('POST', `/deals/${id}/move`, body);
