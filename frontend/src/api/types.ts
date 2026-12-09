// Shapes of the backend's JSON (spec 2.4). Money is in cents, dates are ISO strings.
export type StageKey = 'new' | 'qualified' | 'proposal' | 'negotiation' | 'won' | 'lost';
export type StatusKey = 'lead' | 'qualified' | 'customer';
export type ActivityType = 'note' | 'call' | 'email';
export type TaskStatus = 'overdue' | 'today' | 'upcoming' | null;

export interface Stage {
  key: StageKey;
  name: string;
  probability: number;
  open: boolean;
}
export interface Meta {
  stages: Stage[];
  statuses: { key: StatusKey; name: string }[];
  activity_types: { key: ActivityType; name: string }[];
  today: string;
}

export interface AuthConfig {
  supabase_url: string;
  supabase_publishable_key: string;
  test_mode: boolean;
}

export interface AuthUser {
  id: string;
  email: string;
  name: string;
  initials: string;
}

export interface SearchHit {
  id: number;
  name: string;
}

export interface SearchResults {
  organizations: SearchHit[];
  contacts: SearchHit[];
  deals: SearchHit[];
}

export interface Organization {
  id: number;
  name: string;
  website: string | null;
  industry: string | null;
  notes: string | null;
  contact_count: number;
  open_deal_count: number;
  open_value_cents: number;
  created_by_name: string;
  updated_by_name: string;
}

export interface Contact {
  id: number;
  name: string;
  email: string | null;
  phone: string | null;
  job_title: string | null;
  organization_id: number | null;
  organization_name: string | null;
  status: StatusKey;
  created_by_name: string;
  updated_by_name: string;
}

export interface Deal {
  id: number;
  name: string;
  organization_id: number | null;
  organization_name: string | null;
  main_contact_id: number | null;
  main_contact_name: string | null;
  stage: StageKey;
  value_cents: number;
  probability: number;
  close_date: string | null;
  position: number;
  expected_value_cents: number;
  is_late: boolean;
  created_by_name: string;
  updated_by_name: string;
}

export interface TimelineEntry {
  kind: 'activity' | 'stage_change';
  id: number;
  at: string;
  type: ActivityType | 'stage_change';
  description: string;
  occurred_at: string;
  contact_id: number | null;
  contact_name: string | null;
  deal_id: number | null;
  deal_name: string | null;
  follow_up_date: string | null;
  done: boolean;
  task_status: TaskStatus;
  from_stage: StageKey | null;
  to_stage: StageKey | null;
  created_by_name: string;
  updated_by_name: string;
  changed_by_name?: string | null;
  author_name: string;
}

export type Activity = TimelineEntry & { kind: 'activity'; type: ActivityType };
export type Task = Activity & { status: TaskStatus };

export interface Dashboard {
  today: string;
  headline: {
    open_value_cents: number;
    open_count: number;
    expected_cents: number;
    won_this_month_cents: number;
    won_this_month_count: number;
    won_today_count: number;
    overdue_count: number;
    due_now_count: number;
    late_deal_count: number;
  };
  months: { month: string; revenue_cents: number; deals_won: number }[];
  stages: { stage: StageKey; count: number; value_cents: number; expected_cents: number }[];
  funnel: { stage: StageKey; value_cents: number; count: number }[];
  recent: TimelineEntry[];
  follow_ups: { due_now: Task[]; coming_up: Task[] };
}

export interface OrganizationIn {
  name: string;
  website: string | null;
  industry: string | null;
  notes: string | null;
}
export interface ContactIn {
  name: string;
  email: string | null;
  phone: string | null;
  job_title: string | null;
  organization_id: number | null;
  status: StatusKey;
}
export interface DealIn {
  name: string;
  organization_id: number | null;
  main_contact_id: number | null;
  stage: StageKey;
  value_cents: number;
  probability: number | null;
  close_date: string | null;
}
export interface ActivityIn {
  type: ActivityType;
  description: string;
  occurred_at: string | null;
  contact_id: number | null;
  deal_id: number | null;
  follow_up_date: string | null;
  done: boolean;
}

export type Kind = 'organizations' | 'contacts' | 'deals';
export interface DeleteImpact {
  name: string;
  contacts?: number;
  deals?: number;
  activities?: number;
  stage_changes?: number;
}
