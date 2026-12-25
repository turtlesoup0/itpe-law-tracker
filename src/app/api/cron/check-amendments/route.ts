import { NextResponse } from "next/server";
import { checkAllLaws } from "@/lib/mcp/amendment-check";

export async function GET(request: Request) {
  // Cron 인증 (Vercel Cron header) — CRON_SECRET 필수
  const cronSecret = process.env.CRON_SECRET;
  if (!cronSecret) {
    // fail-closed: 시크릿 미설정 시 거부
    return NextResponse.json({ error: "CRON_SECRET not configured" }, { status: 503 });
  }
  if (request.headers.get("authorization") !== `Bearer ${cronSecret}`) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const checks = await checkAllLaws();
  const results = checks.map((c) =>
    c.status === "error"
      ? { lawId: c.law.id, lawName: c.law.shortName, status: "error", message: c.message }
      : {
          lawId: c.law.id,
          lawName: c.law.shortName,
          status: c.amendments.length > 0 ? "new_amendment_detected" : "no_change",
          storedLatest: c.storedLatest,
          amendments: c.amendments,
        },
  );
  const count = (status: string) => results.filter((r) => r.status === status).length;
  const newAmendments = count("new_amendment_detected");
  const errors = count("error");

  for (const r of results) {
    if (r.status === "new_amendment_detected") console.log("[check-amendments] 새 개정", JSON.stringify(r));
  }
  console.log(`[check-amendments] 완료: ${results.length}개 법령, 새 개정 ${newAmendments}개 법령, 오류 ${errors}건`);

  // 확인하지 못한 법령이 있으면 Vercel 크론 기록에 실패로 남긴다
  return NextResponse.json(
    { checkedAt: new Date().toISOString(), lawsChecked: results.length, newAmendments, errors, results },
    { status: errors > 0 ? 502 : 200 },
  );
}
