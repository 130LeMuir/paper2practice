"""Paper2Practice kit validator (prototype v0).

Checks the *shape* of a practice kit and re-runs its executable evidence:
required files, scope card, claim ledger, reference tests, example,
and the exercise starter/answers contrast.

It is intentionally conservative: it only automates what can be observed.
Whether an assumption is *reasonable* still needs a human reader.
"""

from __future__ import annotations

import os
import re
import subprocess
import sys
import time
from datetime import datetime, timezone
from pathlib import Path
from typing import Any

STATUSES = ("EXPLICIT", "DERIVED", "ASSUMPTION", "OPEN")
STATUS_RE = re.compile(r"\b(EXPLICIT|DERIVED|ASSUMPTION|OPEN)\b")

REQUIRED_FILES = (
    "README.md",
    "spec.md",
    "SOURCE_LEDGER.md",
    "run.log",
    "exercises/README.md",
    "exercises/hints.md",
    "exercises/check.py",
    "examples/worked_example.py",
)
REQUIRED_DIRS = (
    "src",
    "tests",
    "examples",
    "exercises/starter",
    "exercises/answers",
)
SCOPE_KEYWORDS = ("核心断言", "可计算内核", "输入", "输出", "不做什么", "成功标准")
PLACEHOLDER_RE = re.compile(r"\b(TODO|FIXME)\b|NotImplementedError|占位")
EMPTY_CELL = {"", "—", "-", "–", "N/A", "n/a"}


def _read(path: Path) -> str:
    return path.read_text(encoding="utf-8", errors="replace")


def _tail(text: str, lines: int = 8) -> str:
    rows = [r for r in text.strip().splitlines() if r.strip()]
    return "\n".join(rows[-lines:]) if rows else "(no output)"


def parse_ledger(text: str) -> list[dict[str, Any]]:
    """Parse the fixed six-column ledger table used by SKILL.md.

    Expected columns: ID | 文献说法 | 出处 | 落地为 | 状态 | 影响 / 备注
    Rows whose status cell does not contain a known status are ignored
    (this skips non-ledger tables and the header row).
    """
    rows: list[dict[str, Any]] = []
    for lineno, raw in enumerate(text.splitlines(), 1):
        line = raw.strip()
        if not (line.startswith("|") and line.endswith("|")):
            continue
        cells = [c.strip() for c in line[1:-1].split("|")]
        if len(cells) < 5:
            continue
        if all(re.fullmatch(r":?-{2,}:?", c.replace(" ", "")) for c in cells if c):
            continue
        status_cell = cells[4].strip().strip("`*_ ").upper()
        m = STATUS_RE.search(status_cell)
        if not m:
            continue
        notes = cells[5] if len(cells) > 5 else ""
        rows.append(
            {
                "id": cells[0].strip("`* "),
                "claim": cells[1],
                "source": cells[2],
                "landing": cells[3],
                "status": m.group(1),
                "notes": notes,
                "line": lineno,
            }
        )
    return rows


def _is_empty(cell: str) -> bool:
    return cell.strip().strip("`* ") in EMPTY_CELL


def _run(argv: list[str], cwd: Path, timeout: int) -> dict[str, Any]:
    env = os.environ.copy()
    env["PYTHONUTF8"] = "1"
    env["PYTHONIOENCODING"] = "utf-8"
    start = time.perf_counter()
    try:
        proc = subprocess.run(
            argv,
            cwd=str(cwd),
            env=env,
            stdout=subprocess.PIPE,
            stderr=subprocess.STDOUT,
            text=True,
            encoding="utf-8",
            errors="replace",
            timeout=timeout,
        )
        return {
            "exit_code": proc.returncode,
            "output": proc.stdout or "",
            "duration_ms": round((time.perf_counter() - start) * 1000, 1),
            "timeout": False,
        }
    except subprocess.TimeoutExpired as exc:
        out = exc.stdout or ""
        if isinstance(out, bytes):
            out = out.decode("utf-8", errors="replace")
        return {
            "exit_code": 124,
            "output": out + f"\n[timeout after {timeout}s]",
            "duration_ms": round((time.perf_counter() - start) * 1000, 1),
            "timeout": True,
        }
    except OSError as exc:
        return {
            "exit_code": 127,
            "output": f"无法启动子进程: {exc}",
            "duration_ms": round((time.perf_counter() - start) * 1000, 1),
            "timeout": False,
        }


def _test_command(kit: Path) -> list[str]:
    """Pick the test runner by looking at the tests' own imports."""
    uses_pytest = False
    tests_dir = kit / "tests"
    if tests_dir.is_dir():
        for file in tests_dir.glob("*.py"):
            text = _read(file)
            if re.search(r"^\s*(import pytest|from pytest)", text, re.M):
                uses_pytest = True
                break
    if uses_pytest:
        return [sys.executable, "-m", "pytest", "-q"]
    return [sys.executable, "-m", "unittest", "discover", "-s", "tests", "-v"]


def validate_kit(kit_dir: str | os.PathLike[str], timeout: int = 120) -> dict[str, Any]:
    """Validate one practice kit and return a JSON-serialisable report."""
    started = time.perf_counter()
    kit = Path(kit_dir).resolve()
    checks: list[dict[str, Any]] = []
    runs: dict[str, Any] = {}
    ledger_rows: list[dict[str, Any]] = []

    def add(
        check_id: str,
        title: str,
        passed: bool,
        detail: str,
        severity: str = "error",
    ) -> None:
        checks.append(
            {
                "id": check_id,
                "title": title,
                "passed": bool(passed),
                "detail": detail,
                "severity": severity,
            }
        )

    if not kit.is_dir():
        add("structure.kit", "实践包目录存在", False, f"找不到目录：{kit}")
        return _report(kit, checks, runs, ledger_rows, started)

    # 1. Delivery contract -------------------------------------------------
    missing_files = [p for p in REQUIRED_FILES if not (kit / p).is_file()]
    missing_dirs = [p for p in REQUIRED_DIRS if not (kit / p).is_dir()]
    empty_dirs = []
    for rel in ("src", "tests", "examples", "exercises/starter", "exercises/answers"):
        folder = kit / rel
        if folder.is_dir() and not any(
            f.is_file() and "__pycache__" not in f.parts for f in folder.rglob("*")
        ):
            empty_dirs.append(rel)
    structure_ok = not (missing_files or missing_dirs or empty_dirs)
    detail_parts = []
    if missing_files:
        detail_parts.append("缺少文件：" + "、".join(missing_files))
    if missing_dirs:
        detail_parts.append("缺少目录：" + "、".join(missing_dirs))
    if empty_dirs:
        detail_parts.append("目录为空：" + "、".join(empty_dirs))
    add(
        "structure.contract",
        "交付结构齐全（SKILL.md 交付契约）",
        structure_ok,
        "；".join(detail_parts) if detail_parts else "必需文件与目录齐全，非空。",
    )

    readme = _read(kit / "README.md") if (kit / "README.md").is_file() else ""
    spec = _read(kit / "spec.md") if (kit / "spec.md").is_file() else ""
    ledger_text = (
        _read(kit / "SOURCE_LEDGER.md") if (kit / "SOURCE_LEDGER.md").is_file() else ""
    )
    run_log = _read(kit / "run.log") if (kit / "run.log").is_file() else ""

    # 2. Scope card --------------------------------------------------------
    missing_scope = [k for k in SCOPE_KEYWORDS if k not in spec]
    add(
        "spec.scope",
        "范围卡五要素齐全",
        bool(spec) and not missing_scope,
        "核心断言 / 可计算内核 / 输入 → 输出 / 不做什么 / 成功标准 均出现。"
        if spec and not missing_scope
        else ("spec.md 缺失" if not spec else "缺少关键词：" + "、".join(missing_scope)),
    )

    # 3. Claim ledger ------------------------------------------------------
    ledger_rows = parse_ledger(ledger_text)
    counts = {s: sum(1 for r in ledger_rows if r["status"] == s) for s in STATUSES}
    add(
        "ledger.rows",
        "主张账本可解析",
        len(ledger_rows) > 0,
        f"解析到 {len(ledger_rows)} 条主张（"
        + " / ".join(f"{s} {counts[s]}" for s in STATUSES)
        + "）。",
    )
    ungrounded = [
        r["id"]
        for r in ledger_rows
        if r["status"] == "EXPLICIT"
        and (
            _is_empty(r["claim"])
            or _is_empty(r["source"])
            or _is_empty(r["landing"])
        )
    ]
    add(
        "ledger.explicit",
        "EXPLICIT 主张都有短引文、出处与落地位置",
        len(ledger_rows) > 0 and not ungrounded,
        "全部有出处。" if not ungrounded else "缺少出处/落地：" + "、".join(ungrounded),
    )
    unexplained = [
        r["id"]
        for r in ledger_rows
        if r["status"] in ("ASSUMPTION", "DERIVED", "OPEN")
        and (_is_empty(r["landing"]) or _is_empty(r["notes"]))
    ]
    add(
        "ledger.reasoned",
        "假设 / 推导 / 待确认都写了依据和影响",
        len(ledger_rows) > 0 and not unexplained,
        "ASSUMPTION、DERIVED、OPEN 均有落地与说明。"
        if ledger_rows and not unexplained
        else (
            "缺少落地或说明：" + "、".join(unexplained)
            if unexplained
            else "账本为空，无法判断。"
        ),
    )
    ids = [r["id"] for r in ledger_rows]
    dupes = sorted({i for i in ids if ids.count(i) > 1})
    add(
        "ledger.ids",
        "主张 ID 唯一",
        bool(ids) and not dupes,
        "ID 无重复。" if not dupes else "重复的 ID：" + "、".join(dupes),
        severity="warn" if not ids else "error",
    )

    # 4. Static red-line checks -------------------------------------------
    bad_placeholders: list[str] = []
    for folder in ("src", "tests"):
        base = kit / folder
        if base.is_dir():
            for f in sorted(base.rglob("*.py")):
                if "__pycache__" in f.parts:
                    continue
                for i, line in enumerate(_read(f).splitlines(), 1):
                    if PLACEHOLDER_RE.search(line):
                        bad_placeholders.append(f"{f.relative_to(kit)}:{i}")
    add(
        "src.no_placeholders",
        "src / tests 没有 TODO 或 NotImplementedError 占位",
        not bad_placeholders,
        "未发现占位。" if not bad_placeholders else "发现：" + "、".join(bad_placeholders[:8]),
    )

    src_lines = 0
    src = kit / "src"
    if src.is_dir():
        for f in src.rglob("*.py"):
            src_lines += sum(1 for ln in _read(f).splitlines() if ln.strip())
    add(
        "src.size",
        "核心实现 ≤ 250 行（非空行）",
        src_lines <= 250,
        f"src/ 下 Python 非空行共 {src_lines} 行。",
        severity="warn",
    )

    # 5. run.log and actual execution ------------------------------------
    has_not_run = bool(re.search(r"NOT RUN|未运行验证", run_log, re.I))
    add(
        "runlog.present",
        "run.log 记录了真实运行且不是 NOT RUN",
        bool(run_log.strip()) and not has_not_run,
        "run.log 非空且没有 NOT RUN 标记。"
        if run_log.strip() and not has_not_run
        else ("run.log 缺失或为空" if not run_log.strip() else "run.log 标记为 NOT RUN / 未运行验证"),
    )

    tests_dir = kit / "tests"
    if tests_dir.is_dir() and any(tests_dir.glob("*.py")):
        cmd = _test_command(kit)
        res = _run(cmd, kit, timeout)
        runs["reference_tests"] = {
            "label": "参考实现测试",
            "command": "python " + " ".join(cmd[1:]),
            **res,
        }
        if res["exit_code"] == 0:
            ran = re.search(r"Ran (\d+) tests?", res["output"])
            count_txt = f"（{ran.group(1)} 项）" if ran else ""
            detail = f"通过{count_txt}，退出码 0；耗时 {res['duration_ms']} ms。"
        elif res["timeout"]:
            detail = f"测试超时（>{timeout}s）。"
        else:
            detail = f"退出码 {res['exit_code']}。" + _tail(res["output"], 4)
        add("tests.reference", "参考实现的测试真实通过", res["exit_code"] == 0, detail)
    else:
        add("tests.reference", "参考实现的测试真实通过", False, "tests/ 下没有 Python 测试文件。")

    example = kit / "examples" / "worked_example.py"
    if example.is_file():
        res = _run([sys.executable, str(example)], kit, timeout)
        runs["worked_example"] = {
            "label": "最小手算例子",
            "command": "python examples/worked_example.py",
            **res,
        }
        add(
            "examples.worked",
            "最小示例可运行且退出码为 0",
            res["exit_code"] == 0,
            f"退出码 {res['exit_code']}，耗时 {res['duration_ms']} ms。"
            if res["exit_code"] == 0
            else f"退出码 {res['exit_code']}。" + _tail(res["output"], 4),
        )
    else:
        add(
            "examples.worked",
            "最小示例可运行",
            False,
            "未找到 examples/worked_example.py，跳过。",
            severity="warn",
        )

    # 6. Exercise evidence ------------------------------------------------
    ex_readme = (
        _read(kit / "exercises" / "README.md")
        if (kit / "exercises" / "README.md").is_file()
        else ""
    )
    have_levels = all(tag in ex_readme for tag in ("L1", "L2", "L3"))
    add(
        "exercises.levels",
        "有 L1 补全 / L2 从零 / L3 迁移 三级",
        have_levels,
        "exercises/README.md 提到了 L1、L2、L3。"
        if have_levels
        else "exercises/README.md 缺少 L1 / L2 / L3 的说明。",
    )

    check_py = kit / "exercises" / "check.py"
    if check_py.is_file():
        res_starter = _run([sys.executable, str(check_py), "starter"], kit, timeout)
        runs["exercise_starter"] = {
            "label": "练习起点（应当失败）",
            "command": "python exercises/check.py starter",
            **res_starter,
        }
        add(
            "exercises.starter_fails",
            "练习起点按预期失败（未提前给答案）",
            res_starter["exit_code"] != 0,
            f"starter 退出码 {res_starter['exit_code']}（期望非 0）。"
            if res_starter["exit_code"] != 0
            else "starter 的测试竟然通过，说明答案没有被挖掉或起点有误。",
        )

        res_answers = _run([sys.executable, str(check_py), "answers"], kit, timeout)
        runs["exercise_answers"] = {
            "label": "参考答案（应当通过）",
            "command": "python exercises/check.py answers",
            **res_answers,
        }
        if res_answers["exit_code"] == 0:
            ran = re.search(r"Ran (\d+) tests?", res_answers["output"])
            count_txt = f"（{ran.group(1)} 项）" if ran else ""
            detail = f"通过{count_txt}，退出码 0；耗时 {res_answers['duration_ms']} ms。"
        else:
            detail = f"退出码 {res_answers['exit_code']}。" + _tail(res_answers["output"], 4)
        add(
            "exercises.answers_pass",
            "参考答案的测试真实通过",
            res_answers["exit_code"] == 0,
            detail,
        )
    else:
        add(
            "exercises.starter_fails",
            "练习起点按预期失败",
            False,
            "未找到 exercises/check.py，跳过可执行练习校验。",
            severity="warn",
        )
        add(
            "exercises.answers_pass",
            "参考答案真实通过",
            False,
            "未找到 exercises/check.py，跳过可执行练习校验。",
            severity="warn",
        )

    # 7. README entry clues (soft checks) ---------------------------------
    has_handson = ("python" in readme.lower()) and (
        "tests" in readme.lower() or "unittest" in readme.lower()
    )
    add(
        "readme.run",
        "README 写明了可复制的运行入口",
        has_handson,
        "README 提供了 python 运行命令。" if has_handson else "README 没找到 python 运行命令。",
        severity="warn",
    )

    return _report(kit, checks, runs, ledger_rows, started)


def _report(
    kit: Path,
    checks: list[dict[str, Any]],
    runs: dict[str, Any],
    ledger_rows: list[dict[str, Any]],
    started: float,
) -> dict[str, Any]:
    errors = sum(1 for c in checks if not c["passed"] and c["severity"] == "error")
    warnings = sum(1 for c in checks if not c["passed"] and c["severity"] == "warn")
    counts = {s: sum(1 for r in ledger_rows if r["status"] == s) for s in STATUSES}
    return {
        "ok": errors == 0,
        "kit": kit.name,
        "path": str(kit),
        "checked_at": datetime.now(timezone.utc).astimezone().isoformat(timespec="seconds"),
        "duration_ms": round((time.perf_counter() - started) * 1000, 1),
        "summary": {
            "total": len(checks),
            "passed": sum(1 for c in checks if c["passed"]),
            "errors": errors,
            "warnings": warnings,
        },
        "checks": checks,
        "ledger": {"counts": counts, "rows": ledger_rows},
        "runs": runs,
    }


def format_report(report: dict[str, Any]) -> str:
    """Human-readable CLI report."""
    s = report["summary"]
    verdict = "OK" if report["ok"] else "FAILED"
    lines = [
        f"Paper2Practice Kit Check — {report['kit']}",
        f"{verdict}  {s['passed']}/{s['total']} checks passed · "
        f"{s['errors']} errors · {s['warnings']} warnings · {report['duration_ms']} ms",
        "",
    ]
    for c in report["checks"]:
        mark = "PASS" if c["passed"] else ("FAIL" if c["severity"] == "error" else "WARN")
        lines.append(f"[{mark:4}] {c['title']}")
        detail = c["detail"].replace("\n", " | ")
        lines.append(f"       {detail}")
    counts = report["ledger"]["counts"]
    lines.append("")
    lines.append(
        "Ledger: "
        + " · ".join(f"{k} {counts[k]}" for k in STATUSES)
        + f" · total {sum(counts.values())}"
    )
    return "\n".join(lines)
