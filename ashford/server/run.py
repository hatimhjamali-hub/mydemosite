"""Runs the demo on this PC at http://localhost:8100/cars/ (build the website first: npm run build in web)."""

import os
import sys
from pathlib import Path

os.environ.setdefault("SECURE_COOKIE", "0")  # localhost has no https
sys.path.insert(0, str(Path(__file__).parent))

import uvicorn  # noqa: E402

uvicorn.run("app:app", host="127.0.0.1", port=int(os.environ.get("PORT", "8100")))
