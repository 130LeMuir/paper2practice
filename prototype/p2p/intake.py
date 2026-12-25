"""Intake for new source articles.

The v0 prototype has one fully generated demo kit. For any other article
it produces a self-contained "task package" (source + brief + prompt) for
the user's coding agent (Codex, etc.) to execute according to SKILL.md.
"""

from __future__ import annotations

import base64
import binascii
import io
import json
import re
import secrets
import time
from datetime import datetime
from pathlib import Path

from .paths import DEMO_ARTICLE, RUNS_DIR, SKILL_MD

MIN_CHARS = 200
MAX_CHARS = 100_000
ALLOWED_SUFFIXES = {".pdf", ".md", ".markdown", ".txt"}
DEFAULT_STACK = "Python 3.12 + numpy"
DEFAULT_MINUTES = 60


class IntakeError(ValueError):
    """A user-facing intake problem (the message is shown in the UI)."""


def normalize_source(text: str) -> str:
    text = text.replace("\r\n", "\n").replace("\r", "\n")
    return text.strip() + "\n"


def demo_article_text() -> str:
    return normalize_source(DEMO_ARTICLE.read_text(encoding="utf-8"))


def is_demo_source(text: str) -> bool:
    """True when the submitted text is the built-in demo article."""
    return normalize_source(text) == demo_article_text()


def _extract_pdf_text(raw: bytes) -> str:
    try:
        from pypdf import PdfReader  # optional dependency: only for PDF intake
    except ImportError as exc:  # pragma: no cover - environment-specific
        raise IntakeError("当前环境缺少 pypdf，无法读取 PDF；请粘贴正文或改用 Markdown/TXT。") from exc
    try:
        reader = PdfReader(io.BytesIO(raw))
        pieces = []
        for page in reader.pages:
            pieces.append(page.extract_text() or "")
    except Exception as exc:  # pypdf raises various parser errors
        raise IntakeError(f"PDF 解析失败：{exc}") from exc
    return "\n\n".join(pieces)


def extract_source(payload: dict) -> tuple[str, str]:
    """Return (normalized_text, source_label) from an intake payload."""
    label = "粘贴文本"
    text = ""

    if payload.get("file_base64"):
        name = str(payload.get("file_name") or "upload.txt")
        suffix = Path(name).suffix.lower()
        if suffix not in ALLOWED_SUFFIXES:
            raise IntakeError("仅支持 PDF、Markdown、TXT 文件；其它格式请先转成文本。")
        try:
            raw = base64.b64decode(str(payload["file_base64"]), validate=True)
        except (binascii.Error, ValueError) as exc:
            raise IntakeError("上传内容不是合法的 base64 数据。") from exc
        label = name
        if suffix == ".pdf":
            text = _extract_pdf_text(raw)
        else:
            try:
                text = raw.decode("utf-8-sig")
            except UnicodeDecodeError:
                try:
                    text = raw.decode("gb18030")
                except UnicodeDecodeError as exc:
                    raise IntakeError("文本文件既不是 UTF-8 也不是 GB18030 编码。") from exc
    else:
        text = str(payload.get("text") or "")
        if payload.get("file_name"):
            label = str(payload["file_name"])

    text = normalize_source(text)
    if len(text) < MIN_CHARS:
        raise IntakeError(f"内容太短：至少需要 {MIN_CHARS} 个字符（现在 {len(text.strip())} 个）。")
    if len(text) > MAX_CHARS:
        raise IntakeError(
            f"内容太长：当前 {len(text)} 字符，超过 {MAX_CHARS}。请只节选一个核心方法的章节。"
        )
    return text, label


def _title_from_text(text: str) -> str:
    for line in text.splitlines():
        line = line.strip()
        if line.startswith("#"):
            title = line.lstrip("#").strip()
            if title:
                return title[:80]
        elif line:
            return line[:80]
    return "未命名讲解文献"


def _clean_meta(payload: dict) -> tuple[str, int, str]:
    stack = str(payload.get("stack") or "").strip()[:120] or DEFAULT_STACK
    focus = str(payload.get("focus") or "").strip()[:300]
    try:
        minutes = int(payload.get("minutes") or DEFAULT_MINUTES)
    except (TypeError, ValueError):
        minutes = DEFAULT_MINUTES
    minutes = min(max(minutes, 15), 240)
    return stack, minutes, focus


def build_prompt(*, run_dir: Path, stack: str, minutes: int, focus: str) -> str:
    focus_line = focus if focus else "由你选一个最适合新手验证的「可计算内核」"
    return (
        f"请完整阅读并严格遵循 {SKILL_MD}，用 Paper2Practice 处理：{run_dir / 'source.md'}\n"
        f"技术栈：{stack}；投入：{minutes} 分钟；重点：{focus_line}。\n"
        "先只输出范围卡和缺口表，等我回复「继续」后再生成实践包，"
        f"产物写到 {run_dir / 'practice-kit'}。\n"
        f"完成后用 `python {SKILL_MD.parent / 'prototype' / 'run.py'} validate "
        f"{run_dir / 'practice-kit'}` 自检，并把结果告诉我。"
    )


def create_intake(
    text: str,
    *,
    stack: str = DEFAULT_STACK,
    minutes: int = DEFAULT_MINUTES,
    focus: str = "",
    source_label: str = "粘贴文本",
    runs_dir: Path | str | None = None,
    now: datetime | None = None,
) -> dict:
    """Write a self-contained task package for a coding agent and return it."""
    text = normalize_source(text)
    if len(text) < MIN_CHARS:
        raise IntakeError(f"内容太短：至少需要 {MIN_CHARS} 个字符（现在 {len(text.strip())} 个）。")
    if len(text) > MAX_CHARS:
        raise IntakeError(f"内容太长：当前 {len(text)} 字符，超过 {MAX_CHARS}。请只节选一个章节。")

    stack, minutes, focus = _clean_meta({"stack": stack, "minutes": minutes, "focus": focus})
    base = Path(runs_dir) if runs_dir is not None else RUNS_DIR
    now = now or datetime.now().astimezone()
    run_id = time.strftime("%Y%m%d-%H%M%S") + "-" + secrets.token_hex(2)
    run_dir = base / run_id
    run_dir.mkdir(parents=True, exist_ok=False)

    title = _title_from_text(text)
    prompt = build_prompt(run_dir=run_dir, stack=stack, minutes=minutes, focus=focus)
    created = now.isoformat(timespec="seconds")

    meta = {
        "id": run_id,
        "title": title,
        "created_at": created,
        "source_label": source_label,
        "chars": len(text.strip()),
        "stack": stack,
        "minutes": minutes,
        "focus": focus,
        "status": "awaiting-agent",
    }
    (run_dir / "source.md").write_text(text, encoding="utf-8", newline="\n")
    (run_dir / "meta.json").write_text(
        json.dumps(meta, ensure_ascii=False, indent=2) + "\n", encoding="utf-8", newline="\n"
    )
    (run_dir / "prompt.txt").write_text(prompt + "\n", encoding="utf-8", newline="\n")

    request = "\n".join(
        [
            "# Paper2Practice 任务书",
            "",
            f"- 任务 ID：`{run_id}`",
            f"- 标题：{title}",
            f"- 来源：{source_label}",
            f"- 字符数：{len(text.strip())}",
            f"- 技术栈：{stack}",
            f"- 投入：{minutes} 分钟",
            f"- 重点：{focus or '（由 agent 选一个最小内核）'}",
            "- 状态：等待 Codex 执行（尚未生成实践包）",
            "",
            "## 给 Codex 的指令",
            "",
            "```text",
            prompt,
            "```",
            "",
            "---",
            "",
            "## 文献正文",
            "",
            text.rstrip(),
            "",
        ]
    )
    (run_dir / "request.md").write_text(request, encoding="utf-8", newline="\n")

    return {
        "mode": "queued",
        "id": run_id,
        "title": title,
        "source_label": source_label,
        "chars": len(text.strip()),
        "run_dir": str(run_dir),
        "source_path": str(run_dir / "source.md"),
        "request_path": str(run_dir / "request.md"),
        "prompt": prompt,
        "next_command": f"python {SKILL_MD.parent / 'prototype' / 'run.py'} validate {run_dir / 'practice-kit'}",
    }
