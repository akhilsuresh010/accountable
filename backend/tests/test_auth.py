"""Auth, JWT verification, 401 enforcement, /auth/config, and /test/login (R-AUTH-1 to R-AUTH-8)."""

from __future__ import annotations

import json
import time

import jwt
import pytest
from cryptography.hazmat.primitives.asymmetric import rsa
from fastapi.testclient import TestClient
from jwt.algorithms import RSAAlgorithm

from app import auth
from app.main import app


@pytest.mark.parametrize(
    "method, path",
    [
        ("GET", "/api/organizations"),
        ("POST", "/api/organizations"),
        ("GET", "/api/contacts"),
        ("POST", "/api/contacts"),
        ("GET", "/api/deals"),
        ("POST", "/api/deals"),
        ("POST", "/api/activities"),
        ("GET", "/api/dashboard"),
        ("GET", "/api/meta"),
        ("GET", "/api/search?q=acme"),
    ],
)
def test_protected_endpoints_require_auth(anon_client, method, path):  # R-AUTH-2
    r = anon_client.request(method, path)
    assert r.status_code == 401


def test_invalid_and_expired_tokens_return_401(anon_client):
    bad = anon_client.get("/api/organizations", headers={"Authorization": "Bearer not-a-jwt"})
    assert bad.status_code == 401

    expired = auth.issue_test_token("u1", "alex@example.com", expires_in=-10)
    exp_resp = anon_client.get("/api/organizations", headers={"Authorization": f"Bearer {expired}"})
    assert exp_resp.status_code == 401


def test_public_health_and_auth_config_hide_secrets(anon_client, monkeypatch):
    monkeypatch.setenv("DATABASE_URL", "postgresql+psycopg://user:secret@host/db")
    monkeypatch.setenv("SUPABASE_JWT_SECRET", "top-secret-jwt-key")
    monkeypatch.delenv("ACCOUNTABLE_TEST_MODE", raising=False)
    monkeypatch.setenv("SUPABASE_URL", "https://demo.supabase.co/")
    monkeypatch.setenv("SUPABASE_PUBLISHABLE_KEY", "sb_publishable_demo")

    health = anon_client.get("/api/health")
    assert health.status_code == 200
    assert health.json() == {"status": "ok"}

    cfg = anon_client.get("/api/auth/config")
    assert cfg.status_code == 200
    body = cfg.json()
    assert body == {
        "supabase_url": "https://demo.supabase.co",
        "supabase_publishable_key": "sb_publishable_demo",
        "test_mode": False,
    }
    serialized = json.dumps(body)
    assert "secret" not in serialized
    assert "DATABASE_URL" not in serialized


def test_test_login_enabled_in_test_mode_and_unavailable_otherwise(anon_client, monkeypatch):  # R-AUTH-8
    bad = anon_client.post("/api/test/login", json={"email": "alex@example.com", "password": "wrong"})
    assert bad.status_code == 401

    ok = anon_client.post(
        "/api/test/login",
        json={"email": "alex@example.com", "password": "test-password", "full_name": "Alex Rivera"},
    )
    assert ok.status_code == 200
    token = ok.json()["access_token"]
    r = anon_client.get("/api/meta", headers={"Authorization": f"Bearer {token}"})
    assert r.status_code == 200

    monkeypatch.delenv("ACCOUNTABLE_TEST_MODE", raising=False)
    disabled = anon_client.post("/api/test/login", json={"email": "alex@example.com", "password": "test-password"})
    assert disabled.status_code == 404


def test_display_name_extraction():  # R-AUTH-5
    assert auth.display_name_for({"email": "alex@example.com", "user_metadata": {"full_name": "Alex Rivera"}}) == (
        "Alex Rivera"
    )
    assert auth.display_name_for({"email": "alex@example.com", "user_metadata": {"full_name": "  "}}) == "alex"
    assert auth.display_name_for({"email": "sam.lee@example.com"}) == "sam.lee"
    assert auth.display_name_for({"sub": "user-123"}) == "user-123"


def test_supabase_hs256_and_jwks_verification(engine, monkeypatch):  # R-AUTH-3
    monkeypatch.delenv("ACCOUNTABLE_TEST_MODE", raising=False)
    monkeypatch.setenv("SUPABASE_URL", "https://proj.supabase.co")
    monkeypatch.setenv("SUPABASE_JWT_SECRET", "unit-test-hs256-secret-value-at-least-32-bytes")

    now = int(time.time())
    hs_token = jwt.encode(
        {
            "sub": "supa-hs-1",
            "email": "priya@example.com",
            "user_metadata": {"full_name": "Priya Shah"},
            "aud": "authenticated",
            "iss": "https://proj.supabase.co/auth/v1",
            "iat": now,
            "exp": now + 300,
        },
        "unit-test-hs256-secret-value-at-least-32-bytes",
        algorithm="HS256",
    )

    with TestClient(app) as c:
        resp = c.get("/api/meta", headers={"Authorization": f"Bearer {hs_token}"})
        assert resp.status_code == 200

    private_key = rsa.generate_private_key(public_exponent=65537, key_size=2048)
    jwk_dict = json.loads(RSAAlgorithm.to_jwk(private_key.public_key()))
    jwk_dict["kid"] = "key-1"
    jwk_dict["use"] = "sig"
    jwk_dict["alg"] = "RS256"

    calls = []

    class FakeResp:
        def raise_for_status(self):
            return None

        def json(self):
            return {"keys": [jwk_dict]}

    def fake_get(url, timeout=5.0):
        calls.append(url)
        return FakeResp()

    monkeypatch.setattr(auth.httpx, "get", fake_get)
    rs_token = jwt.encode(
        {
            "sub": "supa-rs-1",
            "email": "liam@example.com",
            "aud": "authenticated",
            "iss": "https://proj.supabase.co/auth/v1",
            "iat": now,
            "exp": now + 300,
        },
        private_key,
        algorithm="RS256",
        headers={"kid": "key-1"},
    )

    with TestClient(app) as c:
        first = c.get("/api/meta", headers={"Authorization": f"Bearer {rs_token}"})
        second = c.get("/api/meta", headers={"Authorization": f"Bearer {rs_token}"})
        assert first.status_code == 200
        assert second.status_code == 200
        assert len(calls) == 1  # JWKS cached in memory

    user = auth.verify_bearer_token(rs_token)
    assert user == auth.CurrentUser(id="supa-rs-1", email="liam@example.com", name="liam")
