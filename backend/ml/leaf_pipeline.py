"""
Step 1–2: leaf presence checks and green-mask + contour crop for MobileNetV2 input.
"""

from __future__ import annotations

import os
from typing import Optional, Tuple

import cv2
import numpy as np

STEP1_REJECT_MESSAGE = "Please upload a clear single leaf image for diagnosis."

_NEUTRAL_BGR = (114, 114, 114)


def _vegetation_mask(hsv: np.ndarray) -> np.ndarray:
    green = cv2.inRange(hsv, (28, 32, 38), (92, 255, 255))
    yellow_leaf = cv2.inRange(hsv, (14, 25, 45), (38, 255, 255))
    return cv2.bitwise_or(green, yellow_leaf)


def _fruit_mask(hsv: np.ndarray) -> np.ndarray:
    r_low = cv2.inRange(hsv, (0, 55, 45), (14, 255, 255))
    r_high = cv2.inRange(hsv, (165, 55, 45), (180, 255, 255))
    orange = cv2.inRange(hsv, (6, 65, 65), (24, 255, 255))
    out = cv2.bitwise_or(r_low, r_high)
    return cv2.bitwise_or(out, orange)


def _soil_mask(hsv: np.ndarray) -> np.ndarray:
    return cv2.inRange(hsv, (8, 35, 45), (28, 200, 210))


def _skin_mask(hsv: np.ndarray) -> np.ndarray:
    return cv2.inRange(hsv, (0, 20, 70), (25, 180, 255))


def _blue_screen_mask(hsv: np.ndarray) -> np.ndarray:
    return cv2.inRange(hsv, (90, 60, 60), (130, 255, 255))


def detect_leaf_bgr(bgr: np.ndarray) -> Tuple[bool, str]:
    if bgr.size == 0 or bgr.ndim != 3 or bgr.shape[2] != 3:
        return False, STEP1_REJECT_MESSAGE

    h, w = bgr.shape[:2]
    if h < 80 or w < 80:
        return False, STEP1_REJECT_MESSAGE

    min_blur = float(os.environ.get("LEAF_BLUR_LAPLACIAN_MIN", "38"))
    min_area = float(os.environ.get("LEAF_MIN_AREA_RATIO", "0.10"))
    min_bbox = float(os.environ.get("LEAF_MIN_BBOX_RATIO", "0.18"))

    gray = cv2.cvtColor(bgr, cv2.COLOR_BGR2GRAY)
    lap = cv2.Laplacian(gray, cv2.CV_64F)
    if float(lap.var()) < min_blur:
        return False, STEP1_REJECT_MESSAGE

    hsv = cv2.cvtColor(bgr, cv2.COLOR_BGR2HSV)
    mask_leaf = _vegetation_mask(hsv)
    leaf_ratio = float(np.count_nonzero(mask_leaf)) / float(h * w)

    fruit = _fruit_mask(hsv)
    fruit_ratio = float(np.count_nonzero(fruit)) / float(h * w)
    if fruit_ratio > 0.17 and leaf_ratio < 0.30:
        return False, STEP1_REJECT_MESSAGE
    if leaf_ratio < 0.07:
        return False, STEP1_REJECT_MESSAGE

    # Sky-heavy (bright blue upper region, little vegetation)
    y_cut = max(1, int(h * 0.28))
    top = bgr[:y_cut, :, :]
    if top.size > 0:
        tb, tg, tr = cv2.split(top)
        if float(np.mean(tb)) > float(np.mean(tr)) + 22 and float(np.mean(tb)) > float(np.mean(tg)) + 12:
            if leaf_ratio < 0.14:
                return False, STEP1_REJECT_MESSAGE

    # Soil-dominated frame (brown lower area, almost no leaf)
    soil = _soil_mask(hsv)
    y_soil = max(1, int(h * 0.45))
    soil_lower_ratio = float(np.count_nonzero(soil[y_soil:, :])) / float((h - y_soil) * w + 1e-6)
    if soil_lower_ratio > 0.42 and leaf_ratio < 0.10:
        return False, STEP1_REJECT_MESSAGE

    # Strong blue / chroma background on borders
    bw = max(4, min(h, w) // 28)
    blue_m = _blue_screen_mask(hsv)
    edge_blue = np.concatenate(
        [
            blue_m[:bw, :].ravel(),
            blue_m[-bw:, :].ravel(),
            blue_m[:, :bw].ravel(),
            blue_m[:, -bw:].ravel(),
        ]
    )
    if float(np.count_nonzero(edge_blue)) / float(edge_blue.size + 1e-6) > 0.38:
        return False, STEP1_REJECT_MESSAGE

    edge_gray = np.concatenate(
        [
            gray[:bw, :].ravel(),
            gray[-bw:, :].ravel(),
            gray[:, :bw].ravel(),
            gray[:, -bw:].ravel(),
        ]
    )
    edge_std = float(np.std(edge_gray))
    edge_mean = float(np.mean(edge_gray))

    edge_h = np.concatenate(
        [
            hsv[:bw, :, 0].ravel(),
            hsv[-bw:, :, 0].ravel(),
            hsv[:, :bw, 0].ravel(),
            hsv[:, -bw:, 0].ravel(),
        ]
    )
    edge_s = np.concatenate(
        [
            hsv[:bw, :, 1].ravel(),
            hsv[-bw:, :, 1].ravel(),
            hsv[:, :bw, 1].ravel(),
            hsv[:, -bw:, 1].ravel(),
        ]
    )
    hist, _ = np.histogram(edge_h, bins=18, range=(0, 180))
    hist_sum = float(np.sum(hist)) or 1.0
    dominant_h = float(np.max(hist)) / hist_sum
    sat_edge = float(np.mean(edge_s))

    if edge_std < 11.0 and dominant_h > 0.66 and sat_edge > 72:
        return False, STEP1_REJECT_MESSAGE
    if edge_std < 7.0 and edge_mean > 238:
        return False, STEP1_REJECT_MESSAGE

    kernel = cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (7, 7))
    m = cv2.morphologyEx(mask_leaf, cv2.MORPH_CLOSE, kernel, iterations=1)
    m = cv2.morphologyEx(m, cv2.MORPH_OPEN, kernel, iterations=1)
    contours, _ = cv2.findContours(m, cv2.RETR_EXTERNAL, cv2.CHAIN_APPROX_SIMPLE)
    if not contours:
        return False, STEP1_REJECT_MESSAGE

    c_main = max(contours, key=cv2.contourArea)
    largest = float(cv2.contourArea(c_main))
    if largest / float(h * w) < min_area:
        return False, STEP1_REJECT_MESSAGE

    x, y, rw, rh = cv2.boundingRect(c_main)
    bbox_area = float(rw * rh)
    if bbox_area / float(h * w) < min_bbox:
        return False, STEP1_REJECT_MESSAGE
    if bbox_area > 0:
        extent = largest / bbox_area
        if extent < 0.26:
            return False, STEP1_REJECT_MESSAGE

    areas = sorted([float(cv2.contourArea(c)) for c in contours], reverse=True)
    if len(areas) >= 2 and areas[1] > 0.50 * areas[0] and areas[1] / float(h * w) > 0.065:
        return False, STEP1_REJECT_MESSAGE

    # Hand / skin covering a large share of the main leaf box
    skin = _skin_mask(hsv)
    sx1, sy1 = max(0, x), max(0, y)
    sx2, sy2 = min(w, x + rw), min(h, y + rh)
    roi_skin = skin[sy1:sy2, sx1:sx2]
    if roi_skin.size > 0:
        skin_in_box = float(np.count_nonzero(roi_skin)) / float(roi_skin.size)
        if skin_in_box > 0.28 and leaf_ratio < 0.22:
            return False, STEP1_REJECT_MESSAGE

    return True, ""


def crop_leaf_for_model(bgr: np.ndarray, pad_ratio: float = 0.10) -> Optional[np.ndarray]:
    """
    Step 2: isolate main leaf with green mask, bbox crop, masked foreground on neutral gray.
    """
    h, w = bgr.shape[:2]
    hsv = cv2.cvtColor(bgr, cv2.COLOR_BGR2HSV)
    mask_leaf = _vegetation_mask(hsv)
    kernel = cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (7, 7))
    m = cv2.morphologyEx(mask_leaf, cv2.MORPH_CLOSE, kernel, iterations=1)
    m = cv2.morphologyEx(m, cv2.MORPH_OPEN, kernel, iterations=1)
    contours, _ = cv2.findContours(m, cv2.RETR_EXTERNAL, cv2.CHAIN_APPROX_SIMPLE)
    if not contours:
        return None
    c_main = max(contours, key=cv2.contourArea)
    x, y, rw, rh = cv2.boundingRect(c_main)
    pad_x = max(4, int(rw * pad_ratio))
    pad_y = max(4, int(rh * pad_ratio))
    x1 = max(0, x - pad_x)
    y1 = max(0, y - pad_y)
    x2 = min(w, x + rw + pad_x)
    y2 = min(h, y + rh + pad_y)
    if x2 - x1 < 32 or y2 - y1 < 32:
        return None

    roi_bgr = bgr[y1:y2, x1:x2].copy()
    mask_roi = m[y1:y2, x1:x2].copy()
    out = np.full_like(roi_bgr, _NEUTRAL_BGR, dtype=np.uint8)
    out = np.where(mask_roi[..., None] > 0, roi_bgr, out)
    return out


def humanize_crop_prefix(raw_label: str) -> str:
    if not raw_label:
        return ""
    idx = raw_label.find("___")
    prefix = raw_label if idx == -1 else raw_label[:idx]
    return prefix.replace("_", " ").strip()
