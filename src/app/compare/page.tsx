import Link from "next/link";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { buttonVariants } from "@/components/ui/button-variants";
import { DiffViewer } from "@/components/diff-viewer";
import { IT_LAWS, getLawById } from "@/lib/laws-data";
import { getMockCompareData, getMockCompareEntries, getMockAmendments } from "@/lib/mcp/mock-data";

/**
 * 서버 컴포넌트로 둔다. 클라이언트에서 mock-data 를 import 하면 전 법령의
 * 조문·신구대조·3단비교(수 MB)가 통째로 브라우저 번들에 들어간다.
 */
export default async function ComparePage({
  searchParams,
}: {
  searchParams: Promise<{ lawId?: string | string[]; amdId?: string | string[] }>;
}) {
  const params = await searchParams;
  const lawId = typeof params.lawId === "string" ? params.lawId : "";
  const amdId = typeof params.amdId === "string" ? params.amdId : "";

  const law = getLawById(lawId);
  const amendments = law ? getMockAmendments(law.id) : [];
  const compareEntries = law ? getMockCompareEntries(law.id) : [];
  const activeAmdId = amdId || compareEntries[0]?.amdId;
  const changeData = law && activeAmdId ? getMockCompareData(law.id, activeAmdId) : null;
  const selectedAmendment = amendments.find((a) => a.id === activeAmdId);
  const changeMeta = Object.values(changeData?.changeMeta ?? {});

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-[23px] font-semibold tracking-tight">신구법 비교</h1>
        <p className="mt-1.5 text-sm text-muted-foreground">개정 전후 법령 조문을 비교합니다.</p>
      </div>

      {/* 법령 선택 */}
      <Card>
        <CardHeader>
          <CardTitle className="text-base">법령 선택</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="flex flex-wrap gap-2">
            {IT_LAWS.map((l) => (
              <Link
                key={l.id}
                href={`/compare?lawId=${l.id}`}
                prefetch={false}
                className={buttonVariants({
                  size: "sm",
                  variant: law?.id === l.id ? "default" : "outline",
                })}
              >
                {l.shortName}
              </Link>
            ))}
          </div>
        </CardContent>
      </Card>

      {/* 개정 회차 선택 */}
      {law && compareEntries.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle className="text-base">개정 회차 선택</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="flex flex-wrap gap-2">
              {compareEntries.map(({ amdId: id, entry }) => {
                const amd = amendments.find((a) => a.id === id);
                return (
                  <Link
                    key={id}
                    href={`/compare?lawId=${law.id}&amdId=${id}`}
                    prefetch={false}
                    className={buttonVariants({
                      size: "sm",
                      variant: activeAmdId === id ? "default" : "outline",
                      className: "text-xs",
                    })}
                  >
                    <span>{entry.amendmentDate}</span>
                    {amd && <span className="ml-1 opacity-70">{amd.type}</span>}
                    <span className="ml-1 opacity-70">({entry.items.length}건)</span>
                  </Link>
                );
              })}
            </div>
          </CardContent>
        </Card>
      )}

      {/* 변경 메타 정보 */}
      {changeMeta.length > 0 && (
        <Card>
          <CardContent className="py-4">
            <div className="flex flex-wrap gap-2 mb-3">
              <span className="text-sm font-medium text-foreground">변경 유형:</span>
              {[...new Set(changeMeta.flatMap((m) => m.tags))].map((tag) => (
                <span key={tag} className="rounded-full bg-primary-soft px-2 py-1 text-xs text-primary">
                  {tag}
                </span>
              ))}
            </div>
            <div className="flex flex-wrap gap-2">
              <span className="text-sm font-medium text-foreground">영향 대상:</span>
              {[...new Set(changeMeta.flatMap((m) => m.affectedParties))].map((party) => (
                <span key={party} className="rounded-full bg-cat-contract/12 px-2 py-1 text-xs text-cat-contract">
                  {party}
                </span>
              ))}
            </div>
          </CardContent>
        </Card>
      )}

      {/* Diff 뷰어 */}
      {law && changeData && (
        <DiffViewer
          key={activeAmdId}
          changes={changeData.items}
          lawName={law.shortName}
          amendmentDate={changeData.amendmentDate}
          enforcementDate={changeData.enforcementDate}
          amendmentReason={changeData.amendmentReason}
        />
      )}

      {/* 데이터 없음 (제정 법률이거나 법제처에 신구대조 자료가 없는 개정) */}
      {law && !changeData && (
        <Card>
          <CardContent className="py-12 text-center text-sm text-muted-foreground">
            {selectedAmendment
              ? `이 개정은 신구대조 자료가 없습니다. ${selectedAmendment.summary}`
              : "이 법령의 신구대조 자료가 없습니다."}
          </CardContent>
        </Card>
      )}
    </div>
  );
}
