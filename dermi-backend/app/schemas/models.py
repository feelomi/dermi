from pydantic import BaseModel, EmailStr


class RegisterRequest(BaseModel):
    email: EmailStr
    password: str


class HistoryItem(BaseModel):
    id: int
    created_at: str
    lesion_count: float
    redness_score: float
    oiliness_score: float
    wrinkle_score: float
    routine_text: str

    model_config = {"from_attributes": True}


class RecommendationRequest(BaseModel):
    lesion_count: float
    redness_score: float
    oiliness_score: float
    wrinkle_score: float
