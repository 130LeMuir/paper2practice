"""Local web server for the Paper2Practice prototype (stdlib only)."""

from __future__ import annotations

import json
import threading
import traceback
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from urllib.parse import parse_qs, urlparse

from . import __version__
from .intake import (
    IntakeError,
    create_intake,
    demo_article_text,
    extract_source,
    is_demo_source,
    normalize_source,
)
from .paths import DEMO_KIT, PROTOTYPE_DIR, UI_DIR
from .validate import STATUSES, parse_ledger, validate_kit

MAX_BODY = 14 * 1024 * 1024  # 14 MB of JSON / base64
_demo_cache: dict | None = None
_validate_lock = threading.Lock()
_validate_cache: tuple[float, dict] | None = None


def _read(path: Path) -> str:
    return path.read_text(encoding="utf-8", errors="replace")


def _language(path: str) -> str:
    suffix = Path(path).suffix.lower()
    if suffix == ".py":
        return "python"
    if suffix in (".md", ".markdown"):
        return "markdown"
    if suffix == ".json":
        return "json"
    return "text"


def _collect_files(kit: Path) -> list[dict]:
    items: list[dict] = []
    for path in sorted(kit.rglob("*")):
        if not path.is_file() or "__pycache__" in path.parts or path.suffix == ".pyc":
            continue
        rel = path.relative_to(kit).as_posix()
        try:
            content = _read(path)
        except OSError:
            continue
        items.append(
            {
                "path": rel,
                "language": _language(rel),
                "bytes": path.stat().st_size,
                "lines": len(content.splitlines()),
                "content": content,
            }
        )

    def rank(item: dict) -> tuple:
        order = {
            "README.md": 0,
            "spec.md": 1,
            "SOURCE_LEDGER.md": 2,
            "src/attention.py": 3,
            "tests/test_attention.py": 4,
            "examples/worked_example.py": 5,
            "run.log": 6,
        }
        return (order.get(item["path"], 20), item["path"])

    return sorted(items, key=rank)


def demo_payload() -> dict:
    """Return everything the web UI needs for the built-in practice kit."""
    global _demo_cache
    if _demo_cache is not None:
        return _demo_cache
    kit = DEMO_KIT
    files = _collect_files(kit)
    ledger_rows = parse_ledger(_read(kit / "SOURCE_LEDGER.md"))
    counts = {s: sum(1 for r in ledger_rows if r["status"] == s) for s in STATUSES}
    src_lines = sum(
        1
        for f in kit.joinpath("src").rglob("*.py")
        for ln in _read(f).splitlines()
        if ln.strip()
    )
    article = demo_article_text()
    payload = {
        "version": __version__,
        "kit": "attention",
        "name": kit.name,
        "title": "缩放点积注意力",
        "english_title": "Scaled Dot-Product Attention",
        "tagline": "从一行公式，到一个能手算、能验证、能迁移的实践包。",
        "article": article,
        "article_chars": len(article.strip()),
        "files": files,
        "ledger": {"rows": ledger_rows, "counts": counts},
        "stats": {
            "src_lines": src_lines,
            "file_count": len(files),
            "ledger_total": len(ledger_rows),
            "levels": 3,
        },
    }
    _demo_cache = payload
    return payload


def invalidate_caches() -> None:
    """Testing helper: forget cached demo data and validation report."""
    global _demo_cache, _validate_cache
    _demo_cache = None
    _validate_cache = None


def validate_payload(kit_id: str = "attention", fresh: bool = False) -> dict:
    if kit_id not in ("attention", "demo", "practice-attention"):
        raise KeyError(kit_id)
    global _validate_cache
    import time

    now = time.monotonic()
    if not fresh and _validate_cache is not None and now - _validate_cache[0] < 3.0:
        return _validate_cache[1]
    with _validate_lock:
        report = validate_kit(DEMO_KIT, timeout=120)
    _validate_cache = (now, report)
    return report


def _json_bytes(payload: dict) -> bytes:
    return json.dumps(payload, ensure_ascii=False).encode("utf-8")


class Handler(SimpleHTTPRequestHandler):
    """Static UI plus a tiny JSON API. No third-party web framework."""

    server_version = "Paper2Practice/" + __version__
    ui_dir = UI_DIR

    def end_headers(self) -> None:
        self.send_header("Cache-Control", "no-store")
        super().end_headers()

    # ---- JSON helpers -----------------------------------------------------
    def _send_json(self, payload: dict, status: int = 200) -> None:
        body = _json_bytes(payload)
        self.send_response(status)
        self.send_header("Content-Type", "application/json; charset=utf-8")
        self.send_header("Content-Length", str(len(body)))
        self.end_headers()
        self.wfile.write(body)

    def _error(self, message: str, status: int = 400, kind: str = "bad_request") -> None:
        self._send_json({"error": message, "kind": kind}, status)

    # ---- GET --------------------------------------------------------------
    def do_GET(self) -> None:  # noqa: N802 (stdlib naming)
        parsed = urlparse(self.path)
        path = parsed.path

        if path == "/api/health":
            self._send_json({"ok": True, "version": __version__, "ui_dir": str(UI_DIR)})
            return
        if path == "/api/demo":
            try:
                self._send_json(demo_payload())
            except Exception as exc:  # keep the API JSON-shaped even on bugs
                traceback.print_exc()
                self._error(f"读取内置示例失败：{exc}", 500, "server")
            return
        if path == "/api/validate":
            qs = parse_qs(parsed.query)
            kit_id = (qs.get("kit") or ["attention"])[0]
            fresh = (qs.get("fresh") or [""])[0] in ("1", "true", "yes")
            try:
                self._send_json(validate_payload(kit_id, fresh=fresh))
            except KeyError:
                self._error(f"未知实践包：{kit_id}", 404, "not_found")
            except Exception as exc:
                traceback.print_exc()
                self._error(f"校验失败：{exc}", 500, "server")
            return

        # Unknown API routes should not fall through to static file handling.
        if path.startswith("/api/"):
            self._error("未知接口", 404, "not_found")
            return
        super().do_GET()

    # ---- POST -------------------------------------------------------------
    def do_POST(self) -> None:  # noqa: N802
        parsed = urlparse(self.path)
        if parsed.path != "/api/intake":
            self._error("未知接口", 404, "not_found")
            return

        try:
            length = int(self.headers.get("Content-Length") or "0")
        except ValueError:
            self._error("Content-Length 非法", 400)
            return
        if length <= 0:
            self._error("请求体为空", 400)
            return
        if length > MAX_BODY:
            self._error("内容太大（上限 14 MB）", 413, "too_large")
            return
        try:
            payload = json.loads(self.rfile.read(length).decode("utf-8"))
        except (UnicodeDecodeError, json.JSONDecodeError):
            self._error("请求不是合法的 JSON", 400)
            return
        if not isinstance(payload, dict):
            self._error("请求必须是 JSON 对象", 400)
            return

        try:
            text, label = extract_source(payload)
        except IntakeError as exc:
            self._error(str(exc), 400, "intake")
            return
        except Exception as exc:
            traceback.print_exc()
            self._error(f"读取文献失败：{exc}", 500, "server")
            return

        if is_demo_source(text):
            self._send_json({"mode": "demo", "kit": "attention"})
            return

        try:
            result = create_intake(
                text,
                stack=str(payload.get("stack") or ""),
                minutes=payload.get("minutes") or 60,
                focus=str(payload.get("focus") or ""),
                source_label=label,
            )
        except IntakeError as exc:
            self._error(str(exc), 400, "intake")
            return
        except Exception as exc:
            traceback.print_exc()
            self._error(f"创建任务书失败：{exc}", 500, "server")
            return
        self._send_json(result)

    # Quieter logs that still show API requests and errors.
    def log_message(self, fmt: str, *args) -> None:  # noqa: A003
        if self.path.startswith("/api/"):
            super().log_message(fmt, *args)


def make_server(host: str = "127.0.0.1", port: int = 8765) -> ThreadingHTTPServer:
    handler = partial(Handler, directory=str(UI_DIR))
    server = ThreadingHTTPServer((host, port), handler)
    server.daemon_threads = True
    return server


def serve(host: str = "127.0.0.1", port: int = 8765) -> None:
    server = make_server(host, port)
    actual = server.server_address[1]
    print("Paper2Practice prototype is running:")
    print(f"  http://{host}:{actual}")
    print(f"  UI dir: {UI_DIR}")
    print("Press Ctrl+C to stop.")
    try:
        server.serve_forever()
    except KeyboardInterrupt:
        print("\nStopping...")
    finally:
        server.server_close()
