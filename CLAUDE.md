@AGENTS.md

# 법령 데이터·배포 규칙

규칙 번호(LR)는 코드 주석과 스크립트에서 참조하므로 바꾸지 않는다.

MCP 의 `get_batch_articles`, `get_article_detail`, `search_admin_rule`, `get_admin_rule` 은 korean-law 의 `execute_tool` 로 호출한다.

## LR-002: 검증 불가능한 데이터를 생성하지 말 것 (2026-04-07)

- [HARD] MCP/API로 실제 조회·검증되지 않은 데이터를 UI에 표시하거나 JSON에 저장하지 않음
- 구체적 금지 사항:
  - 행정규칙(고시/훈령/예규) 조문 요약을 MCP `get_admin_rule`로 검증하지 않고 생성 금지
  - 법제처 URL의 admRulSeq 값을 추측으로 생성 금지 — 반드시 `search_admin_rule` + WebFetch로 확인
  - 조문 해설(commentary)을 일반적·의미없는 문장("이 조항은 ~에 대해 규정합니다")으로 자동 생성 금지
  - 항(hang) 데이터를 content 문자열에 원문자(①②③)와 함께 뭉쳐놓지 말 것 — 반드시 hang[] 배열로 분리
- MCP 도구로 조회 실패 시: 빈 값 또는 "데이터 없음" 표시가 거짓 데이터보다 낫다
- 근거: 행정규칙 조문요약 11건 전수 허위, URL 7/11건 오류, 조문해설 161건 의미없는 자동생성 발견됨

## LR-003: 법령 추가 시 6가지 필수 항목 완전 수집 (2026-04-08)

- [HARD] 새 법령을 추가할 때, 아래 6가지 데이터가 **모두** 수집·등록되어야 "완료"로 간주한다
- 하나라도 누락된 상태에서 커밋/배포 금지
- 반드시 `data-completeness-validator` 스킬의 체크리스트를 참조할 것
- 조문·신구대조·3단비교·개정이력은 직접 작성하지 말고 `/usr/bin/python3 scripts/sync-law-data.py sync <lawId>` 로 만들고, `verify` 통과를 확인한다

### 필수 6항목
1. **조문 전체** — `articles/{lawId}.json`, 전체 수집
2. **hang/ho 분리** — ①②③ 포함 조문은 `hang[]` 배열 분리 필수
3. **조문별 commentary** — 삭제조문 제외 모든 활성 조문에 해설 필수 (LR-002 준수)
4. **개정이력** — `src/lib/data/amendments.json`, 최소 1건 (제정 or 최신 개정)
5. **3단비교** — `three-tier/{lawId}.json`, 위임조문 전체
6. **신구대조** — `compare/{lawId}.json`, 최소 1개정분 (제정법은 빈 `{}`)

### 코드 등록 (데이터 파일 생성 후)
- `law-constants.ts` — IT_LAWS 배열
- `mock-data.ts` — articles/threeTier/compare 모든 map 등록 (개정이력은 `amendments.json` 을 자동으로 읽음)
- `hierarchy-data.ts` — baseLawHierarchy + relatedLawsMap + agencyHierarchyData

### 근거
- 2026-04-08: 지능정보화기본법+양자법 추가 시 commentary 전체 누락, 신구대조 미수집, 조문 hang 미분리 상태로 배포됨
- 동일 실수 반복 방지를 위해 체크리스트 강제화

## LR-004: "다음 각 목" 포함 조문은 반드시 mok[] 배열 수집 (2026-04-08)

- [HARD] ho 또는 hang의 content에 "다음 각 목"이 포함되면, 하위 목(가.나.다.) 데이터가 반드시 `mok[]` 배열로 존재해야 함
- `get_batch_articles`는 목(mok) 계층을 누락할 수 있으므로, 수집 후 "다음 각 목" 패턴 스캔 → `get_article_detail`로 교차검증 필수
- mok 형식: `{ "number": "가", "content": "..." }`
- 근거: 지능정보화기본법 제2조(정의) ho#4·#7·#16, 양자법 제2조 ho#5·제7조 hang#3 ho#2의 목(14건) 전체 누락 상태로 커밋됨

## LR-005: 커밋 후 반드시 배포까지 완료 (2026-04-15)

- [HARD] 코드 변경을 커밋한 후에는 반드시 `git push origin main` + `vercel --prod`까지 실행하여 프로덕션 배포를 완료할 것
- Vercel Git 자동배포가 비활성 상태이므로 수동 배포 필수
- 커밋 자체는 사용자가 요청할 때만 한다. 이 규칙은 커밋한 뒤의 배포에 관한 것이다
- 커밋만 하고 배포를 빠뜨리는 실수 방지
- 근거: 사용자가 "항상 배포까지 해줘"라고 명시적 요청 (2026-04-15)

## LR-011: 법제처 OPEN API 인증 — IP 등록제 아님, OC 키 + Referer 헤더 (2026-08-18)

- [HARD] 법제처 OPEN API(law.go.kr DRF)는 **IP/도메인 등록제가 아니라 OC 인증키만으로 관리**된다. "IP 등록 필요"라고 안내하거나 코드 주석에 적지 말 것
- "사용자 정보 검증에 실패하였습니다" 에러의 실제 원인 우선순위:
  1. **Referer 헤더 누락** — 법제처 API는 Referer 없는 요청을 OC 유효 여부와 무관하게 거부한다. `Referer: https://www.law.go.kr/` 주입으로 해결 (korean-law-mcp README에 문서화된 기지 이슈)
  2. OC 키 미등록/오타 (OC = open.law.go.kr 신청 계정의 인증키)
- 에러 메시지 본문("정확한 서버장비의 IP주소 및 도메인주소를 등록해 주세요")을 그대로 믿고 IP 등록 문제로 진단하지 말 것 — 오인 유도 문구임
- **Why:** 이 오진 때문에 guideline-tracker의 MSIT/KCC 법제처 소스가 2026-04부터 4개월간 비활성 방치됐고(고시·훈령 수집 제로), itpe-law-tracker에도 같은 잘못된 주석이 들어감. 실제 수정은 Referer 헤더 한 줄이었음
- **How to apply:** law.go.kr API 클라이언트 코드 작성/디버깅 시 Referer 헤더부터 확인. 인증 실패 에러 메시지에는 "Referer 누락 또는 OC 미등록"으로 안내
