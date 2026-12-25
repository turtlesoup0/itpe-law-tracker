/**
 * 새 개정 감지 — 크론(/api/cron/check-amendments)과 첫 화면이 함께 쓴다.
 * scripts/amendment-detector.py 와 같은 기준: 법령ID 로 모든 버전(연혁·현행·시행예정)을
 * 조회해, 사이트에 반영된 최신 공포일보다 나중에 공포된 것을 새 개정으로 본다.
 * 저장된 버전 번호(mst)로 조회하면 그 버전의 정보만 돌아와 새 개정을 찾을 수 없다.
 */
import { DRF_BASE_URL, DRF_HEADERS, DRF_OC } from "@/lib/mcp/law-api";
import { getMockAmendments } from "@/lib/mcp/mock-data";
import { IT_LAWS } from "@/lib/utils/law-constants";
import type { Law } from "@/types/law";

const PAGE_SIZE = 100;
const TIMEOUT_MS = 8000;
const MAX_ATTEMPTS = 4;
const RETRY_BUDGET_MS = 25000;
/** 한꺼번에 많이 물으면 법제처가 빈 응답을 준다 */
const CONCURRENCY = 3;

export interface LawVersion {
  mst: string;
  promulgated: string; // YYYY-MM-DD
  enforced: string; // YYYY-MM-DD
  type: string;
  lawNo: string;
}

export interface NewAmendment extends Omit<LawVersion, "enforced"> {
  /** 시행일이 나뉜 개정은 여러 개 */
  enforced: string[];
}

export type LawCheck =
  | { law: Law; status: "ok"; storedLatest: string; amendments: NewAmendment[] }
  | { law: Law; status: "error"; message: string };

const iso = (ymd: string) => `${ymd.slice(0, 4)}-${ymd.slice(4, 6)}-${ymd.slice(6, 8)}`;

async function getPage(query: string, page: number) {
  const params = new URLSearchParams({
    OC: DRF_OC, target: "eflaw", type: "JSON", query, display: String(PAGE_SIZE), page: String(page),
  });
  for (let attempt = 0; ; attempt++) {
    try {
      const res = await fetch(`${DRF_BASE_URL}/lawSearch.do?${params}`, {
        headers: DRF_HEADERS,
        cache: "no-store",
        signal: AbortSignal.timeout(TIMEOUT_MS),
      });
      // 인증 실패도 HTTP 200 + HTML 로 오므로 JSON 구조까지 확인한다
      const body = (await res.json())?.LawSearch;
      if (!res.ok || !body) throw new Error(`법제처 응답 이상 (HTTP ${res.status})`);
      return body;
    } catch (err) {
      // 무응답까지 재시도하면 법제처 장애 때 정적 페이지 생성 제한(60초)을 넘긴다
      const timedOut = err instanceof Error && err.name === "TimeoutError";
      if (timedOut || attempt + 1 >= MAX_ATTEMPTS) throw err;
      await new Promise((r) => setTimeout(r, 400 * (attempt + 1)));
    }
  }
}

/** 법령ID 가 같은 모든 버전. 실패하거나 비어 있으면 예외 (변경 없음으로 오인하지 않게) */
export async function fetchLawVersions(name: string, lawId: string): Promise<LawVersion[]> {
  const versions: LawVersion[] = [];
  let seen = 0;
  for (let page = 1; ; page++) {
    const body = await getPage(name, page);
    const rows: Record<string, string>[] = [body.law ?? []].flat();
    for (const r of rows) {
      if (r["법령ID"] !== lawId) continue;
      versions.push({
        mst: r["법령일련번호"],
        promulgated: iso(r["공포일자"]),
        enforced: iso(r["시행일자"]),
        type: r["제개정구분명"],
        lawNo: r["공포번호"],
      });
    }
    seen += rows.length;
    if (rows.length === 0 || seen >= Number(body.totalCnt ?? 0)) break;
  }
  if (versions.length === 0) throw new Error("법제처 조회 결과가 비어 있음");
  return versions;
}

function findNew(versions: LawVersion[], storedLatest: string): NewAmendment[] {
  const byMst = new Map<string, NewAmendment>();
  for (const v of versions) {
    if (v.promulgated <= storedLatest) continue;
    const enforced = [...(byMst.get(v.mst)?.enforced ?? []), v.enforced];
    byMst.set(v.mst, { ...v, enforced: [...new Set(enforced)].sort() });
  }
  return [...byMst.values()].sort((a, b) => a.promulgated.localeCompare(b.promulgated));
}

/** 전 법령 확인. fetchVersions 를 바꿔 끼우면 캐시된 조회를 쓸 수 있다 */
export async function checkAllLaws(fetchVersions = fetchLawVersions): Promise<LawCheck[]> {
  const checkOne = async (law: Law): Promise<LawCheck> => {
    try {
      const stored = getMockAmendments(law.id).map((a) => a.date).sort();
      const storedLatest = stored[stored.length - 1];
      if (!storedLatest) throw new Error("저장된 개정이력이 없음");
      const versions = await fetchVersions(law.name, law.lawId);
      return { law, status: "ok", storedLatest, amendments: findNew(versions, storedLatest) };
    } catch (err) {
      console.error(`[amendment-check] ${law.shortName} 실패:`, err);
      return { law, status: "error", message: err instanceof Error ? err.message : String(err) };
    }
  };

  const checkMany = async (laws: Law[]) => {
    const done: LawCheck[] = [];
    for (let i = 0; i < laws.length; i += CONCURRENCY) {
      done.push(...(await Promise.all(laws.slice(i, i + CONCURRENCY).map(checkOne))));
    }
    return done;
  };

  const startedAt = Date.now();
  const results = await checkMany(IT_LAWS);
  const failed = results.filter((r) => r.status === "error").map((r) => r.law);
  // 법제처가 가끔 멈칫하므로 실패한 법령만 한 번 더 묻는다. 전체 장애면 시간 제한 때문에 포기한다
  if (failed.length === 0 || Date.now() - startedAt > RETRY_BUDGET_MS) return results;
  const retried = new Map((await checkMany(failed)).map((r) => [r.law.id, r]));
  return results.map((r) => retried.get(r.law.id) ?? r);
}
