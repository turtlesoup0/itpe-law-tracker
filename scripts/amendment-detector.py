#!/usr/bin/env python3
"""
법령 개정 감지 스크립트 (읽기 전용)
- 웹 앱의 법령 목록(law-constants.ts)을 그대로 읽는다
- 법제처 DRF API 에서 법령별 연혁·현행·시행예정 버전을 조회한다
- 로컬 신구대조 데이터(compare/*.json)의 최신 공포일보다 새로운 개정을 출력한다
- 종료코드: 0=변경없음, 1=새 개정 감지, 2=조회 실패가 하나라도 있음

cron 은 시스템 python3(3.9)로 실행한다.
"""

from __future__ import annotations

import json
import re
import sys
import time
import urllib.parse
import urllib.request
from datetime import datetime
from pathlib import Path

PROJECT_ROOT = Path(__file__).resolve().parent.parent
CONSTANTS = PROJECT_ROOT / "src" / "lib" / "utils" / "law-constants.ts"
COMPARE_DIR = PROJECT_ROOT / "src" / "lib" / "data" / "compare"
LOG_DIR = PROJECT_ROOT / "scripts" / "logs"

# src/lib/mcp/law-api.ts 와 같은 인증 방식. Referer 가 없으면 OC 와 무관하게 거부된다 (LR-011).
API_URL = "https://www.law.go.kr/DRF/lawSearch.do"
OC = "itpe_law_follower"
HEADERS = {"Referer": "https://www.law.go.kr/", "User-Agent": "Mozilla/5.0"}
PAGE_SIZE = 100


def load_laws() -> list[dict]:
    """law-constants.ts 에서 추적 대상 법령을 읽는다. 형식이 바뀌어 일부만 읽히면 멈춘다."""
    text = CONSTANTS.read_text(encoding="utf-8")
    laws = [
        dict(zip(("id", "lawId", "mst", "fullName", "name"), found))
        for found in re.findall(
            r'id: "([^"]+)",\s*lawId: "(\d+)",\s*mst: "(\d+)",\s*name: "([^"]+)",\s*shortName: "([^"]+)"', text)
    ]
    expected = len(re.findall(r"\blawId: \"", text))
    if not laws or len(laws) != expected:
        raise ValueError(f"법령 목록을 {expected}개 중 {len(laws)}개만 읽음: {CONSTANTS}")
    return laws


def _get(params: dict, attempts: int = 3) -> dict:
    url = f"{API_URL}?{urllib.parse.urlencode(params)}"
    for attempt in range(attempts):
        try:
            with urllib.request.urlopen(urllib.request.Request(url, headers=HEADERS), timeout=20) as resp:
                return json.loads(resp.read())["LawSearch"]
        except (OSError, ValueError, KeyError):
            if attempt == attempts - 1:
                raise
            time.sleep(2 * (attempt + 1))
    raise AssertionError("unreachable")


def fetch_versions(law: dict) -> list[dict]:
    """법령ID 가 같은 모든 버전(연혁·현행·시행예정)을 가져온다."""
    versions, seen, page = [], 0, 1
    while True:
        data = _get({"OC": OC, "target": "eflaw", "type": "JSON", "query": law["fullName"],
                     "display": PAGE_SIZE, "page": page})
        rows = data.get("law") or []
        rows = [rows] if isinstance(rows, dict) else rows
        versions += [r for r in rows if r.get("법령ID") == law["lawId"]]
        seen += len(rows)
        if not rows or seen >= int(data.get("totalCnt", 0)):
            return versions
        page += 1


def iso(yyyymmdd: str) -> str:
    return f"{yyyymmdd[:4]}-{yyyymmdd[4:6]}-{yyyymmdd[6:]}"


def local_latest(law: dict, versions: list[dict]) -> str:
    """이미 반영한 최신 공포일. 신구대조가 비어 있으면 저장된 버전(mst)의 공포일을 쓴다."""
    data = json.loads((COMPARE_DIR / f"{law['id']}.json").read_text(encoding="utf-8"))
    dates = [e["amendmentDate"] for e in data.values() if e.get("amendmentDate")]
    if dates:
        return max(dates)
    stored = [iso(v["공포일자"]) for v in versions if v["법령일련번호"] == law["mst"]]
    if not stored:
        raise ValueError(f"저장된 버전(mst={law['mst']})을 법제처 목록에서 찾지 못함")
    return stored[0]


def check(law: dict) -> dict:
    versions = fetch_versions(law)
    if not versions:
        raise ValueError("법제처 조회 결과가 비어 있음")
    latest = local_latest(law, versions)
    amendments = {}
    for v in versions:
        if iso(v["공포일자"]) <= latest:
            continue
        # 시행일이 여러 개인 개정은 버전이 여러 줄로 온다
        entry = amendments.setdefault(v["법령일련번호"], {
            "mst": v["법령일련번호"], "promulgated": iso(v["공포일자"]), "law_no": v["공포번호"],
            "type": v["제개정구분명"], "enforced": []})
        entry["enforced"] = sorted(set(entry["enforced"]) | {iso(v["시행일자"])})
    return {"id": law["id"], "name": law["name"], "local_latest": latest,
            "status": "new_amendment" if amendments else "no_change",
            "amendments": sorted(amendments.values(), key=lambda a: a["promulgated"])}


def main():
    now = datetime.now()
    laws = load_laws()
    print(f"[{now.isoformat(timespec='seconds')}] 법령 {len(laws)}개 확인")

    results = []
    for law in laws:
        try:
            result = check(law)
        except Exception as e:  # 한 법령이 실패해도 나머지는 확인하고, 끝에서 종료코드 2 로 알린다
            result = {"id": law["id"], "name": law["name"], "status": "error", "error": f"{type(e).__name__}: {e}"}
            print(f"  !! {law['name']}: 조회 실패 — {result['error']}")
        else:
            if result["amendments"]:
                print(f"  ** {law['name']}: 새 개정 {len(result['amendments'])}건 (반영된 최신 공포일 {result['local_latest']})")
                for a in result["amendments"]:
                    print(f"     - 공포 {a['promulgated']} 제{a['law_no']}호 {a['type']}, 시행 {', '.join(a['enforced'])}")
            else:
                print(f"  {law['name']}: 그대로 (공포 {result['local_latest']})")
        results.append(result)

    errors = [r for r in results if r["status"] == "error"]
    changed = [r for r in results if r["status"] == "new_amendment"]
    LOG_DIR.mkdir(parents=True, exist_ok=True)
    log_file = LOG_DIR / f"check-{now.strftime('%Y%m%d-%H%M%S')}.json"
    log_file.write_text(json.dumps({"checked_at": now.isoformat(), "results": results}, ensure_ascii=False, indent=2),
                        encoding="utf-8")
    print(f"새 개정 {len(changed)}개 법령, 조회 실패 {len(errors)}개. 상세: {log_file}")
    sys.exit(2 if errors else 1 if changed else 0)


if __name__ == "__main__":
    main()
