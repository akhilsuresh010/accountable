"""Request models and validation rules (R-DATA-1 to R-DATA-4, R-DATA-9).

The forms check the same rules. A failed check comes back as a 422 with
`{field, message}` (see errors.py).
"""

from __future__ import annotations

import re
from datetime import date, datetime
from typing import Annotated, Literal

from pydantic import BaseModel, BeforeValidator, Field, field_validator

from . import rules

Stage = Literal["new", "qualified", "proposal", "negotiation", "won", "lost"]
Status = Literal["lead", "qualified", "customer"]
ActivityType = Literal["note", "call", "email"]

EMAIL_RE = re.compile(r"^[^@\s]+@[^@\s]+\.[^@\s.]+$")
WEBSITE_RE = re.compile(r"^(https?://)?([a-z0-9-]+\.)+[a-z]{2,}(:\d+)?(/\S*)?$", re.IGNORECASE)


def _blank_to_none(value):
    if isinstance(value, str):
        value = value.strip()
        return value or None
    return value


OptionalText = Annotated[str | None, BeforeValidator(_blank_to_none)]


def _required_name(value: str) -> str:
    value = value.strip()
    if not value:
        raise ValueError("Enter a name")
    return value


class OrganizationIn(BaseModel):
    name: str
    website: OptionalText = None
    industry: OptionalText = None
    notes: OptionalText = None

    _name = field_validator("name")(_required_name)

    @field_validator("website")
    @classmethod
    def _website(cls, value: str | None) -> str | None:
        if value is not None and not WEBSITE_RE.match(value):
            raise ValueError("Enter a website such as example.com")
        return value


class ContactIn(BaseModel):
    name: str
    email: OptionalText = None
    phone: OptionalText = None
    job_title: OptionalText = None
    organization_id: int | None = None
    status: Status = "lead"

    _name = field_validator("name")(_required_name)

    @field_validator("email")
    @classmethod
    def _email(cls, value: str | None) -> str | None:
        if value is not None and not EMAIL_RE.match(value):
            raise ValueError("Enter an email address such as name@example.com")
        return value


class DealIn(BaseModel):
    name: str
    organization_id: int | None = None
    main_contact_id: int | None = None
    stage: Stage
    value_cents: int = Field(ge=0)
    probability: int | None = Field(default=None, ge=0, le=100)
    close_date: date | None = None

    _name = field_validator("name")(_required_name)


class MoveIn(BaseModel):
    stage: Stage
    before_id: int | None = None
    after_id: int | None = None


def _date_or_datetime(value):
    """A plain date means that day, at the current time of day."""
    if isinstance(value, str) and len(value) == 10:
        value = date.fromisoformat(value)
    if isinstance(value, date) and not isinstance(value, datetime):
        return datetime.combine(value, rules.now().time())
    return value


class ActivityIn(BaseModel):
    type: ActivityType
    description: str
    occurred_at: Annotated[datetime | None, BeforeValidator(_date_or_datetime)] = None
    contact_id: int | None = None
    deal_id: int | None = None
    follow_up_date: date | None = None
    done: bool = False

    @field_validator("description")
    @classmethod
    def _description(cls, value: str) -> str:
        value = value.strip()
        if not value:
            raise ValueError("Enter a description")
        return value


class DoneIn(BaseModel):
    done: bool
