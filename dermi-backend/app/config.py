from pathlib import Path
from typing import Optional
from pydantic import field_validator
from pydantic_settings import BaseSettings, SettingsConfigDict

BASE_DIR = Path(__file__).resolve().parent.parent


class Settings(BaseSettings):
    model_config = SettingsConfigDict(env_file=BASE_DIR / ".env", env_file_encoding="utf-8", extra="ignore")

    secret_key: str = "change-me-in-production"
    jwt_algorithm: str = "HS256"
    access_token_expire_minutes: int = 60 * 24 * 90
    database_url: str = f"sqlite:///{BASE_DIR}/dermi.db"

    openai_api_key: str = ""
    openai_base_url: Optional[str] = None
    llm_model: str = "llama-3.3-70b-versatile"

    @field_validator("openai_base_url", mode="before")
    @classmethod
    def empty_str_to_none(cls, v: object) -> Optional[str]:
        if isinstance(v, str) and v.strip() == "":
            return None
        return v

    cors_origins: list[str] = ["http://localhost:3000", "http://127.0.0.1:3000"]

    app_title: str = "Dermi Acne Lesion Estimator API"
    app_description: str = "FastAPI сервіс для оцінки кількості акне-уражень на зображенні шкіри за допомогою ONNX-моделі ConvNeXt-Tiny."

    onnx_model_path: Path = BASE_DIR / "models" / "best_acne_regressor.onnx"
    face_model_path: Path = BASE_DIR / "models" / "blaze_face_short_range.tflite"
    face_model_url: str = "https://storage.googleapis.com/mediapipe-models/face_detector/blaze_face_short_range/float16/1/blaze_face_short_range.tflite"

    image_size: tuple[int, int] = (224, 224)
    imagenet_mean: tuple[float, float, float] = (0.485, 0.456, 0.406)
    imagenet_std: tuple[float, float, float] = (0.229, 0.224, 0.225)

    face_detection_confidence: float = 0.5
    face_crop_padding: float = 0.10

    redness_lab_neutral: float = 128.0
    redness_lab_range: float = 72.0

    oiliness_hsv_min_val: int = 220
    oiliness_hsv_max_sat: int = 40
    oiliness_scale: float = 500.0

    wrinkle_blur_kernel: int = 7
    wrinkle_canny_low: int = 40
    wrinkle_canny_high: int = 120
    wrinkle_scale: float = 1000.0

    acne_threshold: float = 5.0
    redness_threshold: float = 30.0
    oiliness_threshold: float = 30.0
    wrinkle_threshold: float = 30.0

settings = Settings()
