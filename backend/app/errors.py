"""Error responses: 404 for a missing record, 422 with {field, message} for bad input."""

from __future__ import annotations

from fastapi import FastAPI, HTTPException, Request
from fastapi.exceptions import RequestValidationError
from fastapi.responses import JSONResponse


class FieldError(Exception):
    """A validation failure found by a route, such as a link to a record that doesn't exist."""

    def __init__(self, field: str, message: str):
        self.field = field
        self.message = message


def not_found(kind: str) -> HTTPException:
    return HTTPException(status_code=404, detail=f"{kind} not found")


def _message(error: dict) -> str:
    if error["type"] == "missing":
        return "This field is required"
    return error["msg"].removeprefix("Value error, ")


def install(app: FastAPI) -> None:
    @app.exception_handler(RequestValidationError)
    async def _validation(_request: Request, exc: RequestValidationError):
        errors = [
            {
                "field": next((str(p) for p in e["loc"] if p not in ("body", "path", "query")), ""),
                "message": _message(e),
            }
            for e in exc.errors()
        ]
        first = errors[0] if errors else {"field": "", "message": "Invalid request"}
        return JSONResponse(status_code=422, content={**first, "errors": errors})

    @app.exception_handler(FieldError)
    async def _field(_request: Request, exc: FieldError):
        error = {"field": exc.field, "message": exc.message}
        return JSONResponse(status_code=422, content={**error, "errors": [error]})
