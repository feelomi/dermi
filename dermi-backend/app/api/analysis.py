import cv2
import mediapipe as mp
import numpy as np
import onnxruntime as ort
from io import BytesIO
from fastapi import APIRouter, Depends, File, HTTPException, Request, UploadFile
from fastapi.concurrency import run_in_threadpool
from PIL import Image, UnidentifiedImageError
from app.db.models import User
from app.dependencies import get_current_user, get_face_detector, get_onnx_session
from app.limiter import limiter
from app.services import inference as inference_svc
from app.services import vision as vision_svc

router = APIRouter()


def validate_image_quality(image: Image.Image) -> tuple[bool, str]:
    img_array = np.array(image)
    bgr = cv2.cvtColor(img_array, cv2.COLOR_RGB2BGR)
    gray = cv2.cvtColor(bgr, cv2.COLOR_BGR2GRAY)
    blur_variance = cv2.Laplacian(gray, cv2.CV_64F).var()

    if blur_variance < 50.0:
        return False, "Зображення занадто розмите. Будь ласка, сфокусуйте камеру."

    hsv = cv2.cvtColor(bgr, cv2.COLOR_BGR2HSV)
    mean_value = hsv[:, :, 2].mean()
    
    if mean_value < 40:
        return False, "Зображення занадто темне. Покращіть освітлення."
    
    if mean_value > 220:
        return False, "Зображення пересвічене. Зменшіть освітлення."

    return True, ""


@router.post("/predict")
@limiter.limit("5/minute")
async def predict(
    request: Request,
    file: UploadFile = File(...),
    current_user: User = Depends(get_current_user),
    session: ort.InferenceSession = Depends(get_onnx_session),
    detector: mp.tasks.vision.FaceDetector = Depends(get_face_detector),
) -> dict:
    if not file.content_type or not file.content_type.startswith("image/"):
        raise HTTPException(status_code=400, detail="Невірний тип файлу. Завантажте зображення.")

    try:
        file_bytes = await file.read()
        image = await run_in_threadpool(lambda: Image.open(BytesIO(file_bytes)).convert("RGB"))
        is_valid, reason = await run_in_threadpool(validate_image_quality, image)
        
        if not is_valid:
            raise HTTPException(status_code=400, detail=reason)
        
        face_crop, face_detected = await run_in_threadpool(vision_svc.crop_face, image, detector)
        redness_score = await run_in_threadpool(vision_svc.analyze_skin, face_crop)
        oiliness_score = await run_in_threadpool(vision_svc.analyze_oiliness, face_crop)
        wrinkle_score = await run_in_threadpool(vision_svc.analyze_wrinkles, face_crop)
        input_tensor = await run_in_threadpool(inference_svc.preprocess_image, face_crop)
        lesion_count = await run_in_threadpool(inference_svc.run_inference, session, input_tensor)
    except UnidentifiedImageError as exc:
        raise HTTPException(status_code=400, detail="Не вдалося розпізнати файл зображення.") from exc
    except HTTPException:
        raise
    except Exception as exc:
        raise HTTPException(status_code=500, detail=f"Inference failed: {exc}") from exc

    return {
        "status": "success",
        "face_detected": face_detected,
        "lesion_count": round(lesion_count, 1),
        "redness_score": redness_score,
        "oiliness_score": oiliness_score,
        "wrinkle_score": wrinkle_score,
    }
