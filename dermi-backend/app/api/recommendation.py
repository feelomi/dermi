from typing import List
from fastapi import APIRouter, Depends, HTTPException, Request
from sqlalchemy.orm import Session
from app.db.models import AnalysisHistory, User
from app.dependencies import get_current_user, get_db
from app.limiter import limiter
from app.schemas.models import HistoryItem, RecommendationRequest
from app.services.recommender import generate_routine_text, get_safe_ingredients

router = APIRouter()


@router.get("/my-history", response_model=List[HistoryItem])
def my_history(current_user: User = Depends(get_current_user), db: Session = Depends(get_db)) -> list:
    rows = (
        db.query(AnalysisHistory)
        .filter(AnalysisHistory.user_id == current_user.id)
        .order_by(AnalysisHistory.created_at.desc())
        .all()
    )

    return [
        HistoryItem(
            id=r.id,
            created_at=r.created_at.isoformat() + "Z" if r.created_at else "",
            lesion_count=r.lesion_count,
            redness_score=r.redness_score,
            oiliness_score=r.oiliness_score,
            wrinkle_score=r.wrinkle_score,
            routine_text=r.routine_text,
        )
        for r in rows
    ]


@router.post("/recommendation")
@limiter.limit("5/minute")
async def recommendation(request: Request, req: RecommendationRequest, current_user: User = Depends(get_current_user), db: Session = Depends(get_db)) -> dict:
    metrics = req.model_dump()
    safe_ingredients = get_safe_ingredients(**metrics, db=db)

    try:
        routine_text = await generate_routine_text(metrics, safe_ingredients)
    except ValueError as exc:
        raise HTTPException(status_code=500, detail=str(exc))
    except Exception as exc:
        raise HTTPException(status_code=502, detail=f"LLM request failed: {exc}")

    history = AnalysisHistory(
        user_id=current_user.id,
        lesion_count=metrics["lesion_count"],
        redness_score=metrics["redness_score"],
        oiliness_score=metrics["oiliness_score"],
        wrinkle_score=metrics["wrinkle_score"],
        routine_text=routine_text,
    )
    
    db.add(history)
    db.commit()

    return {
        "status": "success",
        "routine_text": routine_text,
        "used_ingredients": [i["name"] for i in safe_ingredients],
    }
