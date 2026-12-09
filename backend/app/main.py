"""The FastAPI app. All API routes live under /api."""

from __future__ import annotations

from contextlib import asynccontextmanager

from fastapi import APIRouter, FastAPI, HTTPException
from fastapi.responses import FileResponse
from sqlalchemy import inspect

from . import auth, db, errors, migrations
from .errors import not_found
from .routes import ALL_ROUTERS


def init_database() -> None:
    """Run startup migrations and seed sample data when starting with an empty database (R-RUN-3)."""
    engine = db.get_engine()
    is_new = not inspect(engine).has_table("organizations")
    migrations.migrate(engine)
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
for router in ALL_ROUTERS:
    api.include_router(router)


@api.get("/health")
def health() -> dict:
    return {"status": "ok"}


if auth.is_test_mode():

    @api.post("/test/reset")
    def test_reset() -> dict:
        if not auth.is_test_mode():
            raise not_found("Endpoint")
        from .seed import seed

        seed()
        return {"status": "ok"}


app.include_router(api)

_DIST_DIR = (db.REPO_ROOT / "frontend" / "dist").resolve()
if _DIST_DIR.is_dir():

    @app.get("/{full_path:path}", include_in_schema=False)
    def spa_fallback(full_path: str):
        if full_path == "api" or full_path.startswith("api/"):
            raise HTTPException(status_code=404, detail="Not found")
        candidate = (_DIST_DIR / full_path).resolve()
        if full_path and candidate.is_file() and candidate.is_relative_to(_DIST_DIR):
            return FileResponse(candidate)
        return FileResponse(_DIST_DIR / "index.html")
