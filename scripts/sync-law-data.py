#!/usr/bin/env python3
"""
법령 데이터를 법제처 원문으로 채우고 대조한다.

  scripts/sync-law-data.py sync privacy ai-basic   # 조문·신구대조·3단비교·개정이력 갱신
  scripts/sync-law-data.py verify [id ...]         # 저장된 조문이 현행 원문과 같은지 확인 (다르면 종료코드 1)

원문은 요약하거나 고쳐 쓰지 않는다. 빼는 것은 <개정 …>, [본조신설 …] 같은 연혁 표시뿐이다.
해설(commentary)은 조문이 그대로일 때만 남기고, 바뀌거나 없는 조문은 목록으로 알려 준다.
"""

from __future__ import annotations

import argparse
import fcntl
import importlib.util
import json
import re
import sys
import time
import urllib.parse
import urllib.request
from pathlib import Path

SCRIPTS = Path(__file__).resolve().parent
_spec = importlib.util.spec_from_file_location("detector", SCRIPTS / "amendment-detector.py")
detector = importlib.util.module_from_spec(_spec)
_spec.loader.exec_module(detector)

DATA = SCRIPTS.parent / "src" / "lib" / "data"
SERVICE_URL = "https://www.law.go.kr/DRF/lawService.do"
# 개정이력에 담는 범위: 2023년 이후 공포분 + 제정 + 데이터 3법(2020-02-04)
HISTORY_FROM = "20230101"
HISTORY_ALWAYS = {"20200204"}
# 이름이 바뀐 법령의 옛 이름 (법제처 검색은 이름으로만 되므로, 없으면 옛 연혁이 빠진다)
FORMER_NAMES = {"ai-data-admin": ["데이터기반행정 활성화에 관한 법률"]}

CIRCLED = "①②③④⑤⑥⑦⑧⑨⑩⑪⑫⑬⑭⑮⑯⑰⑱⑲⑳㉑㉒㉓㉔㉕㉖㉗㉘㉙㉚"


# ---------------------------------------------------------------------------
# 공통
# ---------------------------------------------------------------------------

def service(**params) -> dict:
    url = f"{SERVICE_URL}?{urllib.parse.urlencode(dict(params, OC=detector.OC, type='JSON'))}"
    for attempt in range(3):
        try:
            with urllib.request.urlopen(urllib.request.Request(url, headers=detector.HEADERS), timeout=40) as resp:
                return json.loads(resp.read())
        except (OSError, ValueError):
            if attempt == 2:
                raise
            time.sleep(2 * (attempt + 1))
    raise AssertionError("unreachable")


def as_list(value) -> list:
    return [] if value is None else value if isinstance(value, list) else [value]


def flat(value) -> str:
    """API 가 여러 줄을 (중첩) 배열로 주는 경우가 있어 줄바꿈으로 잇는다."""
    if isinstance(value, list):
        return "\n".join(flat(v) for v in value)
    return value.strip() if isinstance(value, str) else ""


def strip_notes(text: str) -> str:
    """연혁 표시만 지운다. 본문의 꺾쇠·대괄호는 건드리지 않는다."""
    text = re.sub(r"\s*<(?:개정|신설|삭제|전문개정|제목개정|단서신설|후단신설)?[\s\d.,ㆍ·]*(?:,?\s*(?:개정|신설)?\s*\d{4}[\d.,\s]*)*>", "", text)
    text = re.sub(r"\s*\[(?:본조신설|전문개정|제목개정|종전|제\d+조[^\]]{0,40}에서 이동)[^\]]*\]", "", text)
    return text.strip()


def circle_numbers(text: str) -> str:
    """법제처는 16항부터 <16> 처럼 적는다. 줄 맨 앞의 것만 원문자로 바꾼다."""
    return re.sub(r"^<(\d+)>", lambda m: CIRCLED[int(m.group(1)) - 1], text)


def jo_name(article: dict) -> str:
    branch = article.get("조문가지번호")
    return f"제{article['조문번호']}조" + (f"의{branch}" if branch else "")


def label(number: str, branch: str | None) -> str:
    return number.strip().rstrip(".") + (f"의{branch}" if branch else "")


# ---------------------------------------------------------------------------
# 조문
# ---------------------------------------------------------------------------

def convert_ho(raw: dict) -> dict:
    number = label(raw["호번호"], raw.get("호가지번호"))
    ho = {"number": number, "content": re.sub(rf"^{re.escape(number)}\.\s*", "", strip_notes(flat(raw.get("호내용"))))}
    mok = [
        {"number": label(m["목번호"], m.get("목가지번호")),
         "content": re.sub(r"^[가-힣](?:의\d+)?\.\s*", "", strip_notes(flat(m.get("목내용"))))}
        for m in as_list(raw.get("목"))
    ]
    return {**ho, "mok": mok} if mok else ho


def convert_article(raw: dict) -> dict:
    jo = jo_name(raw)
    text = flat(raw["조문내용"])
    if re.match(rf"^{jo}\s*삭제", text):
        return {"jo": jo, "title": "삭제", "content": "삭제", "status": "deleted"}

    title = flat(raw.get("조문제목"))
    body = strip_notes(text)
    head = f"{jo}({title})" if title else jo
    if not body.startswith(head):
        raise ValueError(f"{jo}: 조문 머리말이 예상과 다름: {body[:60]}")
    article = {"jo": jo, "title": title, "content": body[len(head):].strip()}

    hangs = []
    for raw_hang in as_list(raw.get("항")):
        hos = [convert_ho(h) for h in as_list(raw_hang.get("호"))]
        if not raw_hang.get("항번호"):  # 항 없이 호가 바로 오는 조문
            article["ho"] = hos
            continue
        circled = circle_numbers(raw_hang["항번호"].strip())[0]
        hang = {"number": label(str(CIRCLED.index(circled) + 1), raw_hang.get("항가지번호")),
                "content": strip_notes(circle_numbers(flat(raw_hang.get("항내용")))).lstrip(circled).strip()}
        if hos:
            hang["ho"] = hos
        hangs.append(hang)
    if hangs:
        article["hang"] = hangs
    return article


def raw_articles(law_json: dict) -> list[dict]:
    return [a for a in as_list(law_json["조문"]["조문단위"]) if a["조문여부"] == "조문"]


def squash(text: str) -> str:
    return re.sub(r"\s+", "", text)


def source_text(raw: dict) -> str:
    """변환을 거치지 않은 원문 한 덩어리 (대조용)."""
    parts = [flat(raw["조문내용"])]
    for hang in as_list(raw.get("항")):
        parts.append(flat(hang.get("항내용")))
        for ho in as_list(hang.get("호")):
            parts.append(flat(ho.get("호내용")))
            parts += [flat(m.get("목내용")) for m in as_list(ho.get("목"))]
    return squash("".join(strip_notes(circle_numbers(p)) for p in parts))


def stored_text(article: dict) -> str:
    """저장된 조문을 화면에 보이는 번호까지 붙여 원문 모양으로 되돌린다."""
    if article["title"] == "삭제":
        return squash(f"{article['jo']}삭제")

    def ho_text(ho):
        return f"{ho['number']}.{ho['content']}" + "".join(f"{m['number']}.{m['content']}" for m in ho.get("mok", []))

    out = f"{article['jo']}({article['title']}){article['content']}"
    for hang in article.get("hang", []):
        n = re.match(r"\d+", hang["number"])
        out += (CIRCLED[int(n.group()) - 1] if n else hang["number"]) + hang["content"]
        out += "".join(ho_text(h) for h in hang.get("ho", []))
    return squash(out + "".join(ho_text(h) for h in article.get("ho", [])))


def diff_articles(stored: list[dict], raws: list[dict]) -> list[str]:
    source = {jo_name(r): source_text(r) for r in raws}
    source = {jo: squash(f"{jo}삭제") if re.match(rf"^{jo}삭제", t) else t for jo, t in source.items()}
    mine = {a["jo"]: stored_text(a) for a in stored}
    return [jo for jo in list(source) + [j for j in mine if j not in source] if source.get(jo) != mine.get(jo)]


def plain(article: dict) -> str:
    """조문을 줄바꿈 있는 글로 (3단비교 표시용)."""
    lines = [article["content"]] if article["content"] else []

    def add_ho(ho):
        lines.append(f"{ho['number']}. {ho['content']}")
        lines.extend(f"  {m['number']}. {m['content']}" for m in ho.get("mok", []))

    for ho in article.get("ho", []):
        add_ho(ho)
    for hang in article.get("hang", []):
        lines.append(f"{CIRCLED[int(re.match(r'[0-9]+', hang['number']).group()) - 1]} {hang['content']}")
        for ho in hang.get("ho", []):
            add_ho(ho)
    return "\n".join(lines)


# ---------------------------------------------------------------------------
# 버전 선택
# ---------------------------------------------------------------------------

def all_versions(law: dict) -> list[dict]:
    """옛 이름으로 공포된 버전까지 모두."""
    versions = detector.fetch_versions(law)
    seen = {(v["법령일련번호"], v["시행일자"]) for v in versions}
    for name in FORMER_NAMES.get(law["id"], []):
        for v in detector.fetch_versions(dict(law, fullName=name)):
            if (v["법령일련번호"], v["시행일자"]) not in seen:
                seen.add((v["법령일련번호"], v["시행일자"]))
                versions.append(v)
    return versions


def current_version(versions: list[dict]) -> dict:
    """현행. 아직 시행 전인 법률이면 가장 먼저 시행될 버전."""
    for v in versions:
        if v["현행연혁코드"] == "현행":
            return v
    return min(versions, key=lambda v: v["시행일자"])


def fetch_law(version: dict) -> dict:
    data = service(target="eflaw", MST=version["법령일련번호"], efYd=version["시행일자"])["법령"]
    if data["기본정보"]["시행일자"] != version["시행일자"]:
        raise ValueError(f"요청한 시행일 {version['시행일자']} 과 다른 버전이 옴: {data['기본정보']['시행일자']}")
    return data


# ---------------------------------------------------------------------------
# 신구대조·개정이력
# ---------------------------------------------------------------------------

def amendment_id(law_id: str, version: dict) -> str:
    return f"amd-{law_id}-{version['공포일자']}-{version['법령일련번호']}"  # 최신이 이름순 마지막이 되게


def reason_text(law_json: dict) -> str:
    block = law_json.get("제개정이유") or {}
    lines = [re.sub(r"[ \t]+", " ", line).strip() for line in flat(block.get("제개정이유내용")).split("\n")]
    text = re.sub(r"\n{3,}", "\n\n", "\n".join(lines)).strip()
    return re.sub(r"^\[[^\]]+\]\s*", "", re.split(r"\n?<법제처 제공>", text)[0]).strip()


def reason_summary(reason: str) -> str:
    """개정이유 문단만 (주요내용 목록 앞까지). 문장은 원문 그대로."""
    body = re.sub(r"^◇[^\n]*\n", "", reason)
    body = re.split(r"\n\s*(?:◇|가\.)\s*", body)[0]
    return re.sub(r"\s+", " ", body).strip()


def clean_row(text: str) -> str:
    text = strip_notes(re.sub(r"</?P>", "", text))
    # API 가 붙여 보내는 호·목 앞에 줄바꿈을 넣는다
    text = re.sub(r"(?<=[가-힣.」)])(?<!\d의)(?=\d{1,2}(?:의\d+)?\. )", "\n", text)
    return re.sub(r"[ \t]+", " ", text).strip()


def compare_items(data: dict, version: dict) -> list[dict]:
    service_data = data.get("OldAndNewService") or {}
    olds = as_list((service_data.get("구조문목록") or {}).get("조문"))
    news = as_list((service_data.get("신조문목록") or {}).get("조문"))
    if len(olds) != len(news):
        raise ValueError(f"신구조문 줄 수가 다름: {len(olds)} / {len(news)}")

    items, jo, hang = [], "", ""
    for old_raw, new_raw in zip(olds, news):
        old, new = clean_row(old_raw.get("content", "")), clean_row(new_raw.get("content", ""))
        for text in (old, new):
            m = re.match(r"제\d+조(?:의\d+)?", text)
            if m:
                jo, hang = m.group(), ""
            h = re.match(rf"(?:제\d+조(?:의\d+)?(?:\([^)]*\))?\s*)?([{CIRCLED}])", text)
            if h:
                hang = f"제{CIRCLED.index(h.group(1)) + 1}항"
        added = bool(re.fullmatch(r"<신\s*설>", old))
        removed = bool(re.fullmatch(r"<삭\s*제>", new)) or bool(re.search(r"^\S{0,12}\s*<삭\s*제>$", new))
        if not added and not removed and squash(old) == squash(new):
            continue
        if re.search(r"\(생\s*략\)$", old) and re.search(r"\(현행과\s*같음\)$", new):
            continue
        items.append({
            "articleNo": jo + hang,
            "oldText": "" if added else old,
            "newText": "" if removed else new,
            "changeType": "신설" if added else "삭제" if removed else "변경",
            "amendmentDate": detector.iso(version["공포일자"]),
            "enforcementDate": detector.iso(version["시행일자"]),
        })
    return items


def article_key(text: str) -> str:
    """'제31조의2(…) 제2항 후단' → '제31조의2제2항'"""
    jo, hang = re.search(r"제\d+조(?:의\d+)?", text), re.search(r"제\d+항", text)
    circled = re.search(f"[{CIRCLED}]", text)
    return (jo.group() if jo else "") + (hang.group() if hang else f"제{CIRCLED.index(circled.group()) + 1}항" if circled else "")


def build_history(law_id: str, versions: list[dict], old_compare: dict) -> tuple[list[dict], dict]:
    by_mst = {}
    for v in versions:  # 한 개정이 여러 날에 나눠 시행되면 가장 이른 시행일을 쓴다
        kept = by_mst.get(v["법령일련번호"])
        if not kept or v["시행일자"] < kept["시행일자"]:
            by_mst[v["법령일련번호"]] = v
    chosen = [v for v in by_mst.values()
              if v["공포일자"] >= HISTORY_FROM or v["공포일자"] in HISTORY_ALWAYS or v["제개정구분명"] == "제정"]
    chosen.sort(key=lambda v: (v["공포일자"], v["법령일련번호"]), reverse=True)

    old_by_mst = {}
    for entry in old_compare.values():
        old_by_mst.setdefault(entry.get("mst"), []).append(entry)

    amendments, compare = [], {}
    for v in chosen:
        mst, amd = v["법령일련번호"], amendment_id(law_id, v)
        reason = reason_text(fetch_law(v))
        dates = sorted({detector.iso(x["시행일자"]) for x in versions if x["법령일련번호"] == mst})
        summary = reason_summary(reason) or f"{v['제개정구분명']} (법제처에 등록된 제·개정이유 없음)"
        if len(dates) > 1:
            summary += f" [나누어 시행: {', '.join(dates)}]"
        amendments.append({"id": amd, "lawId": law_id, "date": detector.iso(v["공포일자"]), "type": v["제개정구분명"],
                           "summary": summary, "enforcementDate": dates[0]})
        if v["제개정구분명"] == "제정":
            continue
        items = compare_items(service(target="oldAndNew", MST=mst), v)
        if not items:
            print(f"    신구대조 자료 없음: {detector.iso(v['공포일자'])} {v['제개정구분명']}")
            continue
        meta, notes = {}, {}
        for entry in old_by_mst.get(mst, []):
            meta.update(entry.get("changeMeta") or {})
            for item in entry["items"]:
                if item.get("summary"):
                    notes.setdefault(article_key(item["articleNo"]), []).append(item["summary"])
        for key, found in notes.items():  # 기존 요약은 같은 조·항에 하나씩만 있을 때 이어받는다
            same = [i for i in items if i["articleNo"] == key]
            if len(found) == 1 and len(same) == 1:
                same[0]["summary"] = found[0]
        compare[amd] = {"amendmentDate": detector.iso(v["공포일자"]), "enforcementDate": dates[0],
                        "lawNo": f"제{v['공포번호']}호", "mst": mst, "amendmentType": v["제개정구분명"],
                        "amendmentReason": reason, "items": items, "changeMeta": meta}
    return amendments, compare


# ---------------------------------------------------------------------------
# 3단비교
# ---------------------------------------------------------------------------

def build_three_tier(own_name: str, articles: list[dict], mst: str) -> list[dict]:
    root = service(target="thdCmp", MST=mst, knd="2").get("LspttnThdCmpLawXService") or {}
    laws = as_list((root.get("위임조문삼단비교") or {}).get("법률조문"))
    texts, seen, rows = {}, set(), []
    own = {a["jo"]: a for a in articles}

    def jo_of(item):
        branch = int(item.get("조가지번호") or 0)
        return f"제{int(item['조번호'])}조" + (f"의{branch}" if branch else "")

    def lower(item):
        name = item["법령명"]
        if name not in texts:
            found = [r for r in as_list(detector._get({"OC": detector.OC, "target": "law", "type": "JSON", "query": name,
                                                       "display": 100}).get("law")) if r["법령명한글"] == name]
            texts[name] = {jo_name(r): convert_article(r)
                           for r in raw_articles(service(target="law", ID=found[0]["법령ID"])["법령"])} if found else {}
        art = texts[name].get(jo_of(item))
        kind = next((k for k in ("시행규칙", "시행령") if name == f"{own_name} {k}"), name)
        return f"{kind} {item['조제목']}", plain(art) if art else flat(item.get("조내용"))

    for item in laws:
        decrees, rules = as_list(item.get("시행령조문")), as_list(item.get("시행규칙조문"))
        jo = jo_of(item)
        if not (decrees or rules) or jo not in own:
            continue
        for i in range(max(len(decrees), len(rules))):
            row = {"lawJo": f"{jo} ({own[jo]['title']})",
                   "lawContent": "(위와 같음)" if jo in seen else plain(own[jo])}
            seen.add(jo)
            if i < len(decrees):
                row["decreeJo"], row["decreeContent"] = lower(decrees[i])
            if i < len(rules):
                row["ruleJo"], row["ruleContent"] = lower(rules[i])
            rows.append(row)
    if not laws:  # 시행 전이라 시행령이 없는 법률: 위임하는 조문만 보여 준다
        rows = [{"lawJo": f"{a['jo']} ({a['title']})", "lawContent": plain(a), "decreeJo": "시행령 없음",
                 "decreeContent": "법제처에 등록된 시행령이 아직 없습니다."} for a in articles if "대통령령" in plain(a)]
    return rows


# ---------------------------------------------------------------------------
# 명령
# ---------------------------------------------------------------------------

def read(path: Path, default):
    return json.loads(path.read_text(encoding="utf-8")) if path.exists() else default


def write(path: Path, value) -> None:
    path.parent.mkdir(parents=True, exist_ok=True)
    path.write_text(json.dumps(value, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")


def sync(law: dict) -> None:
    versions = all_versions(law)
    now = current_version(versions)
    raws = raw_articles(fetch_law(now))
    articles = [convert_article(r) for r in raws]
    wrong = diff_articles(articles, raws)
    if wrong:
        raise ValueError(f"변환 결과가 원문과 다름: {wrong}")

    # 해설: 저장돼 있던 버전과 지금 조문이 같을 때만 물려받는다
    path = DATA / "articles" / f"{law['id']}.json"
    old = {a["jo"]: a for a in read(path, [])}
    stored = [v for v in versions if v["법령일련번호"] == law["mst"]]
    before = {}
    if stored:
        base = min(stored, key=lambda v: abs(int(v["시행일자"]) - int(now["시행일자"])))
        before = {jo_name(r): source_text(r) for r in raw_articles(fetch_law(base))}
    todo = []
    for raw, article in zip(raws, articles):
        if article["title"] == "삭제":
            continue
        kept = old.get(article["jo"], {}).get("commentary")
        if kept and before.get(article["jo"]) == source_text(raw):
            article["commentary"] = kept
        else:
            todo.append(article["jo"])

    amendments, compare = build_history(law["id"], versions, read(DATA / "compare" / f"{law['id']}.json", {}))
    three_tier = build_three_tier(law["fullName"], articles, now["법령일련번호"])

    write(path, articles)
    write(DATA / "compare" / f"{law['id']}.json", compare)
    write(DATA / "three-tier" / f"{law['id']}.json", three_tier)
    with open(DATA / "amendments.json", "a") as lock:  # 여러 법령을 동시에 돌려도 공용 파일이 섞이지 않게
        fcntl.flock(lock, fcntl.LOCK_EX)
        everything = json.loads((DATA / "amendments.json").read_text(encoding="utf-8") or "{}")
        everything[law["id"]] = amendments
        write(DATA / "amendments.json", dict(sorted(everything.items())))
        if now["법령일련번호"] != law["mst"]:
            text = detector.CONSTANTS.read_text(encoding="utf-8")
            detector.CONSTANTS.write_text(text.replace(f'mst: "{law["mst"]}"', f'mst: "{now["법령일련번호"]}"'), encoding="utf-8")
    print(f"  {law['name']}: 조문 {len(articles)} · 개정이력 {len(amendments)} · 신구대조 {len(compare)} · 3단비교 {len(three_tier)}"
          f" (시행 {detector.iso(now['시행일자'])}, mst {now['법령일련번호']})")
    print(f"    해설 필요 {len(todo)}: {' '.join(todo)}")


def verify(law: dict) -> bool:
    now = current_version(detector.fetch_versions(law))
    stored = read(DATA / "articles" / f"{law['id']}.json", [])
    wrong = diff_articles(stored, raw_articles(fetch_law(now)))
    missing = [a["jo"] for a in stored if a["title"] != "삭제" and not a.get("commentary")]
    print(f"  {'OK ' if not wrong and not missing else '!! '}{law['name']}: 조문 {len(stored)}"
          + (f", 원문과 다름 {len(wrong)}: {' '.join(wrong)}" if wrong else ", 원문과 같음")
          + (f", 해설 없음 {len(missing)}: {' '.join(missing)}" if missing else ""))
    return not wrong and not missing


def main():
    parser = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    parser.add_argument("command", choices=["sync", "verify"])
    parser.add_argument("ids", nargs="*")
    args = parser.parse_args()
    laws = detector.load_laws()
    unknown = set(args.ids) - {law["id"] for law in laws}
    if unknown or (args.command == "sync" and not args.ids):
        parser.error(f"법령 id 를 확인하세요: {', '.join(unknown) or '(없음)'}")
    laws = [law for law in laws if not args.ids or law["id"] in args.ids]
    if args.command == "sync":
        for law in laws:
            sync(law)
    elif not all([verify(law) for law in laws]):
        sys.exit(1)


if __name__ == "__main__":
    main()
