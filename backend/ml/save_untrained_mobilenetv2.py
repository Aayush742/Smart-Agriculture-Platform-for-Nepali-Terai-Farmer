"""
Write backend/models/plant_disease_mobilenetv2.pth (38-class MobileNetV2 head).

Weights are RANDOM — only so the API loads. Replace with your trained PlantVillage checkpoint.
"""
import os
import sys

import torch
import torch.nn as nn
from torchvision import models

NUM_CLASSES = 38
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
OUT = os.path.join(ROOT, "models", "plant_disease_mobilenetv2.pth")


def main() -> None:
    os.makedirs(os.path.dirname(OUT), exist_ok=True)
    m = models.mobilenet_v2(weights=None)
    in_f = m.classifier[1].in_features
    m.classifier[1] = nn.Linear(in_f, NUM_CLASSES)
    torch.save(m.state_dict(), OUT)
    print(f"OK: wrote {OUT}")
    print("WARNING: untrained weights — predictions are meaningless until you replace this file.")


if __name__ == "__main__":
    main()
    sys.exit(0)
