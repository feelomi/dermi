from sqlalchemy import Boolean, Column, DateTime, Float, ForeignKey, Integer, String
from sqlalchemy.orm import DeclarativeBase
from sqlalchemy.sql import func


class Base(DeclarativeBase):
    pass


class User(Base):
    __tablename__ = "users"

    id = Column(Integer, primary_key=True, index=True)
    email = Column(String, nullable=False, unique=True, index=True)
    hashed_password = Column(String, nullable=False)
    created_at = Column(DateTime(timezone=True), server_default=func.now())


class AnalysisHistory(Base):
    __tablename__ = "analysis_history"

    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey("users.id"), nullable=False)
    created_at = Column(DateTime(timezone=True), server_default=func.now())
    lesion_count = Column(Float, nullable=False)
    redness_score = Column(Float, nullable=False)
    oiliness_score = Column(Float, nullable=False)
    wrinkle_score = Column(Float, nullable=False)
    routine_text = Column(String, nullable=False)


class Ingredient(Base):
    __tablename__ = "ingredients"

    id = Column(Integer, primary_key=True, index=True)
    name = Column(String, nullable=False, unique=True)
    category = Column(String, nullable=False)
    targets_acne = Column(Boolean, default=False, nullable=False)
    targets_redness = Column(Boolean, default=False, nullable=False)
    targets_oiliness = Column(Boolean, default=False, nullable=False)
    targets_wrinkles = Column(Boolean, default=False, nullable=False)
    max_redness_allowed = Column(Float, nullable=False)
    acne_reason     = Column(String, nullable=True)
    redness_reason  = Column(String, nullable=True)
    oiliness_reason = Column(String, nullable=True)
    wrinkles_reason = Column(String, nullable=True)
