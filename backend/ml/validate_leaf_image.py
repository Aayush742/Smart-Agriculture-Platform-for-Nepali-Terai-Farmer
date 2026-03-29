"""
Backward-compatible entry; pipeline lives in leaf_pipeline.
"""

from __future__ import annotations

from typing import Tuple

import cv2

from leaf_pipeline import STEP1_REJECT_MESSAGE, detect_leaf_bgr

INVALID_LEAF_MESSAGE = STEP1_REJECT_MESSAGE


def validate_leaf_image(path: str) -> Tuple[bool, str]:
    img = cv2.imread(path)
    if img is None:
        return False, INVALID_LEAF_MESSAGE
    return detect_leaf_bgr(img)


def validate_leaf_bgr(bgr) -> Tuple[bool, str]:
    return detect_leaf_bgr(bgr)
