#!/usr/bin/env python3
"""Run the level tests against the starter or the answers.

Usage (from the kit root):
    python exercises/check.py starter [--level 1|2|3]
    python exercises/check.py answers [--level 1|2|3]

Exit code 0 means every selected test passed.
"""

from __future__ import annotations

import argparse
import os
import subprocess
import sys
from pathlib import Path

HERE = Path(__file__).resolve().parent
KIT = HERE.parent
TESTS = HERE / "tests"


def main(argv: list[str] | None = None) -> int:
    parser = argparse.ArgumentParser(description="Paper2Practice exercise checker")
    parser.add_argument("mode", choices=["starter", "answers"])
    parser.add_argument("--level", type=int, choices=[1, 2, 3], default=None)
    args = parser.parse_args(argv)

    impl_dir = HERE / args.mode
    env = os.environ.copy()
    env["P2P_IMPL_DIR"] = str(impl_dir)
    if args.level is None:
        env.pop("P2P_LEVEL", None)
    else:
        env["P2P_LEVEL"] = str(args.level)
    env["PYTHONUTF8"] = "1"
    env["PYTHONIOENCODING"] = "utf-8"
    existing = env.get("PYTHONPATH", "")
    env["PYTHONPATH"] = str(KIT) + (os.pathsep + existing if existing else "")

    cmd = [
        sys.executable,
        "-m",
        "unittest",
        "discover",
        "-s",
        str(TESTS),
        "-p",
        "test_levels.py",
        "-v",
    ]
    impl_display = impl_dir.relative_to(KIT).as_posix()
    print(f"[check] mode={args.mode} level={args.level or 'all'} impl={impl_display}")
    proc = subprocess.run(cmd, cwd=str(KIT), env=env)
    if args.mode == "starter":
        print("[check] starter 的测试失败是预期现象；请修好 TODO 再运行。")
    elif proc.returncode == 0:
        print("[check] answers：全部通过。")
    else:
        print("[check] answers：仍有失败，请检查。")
    return proc.returncode


if __name__ == "__main__":
    raise SystemExit(main())
