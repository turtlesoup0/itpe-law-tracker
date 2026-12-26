import { Law, LawCategory } from "@/types/law";

export const IT_LAWS: Law[] = [
  {
    id: "info-comm",
    lawId: "000030",
    mst: "290001",
    name: "정보통신망 이용촉진 및 정보보호 등에 관한 법률",
    shortName: "정보통신망법",
    category: "정보보호",
    description: "정보통신망의 이용 촉진과 정보통신서비스 제공자의 정보보호 의무를 규정",
    color: "blue",
  },
  {
    id: "privacy",
    lawId: "011357",
    mst: "283839",
    name: "개인정보 보호법",
    shortName: "개인정보보호법",
    category: "정보보호",
    description: "개인정보의 수집·이용·제공 및 보호에 관한 기본 사항을 규정",
    color: "blue",
    examScope2027: true,
  },
  {
    id: "sw-promotion",
    lawId: "000751",
    mst: "265845",
    name: "소프트웨어 진흥법",
    shortName: "SW진흥법",
    category: "산업진흥",
    description: "소프트웨어산업의 기반 조성과 경쟁력 강화에 관한 사항",
    color: "emerald",
    examScope2027: true,
  },
  {
    id: "ai-basic",
    lawId: "014820",
    mst: "282791",
    name: "인공지능 발전과 신뢰 기반 조성 등에 관한 기본법",
    shortName: "AI기본법",
    category: "산업진흥",
    description: "인공지능 기술의 개발·활용 촉진 및 신뢰 기반 조성",
    color: "emerald",
    examScope2027: true,
  },
  {
    id: "cloud",
    lawId: "012266",
    mst: "277387",
    name: "클라우드컴퓨팅 발전 및 이용자 보호에 관한 법률",
    shortName: "클라우드발전법",
    category: "산업진흥",
    description: "클라우드컴퓨팅의 발전과 이용자 보호에 관한 기본 사항",
    color: "emerald",
    examScope2027: true,
  },
  {
    id: "e-gov",
    lawId: "009199",
    mst: "286423",
    name: "전자정부법",
    shortName: "전자정부법",
    category: "전자정부",
    description: "행정업무의 전자적 처리를 위한 기본 원칙과 절차",
    color: "amber",
    examScope2027: true,
  },
  {
    id: "nat-contract",
    lawId: "000695",
    mst: "283877",
    name: "국가를 당사자로 하는 계약에 관한 법률",
    shortName: "국가계약법",
    category: "계약",
    description: "국가 조달·계약의 기본 원칙, 입찰 및 계약 절차",
    color: "purple",
  },
  {
    id: "credit-info",
    lawId: "001540",
    mst: "283841",
    name: "신용정보의 이용 및 보호에 관한 법률",
    shortName: "신용정보법",
    category: "정보보호",
    description: "개인신용정보의 수집·이용·보호 및 마이데이터 사업에 관한 사항",
    color: "blue",
  },
  {
    id: "public-data",
    lawId: "011895",
    mst: "283737",
    name: "공공데이터의 제공 및 이용 활성화에 관한 법률",
    shortName: "공공데이터법",
    category: "데이터",
    description: "공공데이터의 제공·이용 촉진 및 품질 관리에 관한 기본 사항",
    color: "cyan",
  },
  {
    id: "ai-data-admin",
    lawId: "013792",
    mst: "283735",
    name: "인공지능 및 데이터 기반 행정 활성화에 관한 법률",
    shortName: "인공지능데이터행정법",
    category: "전자정부",
    description: "공공기관의 인공지능 도입·활용과 데이터 공동활용, 공통기반·책임관·윤리기준에 관한 사항",
    color: "amber",
  },
  {
    id: "data-industry",
    lawId: "014168",
    mst: "283739",
    name: "데이터 산업진흥 및 이용촉진에 관한 기본법",
    shortName: "데이터산업법",
    category: "데이터",
    description: "데이터의 생산·거래·활용 촉진 및 데이터산업 발전에 관한 기본 사항",
    color: "cyan",
    examScope2027: true,
  },
  {
    id: "intelligent-info",
    lawId: "000028",
    mst: "268535",
    name: "지능정보화 기본법",
    shortName: "지능정보화기본법",
    category: "전자정부",
    description: "지능정보화 관련 정책 수립ㆍ추진, 지능정보사회 구현 및 국가경쟁력 확보",
    color: "amber",
  },
  {
    id: "quantum",
    lawId: "014525",
    mst: "286075",
    name: "양자과학기술 및 양자산업 육성에 관한 법률",
    shortName: "양자법",
    category: "산업진흥",
    description: "양자과학기술 연구기반 조성 및 양자산업의 체계적 육성",
    color: "emerald",
  },
  {
    id: "aidc",
    lawId: "015145",
    mst: "286707",
    name: "인공지능 데이터센터 산업 진흥에 관한 특별법",
    shortName: "AIDC특별법",
    category: "산업진흥",
    description:
      "AI 데이터센터의 인허가 일괄처리·개별법 특례·특구 지정을 통한 신속 구축 지원",
    color: "emerald",
    enforcementDate: "2027-03-10",
  },
  {
    id: "copyright",
    lawId: "000798",
    mst: "285693",
    name: "저작권법",
    shortName: "저작권법",
    category: "지식재산",
    description: "저작자의 권리 보호와 컴퓨터프로그램저작물의 특례, 온라인서비스제공자의 책임 제한",
    color: "slate",
    examScope2027: true, // 출제기준의 "지적재산권"
  },
  {
    id: "patent",
    lawId: "001455",
    mst: "279827",
    name: "특허법",
    shortName: "특허법",
    category: "지식재산",
    description: "발명의 보호·이용을 위한 특허 요건, 출원·심사 절차, 특허권의 효력과 침해 구제",
    color: "slate",
    examScope2027: true, // 출제기준의 "지적재산권"
  },
  {
    id: "unfair-competition",
    lawId: "000308",
    mst: "277201",
    name: "부정경쟁방지 및 영업비밀보호에 관한 법률",
    shortName: "부정경쟁방지법",
    category: "지식재산",
    description: "부정경쟁행위 금지와 영업비밀 침해에 대한 금지청구·손해배상·벌칙",
    color: "slate",
    examScope2027: true, // 출제기준의 "지적재산권"
  },
];

export function getLawById(id: string): Law | undefined {
  return IT_LAWS.find((law) => law.id === id);
}

export function getLawsByCategory(category: LawCategory): Law[] {
  return IT_LAWS.filter((law) => law.category === category);
}

/** Date → 로컬 기준 "YYYY-MM-DD" (toISOString 은 UTC 라 자정 근처에서 하루 어긋난다) */
function localISODate(d: Date): string {
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

/**
 * 공포됐으나 아직 시행되지 않은 법령이면 시행예정일을, 아니면 null 을 반환한다.
 *
 * 별도 status 필드를 두지 않고 enforcementDate 에서 파생시킨다 — 시행일이 지나면
 * 자동으로 현행법으로 전환되므로 데이터를 손으로 갱신할 필요가 없고, 상태가
 * 어긋날 여지도 없다.
 */
export function getPendingEnforcementDate(
  law: Law,
  now: Date = new Date(),
): string | null {
  if (!law.enforcementDate) return null;
  return law.enforcementDate > localISODate(now) ? law.enforcementDate : null;
}

export const CATEGORIES: { label: string; value: LawCategory; color: string }[] = [
  { label: "정보보호", value: "정보보호", color: "blue" },
  { label: "산업진흥", value: "산업진흥", color: "emerald" },
  { label: "전자정부", value: "전자정부", color: "amber" },
  { label: "계약", value: "계약", color: "purple" },
  { label: "데이터", value: "데이터", color: "cyan" },
  { label: "지식재산", value: "지식재산", color: "slate" },
];
