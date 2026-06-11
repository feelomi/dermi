import numpy as np
import onnxruntime as ort
from PIL import Image
from app.config import settings


def create_onnx_session() -> ort.InferenceSession:
    model_path = settings.onnx_model_path
    
    if not model_path.exists():
        raise RuntimeError(f"ONNX model not found: {model_path}. Expected: models/best_acne_regressor.onnx")
    try:
        return ort.InferenceSession(model_path.as_posix(), providers=["CPUExecutionProvider"])
    except Exception as exc:
        raise RuntimeError(f"Failed to initialize ONNX session: {exc}") from exc


def preprocess_image(image: Image.Image) -> np.ndarray:
    mean = np.array(settings.imagenet_mean, dtype=np.float32)
    std = np.array(settings.imagenet_std, dtype=np.float32)
    resized = image.resize(settings.image_size)
    image_np = np.asarray(resized, dtype=np.float32) / 255.0
    image_np = np.transpose(image_np, (2, 0, 1))
    image_np = (image_np - mean[:, None, None]) / std[:, None, None]
    return np.expand_dims(image_np, axis=0).astype(np.float32)


def run_inference(session: ort.InferenceSession, input_tensor: np.ndarray) -> float:
    input_name = session.get_inputs()[0].name
    outputs = session.run(None, {input_name: input_tensor})
    return float(np.squeeze(outputs[0]))
