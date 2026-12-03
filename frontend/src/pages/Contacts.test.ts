import type { Contact } from '../api/types';
import { countContactsByStatus, filterContactsByStatus } from './Contacts';

const sample: Contact[] = [
  {
    id: 1,
    name: 'A',
    email: null,
    phone: null,
    job_title: null,
    organization_id: null,
    organization_name: null,
    status: 'lead',
  },
  {
    id: 2,
    name: 'B',
    email: null,
    phone: null,
    job_title: null,
    organization_id: null,
    organization_name: null,
    status: 'lead',
  },
  {
    id: 3,
    name: 'C',
    email: null,
    phone: null,
    job_title: null,
    organization_id: null,
    organization_name: null,
    status: 'qualified',
  },
  {
    id: 4,
    name: 'D',
    email: null,
    phone: null,
    job_title: null,
    organization_id: null,
    organization_name: null,
    status: 'customer',
  },
];

describe('contact status filter (R-TBL-7)', () => {
  it('counts each status and filters rows', () => {
    expect(countContactsByStatus(sample)).toEqual({ all: 4, lead: 2, qualified: 1, customer: 1 });
    expect(filterContactsByStatus(sample, 'all')).toHaveLength(4);
    expect(filterContactsByStatus(sample, 'lead').map((c) => c.id)).toEqual([1, 2]);
    expect(filterContactsByStatus(sample, 'qualified').map((c) => c.id)).toEqual([3]);
    expect(filterContactsByStatus(sample, 'customer').map((c) => c.id)).toEqual([4]);
  });
});
