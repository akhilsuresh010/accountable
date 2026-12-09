"""API router registry."""

from . import activities, auth, contacts, dashboard, deals, meta, organizations, search

ALL_ROUTERS = (
    auth.router,
    organizations.router,
    contacts.router,
    deals.router,
    activities.router,
    dashboard.router,
    meta.router,
    search.router,
)
