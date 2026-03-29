"""
MobileNetV2 PlantVillage inference with leaf detect + auto-crop pipeline.

Usage:
  python predict_plant_disease.py <image_path> [expected_crop]

Steps: (1) leaf detection (2) masked crop (3) model (4) confidence tiers.

Prints one JSON line to stdout (snake_case; Node maps to camelCase):
  validation: { "ok": false, "error": "VALIDATION_FAILED", "message": "..." }  exit 3
  uncertain:  { "ok": true, "prediction_status": "uncertain", "confidence": 12.3,
                "cropped_preview_base64": "..."? }
  success:    { "ok": true, "prediction_status": "high_confidence"|"medium_confidence",
                "raw_label": "...", "confidence": ..., "inferred_crop": "...",
                "class_index": ..., "crop_adjusted": ..., "display_hint": ...,
                "global_top_label": ..., "global_confidence": ...,
                "cropped_preview_base64": "..."? }
"""
from __future__ import annotations

import base64
import json
import os
import sys
import time

import cv2
import numpy as np
import torch
import torch.nn as nn
from PIL import Image
from torchvision import models, transforms

from leaf_pipeline import STEP1_REJECT_MESSAGE, crop_leaf_for_model, detect_leaf_bgr, humanize_crop_prefix
from plant_village_labels import EXPECTED_CROP_PREFIX, PLANT_VILLAGE_LABELS

NUM_CLASSES = len(PLANT_VILLAGE_LABELS)
SCRIPT_DIR = os.path.dirname(os.path.abspath(__file__))
BACKEND_ROOT = os.path.dirname(SCRIPT_DIR)
DEFAULT_MODEL_PATH = os.path.join(BACKEND_ROOT, "models", "plant_disease_mobilenetv2.pth")

IMAGENET_MEAN = [0.485, 0.456, 0.406]
IMAGENET_STD = [0.229, 0.224, 0.225]

UNCERTAIN_THRESHOLD = 30.0
MEDIUM_THRESHOLD = 70.0

UNCERTAIN_MSG_EN = "Please upload a clearer full leaf image."


def build_model() -> nn.Module:
    m = models.mobilenet_v2(weights=None)
    in_features = m.classifier[1].in_features
    m.classifier[1] = nn.Linear(in_features, NUM_CLASSES)
    return m


def load_weights(model: nn.Module, path: str) -> None:
    if not os.path.isfile(path):
        raise FileNotFoundError(f"Model file not found: {path}")
    try:
        ckpt = torch.load(path, map_location="cpu", weights_only=False)
    except TypeError:
        ckpt = torch.load(path, map_location="cpu")
    state = ckpt
    if isinstance(ckpt, dict):
        if "state_dict" in ckpt:
            state = ckpt["state_dict"]
        elif "model_state_dict" in ckpt:
            state = ckpt["model_state_dict"]
    if isinstance(state, dict):
        state = {k.replace("module.", "", 1): v for k, v in state.items()}
    try:
        model.load_state_dict(state, strict=True)
    except RuntimeError:
        model.load_state_dict(state, strict=False)


def preprocess(pil_image: Image.Image) -> torch.Tensor:
    tfm = transforms.Compose(
        [
            transforms.Resize(256),
            transforms.CenterCrop(224),
            transforms.ToTensor(),
            transforms.Normalize(mean=IMAGENET_MEAN, std=IMAGENET_STD),
        ]
    )
    rgb = pil_image.convert("RGB")
    return tfm(rgb).unsqueeze(0)


def label_starts_with_crop(label: str, prefix: str) -> bool:
    return label.startswith(prefix + "___")


def maybe_preview_b64(bgr: np.ndarray) -> str | None:
    if os.environ.get("PLANT_DISEASE_INCLUDE_CROP_PREVIEW", "").lower() not in ("1", "true", "yes"):
        return None
    ok, enc = cv2.imencode(".jpg", bgr, [int(cv2.IMWRITE_JPEG_QUALITY), 82])
    if not ok:
        return None
    return base64.b64encode(enc.tobytes()).decode("ascii")


def main() -> None:
    if len(sys.argv) < 2:
        print(json.dumps({"ok": False, "error": "Missing image_path argument"}))
        sys.exit(1)

    image_path = sys.argv[1]
    expected_key = (sys.argv[2] or "").strip().lower() if len(sys.argv) > 2 else ""
    model_path = os.environ.get("PLANT_DISEASE_MODEL_PATH", DEFAULT_MODEL_PATH)

    if not os.path.isfile(image_path):
        print(json.dumps({"ok": False, "error": f"Image not found: {image_path}"}))
        sys.exit(1)

    bgr = cv2.imread(image_path)
    if bgr is None:
        print(json.dumps({"ok": False, "error": "Could not read image with OpenCV"}))
        sys.exit(1)

    ok_leaf, val_msg = detect_leaf_bgr(bgr)
    if not ok_leaf:
        print(
            json.dumps(
                {
                    "ok": False,
                    "error": "VALIDATION_FAILED",
                    "message": val_msg or STEP1_REJECT_MESSAGE,
                }
            )
        )
        sys.exit(3)

    cropped_bgr = crop_leaf_for_model(bgr)
    if cropped_bgr is None:
        print(
            json.dumps(
                {
                    "ok": False,
                    "error": "VALIDATION_FAILED",
                    "message": STEP1_REJECT_MESSAGE,
                }
            )
        )
        sys.exit(3)

    debug_dir = os.environ.get("PLANT_DISEASE_DEBUG_CROP_DIR", "").strip()
    if debug_dir:
        try:
            os.makedirs(debug_dir, exist_ok=True)
            fn = os.path.join(debug_dir, f"leaf_crop_{int(time.time() * 1000)}.jpg")
            cv2.imwrite(fn, cropped_bgr)
        except OSError:
            pass

    preview_b64 = maybe_preview_b64(cropped_bgr)

    try:
        model = build_model()
        load_weights(model, model_path)
    except Exception as e:
        print(json.dumps({"ok": False, "error": f"Model load failed: {e}"}))
        sys.exit(2)

    cropped_rgb = cv2.cvtColor(cropped_bgr, cv2.COLOR_BGR2RGB)
    pil = Image.fromarray(cropped_rgb)

    model.eval()
    batch = preprocess(pil)

    with torch.no_grad():
        logits = model(batch)
        probs = torch.softmax(logits, dim=1).squeeze(0)

    probs_list = probs.tolist()
    global_idx = int(torch.argmax(probs).item())
    global_conf = float(probs[global_idx].item() * 100.0)

    crop_adjusted = False
    display_hint = None
    chosen_idx = global_idx
    chosen_conf = global_conf

    prefix = EXPECTED_CROP_PREFIX.get(expected_key) if expected_key else None
    if prefix:
        subset_indices = [
            i for i, lab in enumerate(PLANT_VILLAGE_LABELS) if label_starts_with_crop(lab, prefix)
        ]
        if not subset_indices:
            print(
                json.dumps(
                    {
                        "ok": False,
                        "error": f"No model classes for expected crop '{expected_key}'. This model uses PlantVillage crops only.",
                    }
                )
            )
            sys.exit(1)

        sub_probs = [(i, probs_list[i]) for i in subset_indices]
        sub_best_i, sub_best_p = max(sub_probs, key=lambda x: x[1])
        sub_conf = sub_best_p * 100.0

        top_label = PLANT_VILLAGE_LABELS[global_idx]
        if not label_starts_with_crop(top_label, prefix):
            crop_adjusted = True
            chosen_idx = sub_best_i
            chosen_conf = sub_conf
            crop_name = expected_key.replace("_", " ")
            display_hint = f"Possible {crop_name} disease detected"
        else:
            chosen_idx = global_idx
            chosen_conf = global_conf

    chosen_conf = round(chosen_conf, 2)

    if chosen_conf < UNCERTAIN_THRESHOLD:
        out: dict = {
            "ok": True,
            "prediction_status": "uncertain",
            "confidence": chosen_conf,
            "message": UNCERTAIN_MSG_EN,
        }
        if preview_b64:
            out["cropped_preview_base64"] = preview_b64
        print(json.dumps(out))
        sys.exit(0)

    raw_label = PLANT_VILLAGE_LABELS[chosen_idx]
    inferred_crop = humanize_crop_prefix(raw_label)

    if chosen_conf < MEDIUM_THRESHOLD:
        pred_status = "medium_confidence"
    else:
        pred_status = "high_confidence"

    out = {
        "ok": True,
        "prediction_status": pred_status,
        "raw_label": raw_label,
        "confidence": chosen_conf,
        "class_index": chosen_idx,
        "inferred_crop": inferred_crop,
        "crop_adjusted": crop_adjusted,
        "display_hint": display_hint,
        "global_top_label": PLANT_VILLAGE_LABELS[global_idx],
        "global_confidence": round(global_conf, 2),
    }
    if preview_b64:
        out["cropped_preview_base64"] = preview_b64
    print(json.dumps(out))
    sys.exit(0)


if __name__ == "__main__":
    main()
