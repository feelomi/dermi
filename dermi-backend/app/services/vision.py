import urllib.request
import cv2
import mediapipe as mp
import numpy as np
from PIL import Image
from typing import Tuple
from app.config import settings


def ensure_face_model() -> None:
    face_model_path = settings.face_model_path
    
    if not face_model_path.exists():
        face_model_path.parent.mkdir(parents=True, exist_ok=True)
        urllib.request.urlretrieve(settings.face_model_url, face_model_path)


def create_face_detector() -> mp.tasks.vision.FaceDetector:
    ensure_face_model()

    return mp.tasks.vision.FaceDetector.create_from_options(
        mp.tasks.vision.FaceDetectorOptions(
            base_options=mp.tasks.BaseOptions(model_asset_path=str(settings.face_model_path)),
            min_detection_confidence=settings.face_detection_confidence,
        )
    )


def crop_face(image: Image.Image, detector: mp.tasks.vision.FaceDetector) -> Tuple[Image.Image, bool]:
    mp_image = mp.Image(image_format=mp.ImageFormat.SRGB, data=np.asarray(image.convert("RGB")))
    result = detector.detect(mp_image)

    if not result.detections:
        return image, False

    bb = max(result.detections, key=lambda d: d.bounding_box.width * d.bounding_box.height).bounding_box
    img_w, img_h = image.size
    padding = settings.face_crop_padding
    pad_x = int(bb.width * padding)
    pad_y = int(bb.height * padding)
    left = max(0, bb.origin_x - pad_x)
    top = max(0, bb.origin_y - pad_y)
    right = min(img_w, bb.origin_x + bb.width + pad_x)
    bottom = min(img_h, bb.origin_y + bb.height + pad_y)
    return image.crop((left, top, right, bottom)), True


def analyze_skin(face_image: Image.Image) -> float:
    img_bgr = cv2.cvtColor(np.asarray(face_image.convert("RGB")), cv2.COLOR_RGB2BGR)
    img_lab = cv2.cvtColor(img_bgr, cv2.COLOR_BGR2LAB)
    mean_a = float(np.mean(img_lab[:, :, 1].astype(np.float32)))
    redness = max(0.0, min(100.0, (mean_a - settings.redness_lab_neutral) / settings.redness_lab_range * 100.0))
    return round(redness, 1)


def analyze_oiliness(face_image: Image.Image) -> float:
    img_bgr = cv2.cvtColor(np.asarray(face_image.convert("RGB")), cv2.COLOR_RGB2BGR)
    img_hsv = cv2.cvtColor(img_bgr, cv2.COLOR_BGR2HSV)
    
    mask = cv2.inRange(
        img_hsv,
        np.array([0, 0, settings.oiliness_hsv_min_val], dtype=np.uint8),
        np.array([180, settings.oiliness_hsv_max_sat, 255], dtype=np.uint8),
    )
    
    highlight_ratio = float(np.count_nonzero(mask)) / mask.size
    return round(min(highlight_ratio * settings.oiliness_scale, 100.0), 1)


def analyze_wrinkles(face_image: Image.Image) -> float:
    img_gray = cv2.cvtColor(np.asarray(face_image.convert("RGB")), cv2.COLOR_RGB2GRAY)
    k = settings.wrinkle_blur_kernel
    blurred = cv2.GaussianBlur(img_gray, (k, k), 0)
    edges = cv2.Canny(blurred, threshold1=settings.wrinkle_canny_low, threshold2=settings.wrinkle_canny_high)
    edge_ratio = float(np.count_nonzero(edges)) / edges.size
    return round(min(edge_ratio * settings.wrinkle_scale, 100.0), 1)
