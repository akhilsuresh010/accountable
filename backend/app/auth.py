"""Authentication, JWT verification, and user identity extraction (R-AUTH-1 to R-AUTH-8)."""

from __future__ import annotations

import os
import time
from dataclasses import dataclass
from typing import Any

import httpx
import jwt
from fastapi import Depends
from fastapi.security import HTTPAuthorizationCredentials, HTTPBearer

from .errors import unauthorized

_JWKS_CACHE_TTL_SECONDS = 300.0
_jwks_cache: dict[str, tuple[float, jwt.PyJWKSet]] = {}
_bearer = HTTPBearer(auto_error=False)
_bearer_dep = Depends(_bearer)


@dataclass(frozen=True)
class CurrentUser:
    id: str
    email: str
    name: str


def is_test_mode() -> bool:
    return os.environ.get("ACCOUNTABLE_TEST_MODE") == "1"


def supabase_config() -> tuple[str, str]:
    """Public Supabase URL and publishable key for runtime auth initialization."""
    url = (os.environ.get("SUPABASE_URL") or "").strip().rstrip("/")
    key = (os.environ.get("SUPABASE_PUBLISHABLE_KEY") or "").strip()
    return url, key


def _test_jwt_secret() -> str:
    return os.environ.get("ACCOUNTABLE_TEST_JWT_SECRET") or "accountable-offline-test-jwt-secret"


def display_name_for(claims: dict[str, Any]) -> str:
    """R-AUTH-5: user_metadata.full_name when present and non-empty, else email local part."""
    metadata = claims.get("user_metadata")
    if isinstance(metadata, dict):
        full_name = metadata.get("full_name")
        if isinstance(full_name, str) and full_name.strip():
            return full_name.strip()
    email = claims.get("email")
    if isinstance(email, str) and email.strip():
        local = email.split("@", 1)[0].strip()
        if local:
            return local
        return email.strip()
    return str(claims.get("sub") or "Team member")


def issue_test_token(
    user_id: str,
    email: str,
    full_name: str | None = None,
    expires_in: int = 3600,
) -> str:
    """Issue a signed JWT for offline tests and E2E runs (ACCOUNTABLE_TEST_MODE=1)."""
    now = int(time.time())
    metadata = {"full_name": full_name.strip()} if full_name and full_name.strip() else {}
    payload = {
        "sub": user_id,
        "email": email,
        "user_metadata": metadata,
        "aud": "authenticated",
        "iat": now,
        "exp": now + expires_in,
    }
    return jwt.encode(payload, _test_jwt_secret(), algorithm="HS256")


def clear_jwks_cache() -> None:
    _jwks_cache.clear()


def _fetch_jwks(jwks_url: str, *, force_refresh: bool = False) -> jwt.PyJWKSet:
    cached = _jwks_cache.get(jwks_url)
    now = time.monotonic()
    if not force_refresh and cached is not None and now - cached[0] < _JWKS_CACHE_TTL_SECONDS:
        return cached[1]
    response = httpx.get(jwks_url, timeout=5.0)
    response.raise_for_status()
    jwk_set = jwt.PyJWKSet.from_dict(response.json())
    _jwks_cache[jwks_url] = (now, jwk_set)
    return jwk_set


def _find_signing_key(jwks_url: str, kid: str | None) -> jwt.PyJWK:
    jwk_set = _fetch_jwks(jwks_url)
    for key in jwk_set.keys:
        if kid is None or key.key_id == kid:
            return key
    refreshed = _fetch_jwks(jwks_url, force_refresh=True)
    for key in refreshed.keys:
        if kid is None or key.key_id == kid:
            return key
    raise jwt.InvalidTokenError("Unknown signing key")


def _decode_supabase_token(token: str) -> dict[str, Any]:
    supabase_url, _ = supabase_config()
    if not supabase_url:
        raise jwt.InvalidTokenError("Supabase URL not configured")

    header = jwt.get_unverified_header(token)
    alg = str(header.get("alg") or "")
    issuer = f"{supabase_url}/auth/v1"

    if alg == "HS256":
        secret = (os.environ.get("SUPABASE_JWT_SECRET") or "").strip()
        if not secret:
            raise jwt.InvalidTokenError("HS256 secret not configured")
        return jwt.decode(token, secret, algorithms=["HS256"], audience="authenticated", issuer=issuer)

    if alg in ("ES256", "ES384", "RS256", "RS384", "EdDSA"):
        jwks_url = f"{issuer}/.well-known/jwks.json"
        signing_key = _find_signing_key(jwks_url, header.get("kid"))
        return jwt.decode(token, signing_key.key, algorithms=[alg], audience="authenticated", issuer=issuer)

    raise jwt.InvalidTokenError(f"Unsupported JWT algorithm: {alg}")


def verify_bearer_token(token: str) -> CurrentUser:
    """Verify a bearer JWT (test secret in test mode, Supabase JWKS/HS256 otherwise)."""
    try:
        if is_test_mode():
            claims = jwt.decode(token, _test_jwt_secret(), algorithms=["HS256"], audience="authenticated")
        else:
            claims = _decode_supabase_token(token)
    except (jwt.PyJWTError, httpx.HTTPError, ValueError) as exc:
        raise unauthorized("Sign in to continue") from exc

    user_id = claims.get("sub")
    if not isinstance(user_id, str) or not user_id.strip():
        raise unauthorized("Sign in to continue")
    email = claims.get("email")
    return CurrentUser(
        id=user_id.strip(),
        email=email.strip() if isinstance(email, str) else "",
        name=display_name_for(claims),
    )


def require_user(credentials: HTTPAuthorizationCredentials | None = _bearer_dep) -> CurrentUser:
    """FastAPI dependency enforcing bearer auth on protected routes."""
    if credentials is None or credentials.scheme.lower() != "bearer" or not credentials.credentials:
        raise unauthorized("Sign in to continue")
    return verify_bearer_token(credentials.credentials)


User = Depends(require_user)
