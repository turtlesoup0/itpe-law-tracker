"""법령 개정 감지 테스트. 실행: /usr/bin/python3 scripts/test_amendment_detector.py

cron 이 쓰는 시스템 python3(3.9)로 돌려야 의미가 있다. 네트워크는 쓰지 않는다.
"""

import contextlib
import importlib.util
import io
import json
import re
import shutil
import subprocess
import tempfile
import unittest
from pathlib import Path

SCRIPTS = Path(__file__).resolve().parent
CONSTANTS = SCRIPTS.parent / "src" / "lib" / "utils" / "law-constants.ts"


def load():
    spec = importlib.util.spec_from_file_location("detector", SCRIPTS / "amendment-detector.py")
    module = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(module)
    return module


def row(law_id, mst, promulgated, enforced, status="현행"):
    return {"법령ID": law_id, "법령일련번호": mst, "공포일자": promulgated, "시행일자": enforced,
            "공포번호": "1", "제개정구분명": "일부개정", "현행연혁코드": status}


class DetectorTest(unittest.TestCase):
    def setUp(self):
        self.d = load()
        self.tmp = Path(tempfile.mkdtemp())
        self.addCleanup(shutil.rmtree, self.tmp)
        self.d.COMPARE_DIR = self.tmp
        self.d.LOG_DIR = self.tmp / "logs"
        self.law = {"id": "x", "lawId": "000030", "mst": "100", "name": "어떤법"}

    def compare(self, *dates):
        (self.tmp / "x.json").write_text(json.dumps({str(i): {"amendmentDate": d} for i, d in enumerate(dates)}))

    def run_main(self, rows):
        self.d.load_laws = lambda: [self.law]

        def fetch(law):
            if isinstance(rows, Exception):
                raise rows
            return rows

        self.d.fetch_versions = fetch
        out = io.StringIO()
        with contextlib.redirect_stdout(out), self.assertRaises(SystemExit) as e:
            self.d.main()
        return e.exception.code, out.getvalue()

    def test_law_list_matches_web_app(self):
        ids = re.findall(r'^    id: "([^"]+)"', CONSTANTS.read_text(), re.M)
        self.assertIn("aidc", ids)
        self.assertEqual([law["id"] for law in self.d.load_laws()], ids)

    def test_no_change(self):
        self.compare("2025-01-01")
        code, _ = self.run_main([row("000030", "100", "20250101", "20250701")])
        self.assertEqual(code, 0)

    def test_new_amendments_are_all_reported_once(self):
        self.compare("2025-01-01")
        code, out = self.run_main([
            row("000030", "103", "20260929", "20270401", "시행예정"),
            row("000030", "102", "20260331", "20261001"),
            row("000030", "102", "20260331", "20260701", "연혁"),
            row("000030", "100", "20250101", "20250701", "연혁"),
        ])
        self.assertEqual(code, 1)
        self.assertIn("2026-09-29", out)
        self.assertEqual(out.count("공포 2026-03-31"), 1)

    def test_law_without_compare_data_uses_stored_version(self):
        self.compare()
        same = [row("000030", "100", "20260909", "20270310", "시행예정")]
        self.assertEqual(self.run_main(same)[0], 0)
        self.assertEqual(self.run_main([row("000030", "101", "20261201", "20270310", "시행예정")] + same)[0], 1)

    def test_lookup_failure_is_an_error_not_no_change(self):
        self.compare("2025-01-01")
        code, out = self.run_main(OSError("연결 끊김"))
        self.assertEqual(code, 2)
        self.assertNotIn("변경 없음", out)

    def test_empty_result_is_an_error(self):
        self.compare("2025-01-01")
        self.assertEqual(self.run_main([])[0], 2)


class WrapperTest(unittest.TestCase):
    """check-amendments.sh 가 감지기의 종료 코드를 그대로 전하는지 본다."""

    def run_wrapper(self, code):
        with tempfile.TemporaryDirectory() as t:
            scripts = Path(t) / "scripts"
            scripts.mkdir()
            shutil.copy(SCRIPTS / "check-amendments.sh", scripts)
            (scripts / "amendment-detector.py").write_text(f"import sys; print('감지기 출력'); sys.exit({code})")
            return subprocess.run(["/bin/bash", str(scripts / "check-amendments.sh")], capture_output=True, text=True,
                                  env={"HOME": t, "PATH": "/usr/bin:/bin"}, timeout=30)

    def test_exit_codes(self):
        for code in (0, 1, 2):
            with self.subTest(code=code):
                r = self.run_wrapper(code)
                self.assertEqual(r.returncode, code, r.stdout)
                self.assertIn("감지기 출력", r.stdout)
                self.assertEqual("변경 없음" in r.stdout, code == 0)

    def test_does_not_start_claude(self):
        text = (SCRIPTS / "check-amendments.sh").read_text()
        self.assertIsNone(re.search(r"^\s*claude\b", text, re.M))


if __name__ == "__main__":
    unittest.main()
