#!/usr/bin/env python3
"""Paper2Practice prototype CLI.

    python run.py serve [--port 8765] [--open]
    python run.py validate [kit_dir] [--json]
    python run.py intake <article.md> [--stack ...] [--minutes 60]
    python run.py demo
"""

from __future__ import annotations

import argparse
import json
import sys
import threading
import webbrowser
from pathlib import Path

HERE = Path(__file__).resolve().parent
if str(HERE) not in sys.path:
    sys.path.insert(0, str(HERE))

from p2p.paths import DEMO_ARTICLE, DEMO_KIT  # noqa: E402
from p2p.validate import format_report, validate_kit  # noqa: E402


def cmd_serve(args: argparse.Namespace) -> int:
    from p2p.server import serve

    if args.open:
        url = f"http://{args.host}:{args.port}"
        threading.Timer(0.7, lambda: webbrowser.open(url)).start()
    try:
        serve(args.host, args.port)
    except OSError as exc:
        print(f"启动失败：端口 {args.port} 可能被占用（{exc}）。试试 --port 8766。", file=sys.stderr)
        return 1
    return 0


def cmd_validate(args: argparse.Namespace) -> int:
    kit = Path(args.kit).resolve() if args.kit else DEMO_KIT
    if not kit.exists():
        print(f"找不到实践包：{kit}", file=sys.stderr)
        return 2
    report = validate_kit(kit, timeout=args.timeout)
    if args.json:
        print(json.dumps(report, ensure_ascii=False, indent=2))
    else:
        print(format_report(report))
    return 0 if report["ok"] else 1


def cmd_intake(args: argparse.Namespace) -> int:
    from p2p.intake import IntakeError, create_intake

    path = Path(args.file).resolve()
    if not path.is_file():
        print(f"找不到文献文件：{path}", file=sys.stderr)
        return 2
    try:
        text = path.read_text(encoding="utf-8-sig")
    except UnicodeDecodeError:
        text = path.read_text(encoding="gb18030")
    try:
        result = create_intake(
            text,
            stack=args.stack,
            minutes=args.minutes,
            focus=args.focus,
            source_label=path.name,
        )
    except IntakeError as exc:
        print(f"生成任务书失败：{exc}", file=sys.stderr)
        return 1
    if args.json:
        print(json.dumps(result, ensure_ascii=False, indent=2))
    else:
        print("任务书已生成：", result["run_dir"])
        print("接下来把下面这段交给你的 Codex：\n")
        print(result["prompt"])
        print("\n完成后运行：")
        print(" ", result["next_command"])
    return 0


def cmd_demo(args: argparse.Namespace) -> int:
    print("实践包：", DEMO_KIT)
    print("来源：  ", DEMO_ARTICLE)
    return 0


def build_parser() -> argparse.ArgumentParser:
    parser = argparse.ArgumentParser(
        prog="p2p",
        description="Paper2Practice prototype — 讲解文献 → 可验证的实践包",
    )
    sub = parser.add_subparsers(dest="command", required=True)

    p_serve = sub.add_parser("serve", help="启动本地 Web 工作台")
    p_serve.add_argument("--host", default="127.0.0.1")
    p_serve.add_argument("--port", type=int, default=8765)
    p_serve.add_argument("--open", action="store_true", help="启动后用默认浏览器打开")
    p_serve.set_defaults(func=cmd_serve)

    p_validate = sub.add_parser("validate", help="校验一个实践包（默认校验内置示例）")
    p_validate.add_argument("kit", nargs="?", default=None, help="practice-<slug> 目录")
    p_validate.add_argument("--json", action="store_true", help="输出 JSON")
    p_validate.add_argument("--timeout", type=int, default=120)
    p_validate.set_defaults(func=cmd_validate)

    p_intake = sub.add_parser("intake", help="为任意讲解文生成 Codex 任务书")
    p_intake.add_argument("file", help=".md / .txt 文献文件")
    p_intake.add_argument("--stack", default="Python 3.12 + numpy")
    p_intake.add_argument("--minutes", type=int, default=60)
    p_intake.add_argument("--focus", default="")
    p_intake.add_argument("--json", action="store_true")
    p_intake.set_defaults(func=cmd_intake)

    p_demo = sub.add_parser("demo", help="打印内置示例的路径")
    p_demo.set_defaults(func=cmd_demo)

    return parser


def main(argv: list[str] | None = None) -> int:
    try:
        sys.stdout.reconfigure(encoding="utf-8", errors="replace")
        sys.stderr.reconfigure(encoding="utf-8", errors="replace")
    except (AttributeError, ValueError):
        pass
    parser = build_parser()
    args = parser.parse_args(argv)
    return int(args.func(args) or 0)


if __name__ == "__main__":
    raise SystemExit(main())
