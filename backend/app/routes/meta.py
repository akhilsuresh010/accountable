"""Stages, statuses and activity types, so the frontend doesn't repeat them (R-DATA-6)."""

from fastapi import APIRouter

from .. import rules

router = APIRouter(tags=["meta"])


@router.get("/meta")
def meta():
    return {
        "stages": rules.STAGES,
        "statuses": rules.STATUSES,
        "activity_types": rules.ACTIVITY_TYPES,
        "today": rules.today(),
    }
