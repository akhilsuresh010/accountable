"""The FastAPI app. All routes live under /api."""

from __future__ import annotations

import os
from contextlib import asynccontextmanager

from fastapi import APIRouter, FastAPI

from . import db, errors
from .routes import activities, contacts, dashboard, deals, meta, organizations


def init_database() -> None:
    """Create the tables, and seed a database that didn't exist yet (R-RUN-3)."""
    is_new = not db.db_path().exists()
    db.create_tables()
    if is_new:
        from .seed import seed

        seed()


@asynccontextmanager
async def lifespan(_app: FastAPI):
    init_database()
    yield


app = FastAPI(title="Accountable", lifespan=lifespan)
errors.install(app)
api = APIRouter(prefix="/api")
for module in (organizations, contacts, deals, activities, dashboard, meta):
    api.include_router(module.router)


@api.get("/health")
def health() -> dict:
    return {"status": "ok"}


if os.environ.get("ACCOUNTABLE_TEST_MODE") == "1":
    # Only the end-to-end test server has this: it puts the sample data back
    # before each test.
    @api.post("/test/reset")
    def test_reset() -> dict:
        from .seed import seed

        seed()
        return {"status": "ok"}


app.include_router(api)
