"""JSON over stdio bridge used by the DSH plugin host.

Usage:
    python -m p2p.plugin_ops intake < payload.json

The web UI and the standalone prototype share the same intake implementation.
This module only adapts stdin/stdout so the Node host can call it without a
shell and without building command lines from user text.
"""

from __future__ import annotations

import json
import sys

from .intake import IntakeError, create_intake, extract_source, is_demo_source


def _reply(payload: dict, code: int = 0) -> int:
    raw = json.dumps(payload, ensure_ascii=False).encode("utf-8")
    sys.stdout.buffer.write(raw)
    sys.stdout.buffer.flush()
    return code


def cmd_intake() -> int:
    try:
        payload = json.loads(sys.stdin.buffer.read().decode("utf-8"))
        if not isinstance(payload, dict):
            raise IntakeError("请求必须是 JSON 对象。")
        text, label = extract_source(payload)
        if is_demo_source(text):
            return _reply({"mode": "demo"})
        result = create_intake(
            text,
            stack=str(payload.get("stack") or ""),
            minutes=payload.get("minutes") or 60,
            focus=str(payload.get("focus") or ""),
            source_label=label,
        )
        return _reply({"mode": "queued", **result})
    except IntakeError as exc:
        return _reply({"error": str(exc)}, 2)
    except Exception as exc:  # pragma: no cover - defensive JSON boundary
        return _reply({"error": f"处理文献失败：{exc}"}, 1)


def main(argv: list[str] | None = None) -> int:
    argv = list(sys.argv[1:] if argv is None else argv)
    if argv[:1] != ["intake"]:
        return _reply({"error": "未知的 plugin_ops 命令。"}, 64)
    return cmd_intake()


if __name__ == "__main__":
    raise SystemExit(main())
