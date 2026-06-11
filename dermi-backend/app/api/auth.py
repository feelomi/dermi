from fastapi import APIRouter, Depends, HTTPException, Request, status
from fastapi.security import OAuth2PasswordRequestForm
from sqlalchemy.orm import Session
from app.db.models import User
from app.dependencies import get_db
from app.limiter import limiter
from app.schemas.models import RegisterRequest
from app.security import create_access_token, hash_password, verify_password

router = APIRouter()


@router.post("/register", status_code=status.HTTP_201_CREATED)
@limiter.limit("5/minute")
def register(request: Request, req: RegisterRequest, db: Session = Depends(get_db)) -> dict:
    if db.query(User).filter(User.email == req.email).first():
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Цей email вже зареєстровано.")

    user = User(email=req.email, hashed_password=hash_password(req.password))

    db.add(user)
    db.commit()
    return {"message": "registered"}


@router.post("/token")
@limiter.limit("10/minute")
def login(request: Request, form_data: OAuth2PasswordRequestForm = Depends(), db: Session = Depends(get_db)) -> dict:
    user = db.query(User).filter(User.email == form_data.username).first()
    
    if not user or not verify_password(form_data.password, user.hashed_password):
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="Невірний email або пароль.", headers={"WWW-Authenticate": "Bearer"})

    token = create_access_token(data={"sub": user.email})
    return {"access_token": token, "token_type": "bearer"}
