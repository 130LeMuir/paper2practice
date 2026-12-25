"""Project paths shared by the prototype modules."""

from __future__ import annotations

from pathlib import Path

P2P_DIR = Path(__file__).resolve().parent
PROTOTYPE_DIR = P2P_DIR.parent
PAPER2PRACTICE_DIR = PROTOTYPE_DIR.parent

SKILL_MD = PAPER2PRACTICE_DIR / "SKILL.md"
UI_DIR = PROTOTYPE_DIR / "ui"
DEMO_DIR = PROTOTYPE_DIR / "demo"
DEMO_ARTICLE = DEMO_DIR / "articles" / "scaled-dot-product-attention.md"
DEMO_KIT = DEMO_DIR / "practice-attention"
RUNS_DIR = PROTOTYPE_DIR / "runs"
