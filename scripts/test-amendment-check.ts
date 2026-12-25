/**
 * 사이트 개정 감지 회귀 테스트 — 실행: npx tsx --test scripts/test-amendment-check.ts
 * 법제처 응답을 흉내 내어 크론 라우트를 그대로 호출한다 (네트워크 사용 안 함).
 */
import assert from "node:assert/strict";
import { beforeEach, test } from "node:test";
import { GET } from "../src/app/api/cron/check-amendments/route";
import { IT_LAWS } from "../src/lib/utils/law-constants";

process.env.CRON_SECRET = "test";
const request = new Request("http://localhost/api/cron/check-amendments", {
  headers: { authorization: "Bearer test" },
});

const row = (lawId: string, mst: string, promulgated: string, enforced: string) => ({
  법령ID: lawId, 법령일련번호: mst, 공포일자: promulgated, 시행일자: enforced,
  공포번호: "99999", 제개정구분명: "일부개정",
});

/** 법령별로 돌려줄 버전 목록. 기본은 오래된 버전 하나뿐(=새 개정 없음) */
let versions: Record<string, unknown>;

beforeEach(() => {
  versions = {};
  globalThis.fetch = (async (input: RequestInfo | URL) => {
    const url = new URL(String(input));
    if (url.pathname.endsWith("lsRvsDocInfoR.do")) {
      // 실제 동작: 어떤 버전 번호로 물으면 그 버전의 공포일을 돌려준다
      return new Response('<input id="ancYd" value="20200101"><input id="efYd" value="20200101">');
    }
    const law = IT_LAWS.find((l) => l.name === url.searchParams.get("query"))!;
    const found = versions[law.id] ?? [row(law.lawId, law.mst, "20200101", "20200101")];
    if (found === "FAIL") return new Response("사용자 정보 검증에 실패하였습니다");
    const list = found as unknown[];
    return Response.json({ LawSearch: { totalCnt: String(list.length), law: list.length === 1 ? list[0] : list } });
  }) as typeof fetch;
});

const run = async () => {
  const res = await GET(request);
  const body = await res.json();
  return { status: res.status, body, of: (id: string) => body.results.find((r: { lawId: string }) => r.lawId === id) };
};

const privacy = IT_LAWS.find((l) => l.id === "privacy")!;

test("저장된 버전 이후에 공포된 개정을 찾는다", async () => {
  versions.privacy = [
    row(privacy.lawId, privacy.mst, "20200101", "20200101"),
    row(privacy.lawId, "900001", "20990105", "20990701"),
  ];
  const { status, body, of } = await run();
  assert.equal(status, 200);
  assert.equal(of("privacy").status, "new_amendment_detected");
  assert.equal(body.newAmendments, 1);
});

test("시행일이 나뉜 개정은 한 건으로 합치고 다른 법령은 무시한다", async () => {
  versions.privacy = [
    row(privacy.lawId, "900001", "20990105", "20990701"),
    row(privacy.lawId, "900001", "20990105", "20990201"),
    row("999999", "900002", "20990301", "20990301"),
  ];
  const { of } = await run();
  assert.equal(of("privacy").amendments.length, 1);
  assert.deepEqual(of("privacy").amendments[0].enforced, ["2099-02-01", "2099-07-01"]);
});

test("새 개정이 없으면 변경 없음", async () => {
  const { status, body } = await run();
  assert.equal(status, 200);
  assert.equal(body.newAmendments, 0);
  assert.equal(body.errors, 0);
});

test("조회에 실패하거나 결과가 비면 변경 없음이 아니라 오류로 알린다", async () => {
  versions.privacy = "FAIL";
  versions.cloud = [];
  const { status, body, of } = await run();
  assert.equal(of("privacy").status, "error");
  assert.equal(of("cloud").status, "error");
  assert.equal(body.errors, 2);
  assert.equal(status, 502);
});

test("잠깐 응답이 없던 법령은 한 번 더 물어 확인한다", async () => {
  const normal = globalThis.fetch;
  let first = true;
  globalThis.fetch = (async (input: RequestInfo | URL) => {
    if (first && new URL(String(input)).searchParams.get("query") === privacy.name) {
      first = false;
      throw new DOMException("timeout", "TimeoutError");
    }
    return normal(input);
  }) as typeof fetch;
  const { status, of } = await run();
  assert.equal(of("privacy").status, "no_change");
  assert.equal(status, 200);
});
