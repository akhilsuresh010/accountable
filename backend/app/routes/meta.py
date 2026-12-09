"""Stages, statuses and activity types, so the frontend doesn't repeat them (R-DATA-6)."""

from fastapi import APIRouter, Depends

from .. import rules
from ..auth import require_user

router = APIRouter(tags=["meta"], dependencies=[Depends(require_user)])


@router.get("/meta")
def meta():
    return {
        "stages": rules.STAGES,
        "statuses": rules.STATUSES,
        "activity_types": rules.ACTIVITY_TYPES,
        "today": rules.today(),
    }
