# Accountable — Product Specification

## Problem

A small business keeps track of its customers and sales in spreadsheets, inboxes and people's heads. Nobody can see at a glance which companies we deal with, who our contacts are, what's in the sales pipeline, what happened last with a customer or what needs doing next.

## Product overview

Accountable is a shared web sales CRM for a small team (the foundation of a broader business management system). Team members sign in to work together on the same customers and pipeline, with attribution on every record and a global search box in the top bar:

- **Sign-in and team sharing**: email/password sign-in via Supabase Auth, shared organizations, contacts, deals, and activities stored in Postgres on Supabase, attribution showing who added and last changed each record, and a user menu with theme (`Light`, `Dark`, `System`) and sign-out.
- **Dashboard**, the landing page: sales performance at a glance, rolling 12-month revenue and deals-won charts, open pipeline breakdown, sales funnel, follow-up tasks (due now and coming up), and recent activity.
- **Pipeline**: deals as draggable cards arranged by stage, with instant column and board totals, card filtering, inline "Add deal", and folded Won and Lost columns.
- **Deals**: searchable, sortable table of potential sales with stage, value, probability and close date (with late deals marked), plus individual deal record pages and timelines.
- **Contacts**: searchable, sortable table of people (leads, qualified contacts and customers) with a status filter, plus individual contact pages showing their organization, deals and combined timeline.
- **Organizations**: searchable, sortable table of companies, plus individual organization pages listing their contacts and deals.
- **Global search**: live top-bar search dropdown grouped by Organizations, Contacts, and Deals.

This document is the authoritative summary and index for Accountable as it stands today. Read this first, then read only the area files in `docs/specs/` that the current change touches. The technical stack is in `docs/TECH_STACK.md`. Visual design follows the brand guidelines (`.agents/skills/brand/SKILL.md` / `.claude/skills/brand/SKILL.md`), guided by mockup B ([`docs/mockups/b-dashboard.html`](mockups/b-dashboard.html) and [`docs/mockups/b-pipeline.html`](mockups/b-pipeline.html)); where the spec and a mockup differ, the spec wins.

## Area specs

| Area | File | Covers |
|------|------|--------|
| Auth & Users | [`docs/specs/auth.md`](specs/auth.md) | `R-AUTH-1`..`8`, sign-in, user menu, attribution (`created_by`, `updated_by`), JWT verification, `/auth/config` |
| Dashboard | [`docs/specs/dashboard.md`](specs/dashboard.md) | `R-DASH-1`..`7`, `GET /dashboard`, hero/charts/follow-ups/recent activity layout |
| Pipeline | [`docs/specs/pipeline.md`](specs/pipeline.md) | `R-PIPE-1`..`9`, card positioning/renumbering, `POST /deals/{id}/move`, board layout |
| Deals | [`docs/specs/deals.md`](specs/deals.md) | `R-DATA-3`, `R-DATA-5`..`8`, `R-DEL-5`, `R-TBL-8`, `R-REC-3`, `deals` & `stage_changes` schema, `/deals` API |
| Contacts | [`docs/specs/contacts.md`](specs/contacts.md) | `R-DATA-2`, `R-DEL-4`, `R-TBL-7`, `R-REC-2`, `contacts` schema, `/contacts` API |
| Organizations | [`docs/specs/organizations.md`](specs/organizations.md) | `R-DATA-1`, `R-DEL-3`, `R-REC-1`, `organizations` schema, `/organizations` API |
| Activities | [`docs/specs/activities.md`](specs/activities.md) | `R-DATA-4`, `R-DEL-6`, `R-REC-4`..`5`, `R-ACT-1`..`4`, timelines, `activities` schema, `/activities` API |
| Design & UI | [`docs/specs/design.md`](specs/design.md) | Brand tokens, UI writing, app shell (global search, user menu), shared table/record/dialog/validation rules (`R-DATA-9`, `R-DEL-1`..`2`, `R-TBL-1`..`6`, `R-REC-6`, `R-SEARCH-1`..`3`), states, `R-Q-1`..`7` |
| Architecture | [`docs/specs/architecture.md`](specs/architecture.md) | Running (`R-RUN-1`..`7`), sample data (`R-SEED-1`..`7`), out of scope, Postgres/Supabase + Render architecture, repo layout, libraries, DB conventions, shared API (`GET /search`) |
| Testing | [`docs/specs/testing.md`](specs/testing.md) | Quality commands, test layers (offline SQLite + test auth), ≥80% coverage, test counts |
