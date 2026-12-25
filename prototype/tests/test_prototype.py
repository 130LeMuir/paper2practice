"""Prototype-level tests: validator, intake, HTTP API.

Run from paper2practice/prototype:
    python -m unittest discover -s tests -v
"""

from __future__ import annotations

import json
import sys
import tempfile
import threading
import unittest
import urllib.error
import urllib.request
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
if str(ROOT) not in sys.path:
    sys.path.insert(0, str(ROOT))

from p2p import intake as intake_mod  # noqa: E402
from p2p.paths import DEMO_KIT  # noqa: E402
from p2p.server import invalidate_caches, make_server  # noqa: E402
from p2p.validate import parse_ledger, validate_kit  # noqa: E402


class LedgerParsingTests(unittest.TestCase):
    def test_demo_ledger_has_expected_statuses(self):
        text = (DEMO_KIT / "SOURCE_LEDGER.md").read_text(encoding="utf-8")
        rows = parse_ledger(text)
        self.assertEqual(len(rows), 9)
        counts = {s: sum(1 for r in rows if r["status"] == s) for s in {r["status"] for r in rows}}
        self.assertEqual(counts["EXPLICIT"], 5)
        self.assertEqual(counts["ASSUMPTION"], 3)
        self.assertEqual(counts["OPEN"], 1)
        self.assertEqual([r["id"] for r in rows[:3]], ["C1", "C2", "C3"])

    def test_ignores_non_ledger_tables(self):
        md = "\n".join(
            [
                "| 名字 | 数值 |",
                "|---|---|",
                "| a | 1 |",
                "",
                "| ID | 说法 | 出处 | 落地 | 状态 | 备注 |",
                "|---|---|---|---|---|---|",
                "| C1 | text | §1 | src.py | EXPLICIT | ok |",
            ]
        )
        rows = parse_ledger(md)
        self.assertEqual(len(rows), 1)
        self.assertEqual(rows[0]["status"], "EXPLICIT")


class ValidatorTests(unittest.TestCase):
    def test_demo_kit_passes(self):
        report = validate_kit(DEMO_KIT)
        self.assertTrue(report["ok"], json.dumps(report["checks"], ensure_ascii=False, indent=2))
        self.assertEqual(report["summary"]["errors"], 0)
        self.assertGreaterEqual(report["summary"]["total"], 14)
        self.assertEqual(report["ledger"]["counts"]["OPEN"], 1)
        self.assertEqual(report["runs"]["reference_tests"]["exit_code"], 0)
        self.assertEqual(report["runs"]["exercise_starter"]["exit_code"], 1)
        self.assertEqual(report["runs"]["exercise_answers"]["exit_code"], 0)

    def test_empty_kit_fails_with_errors(self):
        with tempfile.TemporaryDirectory() as tmp:
            report = validate_kit(tmp)
            self.assertFalse(report["ok"])
            self.assertGreater(report["summary"]["errors"], 0)


class IntakeTests(unittest.TestCase):
    ARTICLE = (
        "# 一个最小讲解\n\n"
        + "这里解释一个可计算的小规则：把输入乘二。\n" * 12
    )

    def test_demo_detection(self):
        self.assertTrue(intake_mod.is_demo_source(intake_mod.demo_article_text()))
        self.assertFalse(intake_mod.is_demo_source(self.ARTICLE))

    def test_create_intake_writes_task_package(self):
        with tempfile.TemporaryDirectory() as tmp:
            result = intake_mod.create_intake(
                self.ARTICLE,
                stack="Python 3.12 + numpy",
                minutes=75,
                focus="为什么乘二",
                source_label="demo.md",
                runs_dir=Path(tmp) / "runs",
            )
            run_dir = Path(result["run_dir"])
            for name in ("source.md", "request.md", "prompt.txt", "meta.json"):
                self.assertTrue((run_dir / name).is_file(), name)
            meta = json.loads((run_dir / "meta.json").read_text(encoding="utf-8"))
            self.assertEqual(meta["minutes"], 75)
            self.assertEqual(meta["status"], "awaiting-agent")
            self.assertIn("source.md", result["prompt"])
            self.assertIn("validate", result["next_command"])
            self.assertIn("为什么乘二", (run_dir / "request.md").read_text(encoding="utf-8"))

    def test_too_short_is_rejected(self):
        with tempfile.TemporaryDirectory() as tmp:
            with self.assertRaises(intake_mod.IntakeError):
                intake_mod.create_intake("太短", runs_dir=tmp)

    def test_minutes_are_clamped(self):
        with tempfile.TemporaryDirectory() as tmp:
            result = intake_mod.create_intake(self.ARTICLE, minutes=9999, runs_dir=tmp)
            self.assertEqual(result["chars"], len(self.ARTICLE.strip()))
            meta = json.loads((Path(result["run_dir"]) / "meta.json").read_text(encoding="utf-8"))
            self.assertEqual(meta["minutes"], 240)


class ServerTests(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.tmp = tempfile.TemporaryDirectory()
        cls._old_runs_dir = intake_mod.RUNS_DIR
        intake_mod.RUNS_DIR = Path(cls.tmp.name) / "runs"
        invalidate_caches()
        cls.server = make_server("127.0.0.1", 0)
        cls.port = cls.server.server_address[1]
        cls.thread = threading.Thread(target=cls.server.serve_forever, daemon=True)
        cls.thread.start()

    @classmethod
    def tearDownClass(cls):
        cls.server.shutdown()
        cls.server.server_close()
        cls.thread.join(timeout=5)
        intake_mod.RUNS_DIR = cls._old_runs_dir
        cls.tmp.cleanup()
        invalidate_caches()

    def request(self, path, method="GET", payload=None):
        url = f"http://127.0.0.1:{self.port}{path}"
        data = None
        headers = {}
        if payload is not None:
            data = json.dumps(payload).encode("utf-8")
            headers["Content-Type"] = "application/json"
        req = urllib.request.Request(url, data=data, headers=headers, method=method)
        try:
            with urllib.request.urlopen(req, timeout=30) as response:
                return response.status, json.loads(response.read().decode("utf-8"))
        except urllib.error.HTTPError as exc:
            return exc.code, json.loads(exc.read().decode("utf-8"))

    def test_health(self):
        status, data = self.request("/api/health")
        self.assertEqual(status, 200)
        self.assertTrue(data["ok"])

    def test_demo_endpoint(self):
        status, data = self.request("/api/demo")
        self.assertEqual(status, 200)
        self.assertEqual(data["kit"], "attention")
        self.assertEqual(len(data["ledger"]["rows"]), 9)
        paths = {f["path"] for f in data["files"]}
        self.assertIn("src/attention.py", paths)
        self.assertIn("exercises/check.py", paths)
        self.assertIn("run.log", paths)

    def test_validate_endpoint(self):
        status, data = self.request("/api/validate?fresh=1")
        self.assertEqual(status, 200)
        self.assertTrue(data["ok"])
        self.assertEqual(data["summary"]["errors"], 0)

    def test_demo_intake_returns_demo_mode_without_writing(self):
        status, data = self.request("/api/intake", "POST", {"text": intake_mod.demo_article_text()})
        self.assertEqual(status, 200)
        self.assertEqual(data["mode"], "demo")

    def test_new_article_intake_creates_task_package(self):
        text = "# 一个最小讲解\n\n" + "把输入乘二，然后检查输出。\n" * 20
        status, data = self.request("/api/intake", "POST", {"text": text, "stack": "Python 3.12", "minutes": 45})
        self.assertEqual(status, 200, data)
        self.assertEqual(data["mode"], "queued")
        run_dir = Path(data["run_dir"])
        self.assertTrue((run_dir / "source.md").is_file())
        self.assertTrue((run_dir / "request.md").is_file())
        self.assertIn("范围卡", data["prompt"])

    def test_too_short_intake_is_400(self):
        status, data = self.request("/api/intake", "POST", {"text": "太短"})
        self.assertEqual(status, 400)
        self.assertIn("error", data)

    def test_unknown_api_is_404(self):
        status, data = self.request("/api/nope")
        self.assertEqual(status, 404)
        self.assertIn("error", data)

    def test_static_index_is_served(self):
        with urllib.request.urlopen(f"http://127.0.0.1:{self.port}/", timeout=30) as response:
            html = response.read().decode("utf-8")
        self.assertIn("Paper2Practice", html)
        self.assertIn("styles.css", html)


if __name__ == "__main__":
    unittest.main(verbosity=2)
