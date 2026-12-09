"""Public auth configuration and offline test login routes (R-AUTH-2, R-AUTH-8)."""

from __future__ import annotations

import os

from fastapi import APIRouter
from pydantic import BaseModel

from .. import auth
from ..errors import not_found, unauthorized

router = APIRouter(tags=["auth"])


class TestLoginIn(BaseModel):
    email: str
    password: str
    full_name: str | None = None
    user_id: str | None = None


def _expected_test_password() -> str:
    return os.environ.get("ACCOUNTABLE_TEST_PASSWORD") or "test-password"


@router.get("/auth/config")
def auth_config() -> dict:
    """Public runtime configuration so built assets never require build-time env vars."""
    test_mode = auth.is_test_mode()
    if test_mode:
        return {"supabase_url": "", "supabase_publishable_key": "", "test_mode": True}
    supabase_url, publishable_key = auth.supabase_config()
    return {
        "supabase_url": supabase_url,
        "supabase_publishable_key": publishable_key,
        "test_mode": False,
    }


if auth.is_test_mode():

    @router.post("/test/login")
    def test_login(body: TestLoginIn) -> dict:
        """Issue an offline test token for automated tests when ACCOUNTABLE_TEST_MODE=1."""
        if not auth.is_test_mode():
            raise not_found("Endpoint")
        email = body.email.strip().lower()
        if not email or "@" not in email or body.password != _expected_test_password():
            raise unauthorized("Invalid email or password.")
        user_id = (body.user_id or f"test-{email}").strip()
        full_name = body.full_name.strip() if body.full_name and body.full_name.strip() else None
        token = auth.issue_test_token(user_id=user_id, email=email, full_name=full_name)
        return {
            "access_token": token,
            "token_type": "bearer",
            "user": {
                "id": user_id,
                "email": email,
                "full_name": full_name,
            },
        }
