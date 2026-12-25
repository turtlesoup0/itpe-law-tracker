"""법령 원문 변환 테스트. 실행: /usr/bin/python3 scripts/test_sync_law_data.py (네트워크 없음)"""

import importlib.util
import unittest
from pathlib import Path

spec = importlib.util.spec_from_file_location("sync", Path(__file__).resolve().parent / "sync-law-data.py")
s = importlib.util.module_from_spec(spec)
spec.loader.exec_module(s)

RAW = {
    "조문번호": "8", "조문가지번호": "2", "조문여부": "조문", "조문제목": "기능",
    "조문내용": "제8조의2(기능)",
    "항": [
        {"항번호": "①", "항내용": "① 위원회는 다음 각 호의 사항을 심의한다. <개정 2026.1.20, 2026.3.1>", "호": [
            {"호번호": "1.", "호내용": "1. 기본계획"},
            {"호번호": "1.", "호가지번호": "2", "호내용": "1의2. 다음 각 목의 정책", "목": [
                {"목번호": "가.", "목내용": [["가. 전략", "  1) 세부"]]}]}]},
        {"항번호": "②", "항내용": "② <신설 2026.1.20> 위원회는 권고할 수 있다."},
    ],
}


class ConvertTest(unittest.TestCase):
    def test_structure(self):
        a = s.convert_article(RAW)
        self.assertEqual((a["jo"], a["title"], a["content"]), ("제8조의2", "기능", ""))
        self.assertEqual([h["number"] for h in a["hang"]], ["1", "2"])
        self.assertEqual(a["hang"][0]["content"], "위원회는 다음 각 호의 사항을 심의한다.")
        self.assertEqual(a["hang"][0]["ho"][1]["number"], "1의2")
        self.assertEqual(a["hang"][0]["ho"][1]["mok"], [{"number": "가", "content": "전략\n1) 세부"}])
        self.assertEqual(s.diff_articles([a], [RAW]), [])

    def test_paraphrased_article_is_reported(self):
        a = s.convert_article(RAW)
        a["hang"][0]["content"] = "위원회는 기본계획 등을 심의한다."
        self.assertEqual(s.diff_articles([a], [RAW]), ["제8조의2"])

    def test_dropped_item_and_missing_article_are_reported(self):
        a = s.convert_article(RAW)
        del a["hang"][0]["ho"]
        self.assertEqual(s.diff_articles([a], [RAW]), ["제8조의2"])
        self.assertEqual(s.diff_articles([], [RAW]), ["제8조의2"])

    def test_deleted_and_plain_articles(self):
        gone = {"조문번호": "9", "조문여부": "조문", "조문내용": "제9조 삭제 <2020.2.4>"}
        self.assertEqual(s.convert_article(gone)["title"], "삭제")
        self.assertEqual(s.diff_articles([s.convert_article(gone)], [gone]), [])
        ho_only = {"조문번호": "2", "조문여부": "조문", "조문제목": "정의", "조문내용": "제2조(정의) 뜻은 다음과 같다.",
                   "항": {"호": [{"호번호": "1.", "호내용": "1. \"망\"이란 <법률>을 말한다."}]}}
        a = s.convert_article(ho_only)
        self.assertNotIn("hang", a)
        self.assertEqual(a["ho"][0]["content"], "\"망\"이란 <법률>을 말한다.")


    def test_sixteenth_paragraph(self):
        raw = {"조문번호": "85", "조문여부": "조문", "조문제목": "휴가", "조문내용": "제85조(휴가)",
               "항": [{"항번호": "<16>", "항내용": "<16> 휴가를 쓸 수 있다. <신설 2020.2.3, 2024.7.9>"}]}
        a = s.convert_article(raw)
        self.assertEqual(a["hang"], [{"number": "16", "content": "휴가를 쓸 수 있다."}])
        self.assertEqual(s.diff_articles([a], [raw]), [])


class CompareTest(unittest.TestCase):
    V = {"공포일자": "20260310", "시행일자": "20260911"}

    def items(self, *rows):
        wrap = lambda i: {"조문": [{"no": str(n), "content": r[i]} for n, r in enumerate(rows)]}
        return s.compare_items({"OldAndNewService": {"구조문목록": wrap(0), "신조문목록": wrap(1)}}, self.V)

    def test_rows(self):
        items = self.items(
            ("제23조(민감정보) ① (생  략)", "제23조(민감정보) ① (현행과 같음)"),
            ("② 정보가 <P>훼손되지</P> 아니하도록", "② 정보가 <P>유출등이 되지</P> 아니하도록"),
            ("<P><신  설></P>", "<P>제30조의3(책임) 대표자는 책임진다.</P>"),
            ("<P>5. 옛 업무</P>", "<P><삭  제></P>"),
        )
        self.assertEqual([(i["articleNo"], i["changeType"]) for i in items],
                         [("제23조제2항", "변경"), ("제30조의3", "신설"), ("제30조의3", "삭제")])
        self.assertEqual(items[0]["newText"], "② 정보가 유출등이 되지 아니하도록")
        self.assertEqual((items[1]["oldText"], items[2]["newText"]), ("", ""))


    def test_line_breaks_keep_branch_numbers(self):
        self.assertEqual(s.clean_row("업무를 수행한다.1. 계획<개정 2026.1.1>2. 점검"), "업무를 수행한다.\n1. 계획\n2. 점검")
        self.assertEqual(s.clean_row("6의3. 이용에 관한 사항"), "6의3. 이용에 관한 사항")

    def test_article_key(self):
        self.assertEqual(s.article_key("제31조의2(국내대리인의 지정) 제2항 후단"), "제31조의2제2항")
        self.assertEqual(s.article_key("제54조①"), "제54조제1항")


class VersionTest(unittest.TestCase):
    def test_current_version(self):
        pending = {"현행연혁코드": "시행예정", "시행일자": "20270401"}
        now = {"현행연혁코드": "현행", "시행일자": "20261002"}
        self.assertIs(s.current_version([pending, now]), now)
        self.assertIs(s.current_version([pending]), pending)


if __name__ == "__main__":
    unittest.main()
