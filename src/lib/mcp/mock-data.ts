import { Article, Amendment, ThreeTierRow, CompareOldNewItem } from "@/types/law";

// ---------------------------------------------------------------------------
// 조문 데이터 — JSON 파일에서 로드 (전체 조문 + 정적 해설 포함)
// ---------------------------------------------------------------------------
// eslint-disable-next-line @typescript-eslint/no-require-imports
const infoCommArticles: Article[] = require("@/lib/data/articles/info-comm.json") as Article[];
// eslint-disable-next-line @typescript-eslint/no-require-imports
const privacyArticles: Article[] = require("@/lib/data/articles/privacy.json") as Article[];
// eslint-disable-next-line @typescript-eslint/no-require-imports
const swPromotionArticles: Article[] = require("@/lib/data/articles/sw-promotion.json") as Article[];
// eslint-disable-next-line @typescript-eslint/no-require-imports
const aiBasicArticles: Article[] = require("@/lib/data/articles/ai-basic.json") as Article[];
// eslint-disable-next-line @typescript-eslint/no-require-imports
const cloudArticles: Article[] = require("@/lib/data/articles/cloud.json") as Article[];
// eslint-disable-next-line @typescript-eslint/no-require-imports
const eGovArticles: Article[] = require("@/lib/data/articles/e-gov.json") as Article[];
// eslint-disable-next-line @typescript-eslint/no-require-imports
const natContractArticles: Article[] = require("@/lib/data/articles/nat-contract.json") as Article[];
// eslint-disable-next-line @typescript-eslint/no-require-imports
const creditInfoArticles: Article[] = require("@/lib/data/articles/credit-info.json") as Article[];
// eslint-disable-next-line @typescript-eslint/no-require-imports
const publicDataArticles: Article[] = require("@/lib/data/articles/public-data.json") as Article[];
// eslint-disable-next-line @typescript-eslint/no-require-imports
const aiDataAdminArticles: Article[] = require("@/lib/data/articles/ai-data-admin.json") as Article[];
// eslint-disable-next-line @typescript-eslint/no-require-imports
const dataIndustryArticles: Article[] = require("@/lib/data/articles/data-industry.json") as Article[];
// eslint-disable-next-line @typescript-eslint/no-require-imports
const intelligentInfoArticles: Article[] = require("@/lib/data/articles/intelligent-info.json") as Article[];
// eslint-disable-next-line @typescript-eslint/no-require-imports
const quantumArticles: Article[] = require("@/lib/data/articles/quantum.json") as Article[];
// eslint-disable-next-line @typescript-eslint/no-require-imports
const aidcArticles: Article[] = require("@/lib/data/articles/aidc.json") as Article[];
// eslint-disable-next-line @typescript-eslint/no-require-imports
const copyrightArticles: Article[] = require("@/lib/data/articles/copyright.json") as Article[];
// eslint-disable-next-line @typescript-eslint/no-require-imports
const patentArticles: Article[] = require("@/lib/data/articles/patent.json") as Article[];
// eslint-disable-next-line @typescript-eslint/no-require-imports
const unfairCompetitionArticles: Article[] = require("@/lib/data/articles/unfair-competition.json") as Article[];

// ---------------------------------------------------------------------------
// 개정 이력 — scripts/sync-law-data.py 가 법제처 원문(제·개정이유)으로 채운다
// ---------------------------------------------------------------------------
// eslint-disable-next-line @typescript-eslint/no-require-imports
const amendmentsMap: Record<string, Amendment[]> = require("@/lib/data/amendments.json") as Record<string, Amendment[]>;


// ---------------------------------------------------------------------------
// Lookup helpers
// ---------------------------------------------------------------------------
const articlesMap: Record<string, Article[]> = {
  "info-comm": infoCommArticles,
  privacy: privacyArticles,
  "sw-promotion": swPromotionArticles,
  "ai-basic": aiBasicArticles,
  cloud: cloudArticles,
  "e-gov": eGovArticles,
  "nat-contract": natContractArticles,
  "credit-info": creditInfoArticles,
  "public-data": publicDataArticles,
  "ai-data-admin": aiDataAdminArticles,
  "data-industry": dataIndustryArticles,
  "intelligent-info": intelligentInfoArticles,
  quantum: quantumArticles,
  aidc: aidcArticles,
  copyright: copyrightArticles,
  patent: patentArticles,
  "unfair-competition": unfairCompetitionArticles,
};

export function getMockArticles(lawId: string): Article[] {
  return articlesMap[lawId] ?? [];
}

export function getMockAmendments(lawId: string): Amendment[] {
  return amendmentsMap[lawId] ?? [];
}

// ---------------------------------------------------------------------------
// 3단비교 데이터 — JSON 파일에서 로드
// ---------------------------------------------------------------------------
// eslint-disable-next-line @typescript-eslint/no-require-imports
const infoCommThreeTier: ThreeTierRow[] = require("@/lib/data/three-tier/info-comm.json") as ThreeTierRow[];
// eslint-disable-next-line @typescript-eslint/no-require-imports
const privacyThreeTier: ThreeTierRow[] = require("@/lib/data/three-tier/privacy.json") as ThreeTierRow[];
// eslint-disable-next-line @typescript-eslint/no-require-imports
const swPromotionThreeTier: ThreeTierRow[] = require("@/lib/data/three-tier/sw-promotion.json") as ThreeTierRow[];
// eslint-disable-next-line @typescript-eslint/no-require-imports
const aiBasicThreeTier: ThreeTierRow[] = require("@/lib/data/three-tier/ai-basic.json") as ThreeTierRow[];
// eslint-disable-next-line @typescript-eslint/no-require-imports
const cloudThreeTier: ThreeTierRow[] = require("@/lib/data/three-tier/cloud.json") as ThreeTierRow[];
// eslint-disable-next-line @typescript-eslint/no-require-imports
const eGovThreeTier: ThreeTierRow[] = require("@/lib/data/three-tier/e-gov.json") as ThreeTierRow[];
// eslint-disable-next-line @typescript-eslint/no-require-imports
const natContractThreeTier: ThreeTierRow[] = require("@/lib/data/three-tier/nat-contract.json") as ThreeTierRow[];
// eslint-disable-next-line @typescript-eslint/no-require-imports
const creditInfoThreeTier: ThreeTierRow[] = require("@/lib/data/three-tier/credit-info.json") as ThreeTierRow[];
// eslint-disable-next-line @typescript-eslint/no-require-imports
const publicDataThreeTier: ThreeTierRow[] = require("@/lib/data/three-tier/public-data.json") as ThreeTierRow[];
// eslint-disable-next-line @typescript-eslint/no-require-imports
const aiDataAdminThreeTier: ThreeTierRow[] = require("@/lib/data/three-tier/ai-data-admin.json") as ThreeTierRow[];
// eslint-disable-next-line @typescript-eslint/no-require-imports
const dataIndustryThreeTier: ThreeTierRow[] = require("@/lib/data/three-tier/data-industry.json") as ThreeTierRow[];
// eslint-disable-next-line @typescript-eslint/no-require-imports
const intelligentInfoThreeTier: ThreeTierRow[] = require("@/lib/data/three-tier/intelligent-info.json") as ThreeTierRow[];
// eslint-disable-next-line @typescript-eslint/no-require-imports
const quantumThreeTier: ThreeTierRow[] = require("@/lib/data/three-tier/quantum.json") as ThreeTierRow[];
// eslint-disable-next-line @typescript-eslint/no-require-imports
const aidcThreeTier: ThreeTierRow[] = require("@/lib/data/three-tier/aidc.json") as ThreeTierRow[];
// eslint-disable-next-line @typescript-eslint/no-require-imports
const copyrightThreeTier: ThreeTierRow[] = require("@/lib/data/three-tier/copyright.json") as ThreeTierRow[];
// eslint-disable-next-line @typescript-eslint/no-require-imports
const patentThreeTier: ThreeTierRow[] = require("@/lib/data/three-tier/patent.json") as ThreeTierRow[];
// eslint-disable-next-line @typescript-eslint/no-require-imports
const unfairCompetitionThreeTier: ThreeTierRow[] = require("@/lib/data/three-tier/unfair-competition.json") as ThreeTierRow[];

const threeTierMap: Record<string, ThreeTierRow[]> = {
  "info-comm": infoCommThreeTier,
  privacy: privacyThreeTier,
  "sw-promotion": swPromotionThreeTier,
  "ai-basic": aiBasicThreeTier,
  cloud: cloudThreeTier,
  "e-gov": eGovThreeTier,
  "nat-contract": natContractThreeTier,
  "credit-info": creditInfoThreeTier,
  "public-data": publicDataThreeTier,
  "ai-data-admin": aiDataAdminThreeTier,
  "data-industry": dataIndustryThreeTier,
  "intelligent-info": intelligentInfoThreeTier,
  quantum: quantumThreeTier,
  aidc: aidcThreeTier,
  copyright: copyrightThreeTier,
  patent: patentThreeTier,
  "unfair-competition": unfairCompetitionThreeTier,
};

export function getMockThreeTier(lawId: string): ThreeTierRow[] {
  return threeTierMap[lawId] ?? [];
}

// ---------------------------------------------------------------------------
// 신구대조 데이터 — JSON 파일에서 로드
// ---------------------------------------------------------------------------
interface CompareEntry {
  amendmentDate: string;
  enforcementDate: string;
  amendmentReason?: string;
  items: CompareOldNewItem[];
  changeMeta: Record<string, { tags: string[]; affectedParties: string[] }>;
}

// eslint-disable-next-line @typescript-eslint/no-require-imports
const infoCommCompare: Record<string, CompareEntry> = require("@/lib/data/compare/info-comm.json") as Record<string, CompareEntry>;
// eslint-disable-next-line @typescript-eslint/no-require-imports
const privacyCompare: Record<string, CompareEntry> = require("@/lib/data/compare/privacy.json") as Record<string, CompareEntry>;
// eslint-disable-next-line @typescript-eslint/no-require-imports
const swPromotionCompare: Record<string, CompareEntry> = require("@/lib/data/compare/sw-promotion.json") as Record<string, CompareEntry>;
// eslint-disable-next-line @typescript-eslint/no-require-imports
const aiBasicCompare: Record<string, CompareEntry> = require("@/lib/data/compare/ai-basic.json") as Record<string, CompareEntry>;
// eslint-disable-next-line @typescript-eslint/no-require-imports
const cloudCompare: Record<string, CompareEntry> = require("@/lib/data/compare/cloud.json") as Record<string, CompareEntry>;
// eslint-disable-next-line @typescript-eslint/no-require-imports
const eGovCompare: Record<string, CompareEntry> = require("@/lib/data/compare/e-gov.json") as Record<string, CompareEntry>;
// eslint-disable-next-line @typescript-eslint/no-require-imports
const natContractCompare: Record<string, CompareEntry> = require("@/lib/data/compare/nat-contract.json") as Record<string, CompareEntry>;
// eslint-disable-next-line @typescript-eslint/no-require-imports
const creditInfoCompare: Record<string, CompareEntry> = require("@/lib/data/compare/credit-info.json") as Record<string, CompareEntry>;
// eslint-disable-next-line @typescript-eslint/no-require-imports
const publicDataCompare: Record<string, CompareEntry> = require("@/lib/data/compare/public-data.json") as Record<string, CompareEntry>;
// eslint-disable-next-line @typescript-eslint/no-require-imports
const aiDataAdminCompare: Record<string, CompareEntry> = require("@/lib/data/compare/ai-data-admin.json") as Record<string, CompareEntry>;
// eslint-disable-next-line @typescript-eslint/no-require-imports
const dataIndustryCompare: Record<string, CompareEntry> = require("@/lib/data/compare/data-industry.json") as Record<string, CompareEntry>;
// eslint-disable-next-line @typescript-eslint/no-require-imports
const intelligentInfoCompare: Record<string, CompareEntry> = require("@/lib/data/compare/intelligent-info.json") as Record<string, CompareEntry>;
// eslint-disable-next-line @typescript-eslint/no-require-imports
const quantumCompare: Record<string, CompareEntry> = require("@/lib/data/compare/quantum.json") as Record<string, CompareEntry>;
// eslint-disable-next-line @typescript-eslint/no-require-imports
const aidcCompare: Record<string, CompareEntry> = require("@/lib/data/compare/aidc.json") as Record<string, CompareEntry>;
// eslint-disable-next-line @typescript-eslint/no-require-imports
const copyrightCompare: Record<string, CompareEntry> = require("@/lib/data/compare/copyright.json") as Record<string, CompareEntry>;
// eslint-disable-next-line @typescript-eslint/no-require-imports
const patentCompare: Record<string, CompareEntry> = require("@/lib/data/compare/patent.json") as Record<string, CompareEntry>;
// eslint-disable-next-line @typescript-eslint/no-require-imports
const unfairCompetitionCompare: Record<string, CompareEntry> = require("@/lib/data/compare/unfair-competition.json") as Record<string, CompareEntry>;

const compareMap: Record<string, Record<string, CompareEntry>> = {
  "info-comm": infoCommCompare,
  privacy: privacyCompare,
  "sw-promotion": swPromotionCompare,
  "ai-basic": aiBasicCompare,
  cloud: cloudCompare,
  "e-gov": eGovCompare,
  "nat-contract": natContractCompare,
  "credit-info": creditInfoCompare,
  "public-data": publicDataCompare,
  "ai-data-admin": aiDataAdminCompare,
  "data-industry": dataIndustryCompare,
  "intelligent-info": intelligentInfoCompare,
  quantum: quantumCompare,
  aidc: aidcCompare,
  copyright: copyrightCompare,
  patent: patentCompare,
  "unfair-competition": unfairCompetitionCompare,
};

export function getMockCompareData(lawId: string, amdId?: string): CompareEntry | null {
  const lawData = compareMap[lawId];
  if (!lawData) return null;
  if (amdId) return lawData[amdId] ?? null;
  // amdId 미지정 시 가장 최근 개정 반환
  const keys = Object.keys(lawData).sort().reverse();
  return keys.length > 0 ? lawData[keys[0]] : null;
}

export function getMockCompareEntries(lawId: string): { amdId: string; entry: CompareEntry }[] {
  const lawData = compareMap[lawId];
  if (!lawData) return [];
  return Object.entries(lawData)
    .map(([amdId, entry]) => ({ amdId, entry }))
    .sort((a, b) => b.entry.amendmentDate.localeCompare(a.entry.amendmentDate));
}
