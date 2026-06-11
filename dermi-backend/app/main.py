from contextlib import asynccontextmanager
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from slowapi import _rate_limit_exceeded_handler
from slowapi.errors import RateLimitExceeded
from app.api import analysis, auth, recommendation
from app.config import settings
from app.db.seed import init_db
from app.limiter import limiter
from app.services.inference import create_onnx_session
from app.services.vision import create_face_detector


@asynccontextmanager
async def lifespan(app: FastAPI):
    init_db()
    
    app.state.onnx_session = create_onnx_session()
    app.state.face_detector = create_face_detector()
    
    yield


app = FastAPI(title=settings.app_title, description=settings.app_description, version="1.0.0", lifespan=lifespan)
app.state.limiter = limiter

app.add_exception_handler(RateLimitExceeded, _rate_limit_exceeded_handler)

app.add_middleware(CORSMiddleware, allow_origins=settings.cors_origins, allow_methods=["GET", "POST"], allow_headers=["*"])
app.include_router(auth.router)
app.include_router(analysis.router)
app.include_router(recommendation.router)
