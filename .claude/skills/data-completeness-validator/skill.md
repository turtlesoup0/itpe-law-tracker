---
name: data-completeness-validator
description: "IT Law Tracker 법령 데이터 추가 필수 체크리스트 + 완전성 검증. 새 법령 추가 시 반드시 이 스킬을 참조하여 6가지 필수 항목을 모두 수집해야 한다. 데이터 수집 후 품질 검증도 이 스킬로 수행."
---

# Data Completeness Validator — IT Law Tracker

> 조문·신구대조·3단비교·개정이력은 직접 작성하지 않는다. `scripts/sync-law-data.py` 가 법제처 원문으로 만들고, 사람이 쓰는 것은 해설(commentary)뿐이다.

## [HARD] 법령 추가 필수 체크리스트

**새 법령을 추가하거나 기존 법령 데이터를 보충할 때, 아래 6가지 항목이 모두 완료되어야 "법령 추가 완료"로 간주한다. 하나라도 누락된 상태에서 커밋/배포하지 않는다.**

### 필수 6항목

| # | 항목 | 파일 | 만드는 방법 | 완료 기준 |
|---|------|------|----------|----------|
| 1 | **조문 전체 수집** | `src/lib/data/articles/{lawId}.json` | `sync` | 모든 조문 포함. 삭제조문은 title·content 가 "삭제" |
| 2 | **hang/ho/mok 분리** | 위 동일 파일 | `sync` | 항·호·목이 `hang[]`·`ho[]`·`mok[]` 배열로 분리. **"다음 각 목" 포함 ho/hang에는 반드시 `mok[]` 배열 존재** |
| 3 | **조문별 commentary** | 위 동일 파일 | LLM 생성 (조문 원문 기반) | 삭제조문 제외 모든 활성 조문에 commentary 필드 존재. `[AI 생성]` 태그 포함. 원문으로 확인하지 않은 내용 금지 (LR-002) |
| 4 | **개정이력** | `src/lib/data/amendments.json` | `sync` | 최소 1건 (제정 or 최신 개정) |
| 5 | **3단비교 (위임조문)** | `src/lib/data/three-tier/{lawId}.json` | `sync` | 위임조문 전체 |
| 6 | **신구대조** | `src/lib/data/compare/{lawId}.json` | `sync` | 최소 1개정분. 제정법률은 없을 수 있음 → 빈 객체 `{}` |

### 등록 필수 (코드 연결)

| 항목 | 등록 위치 | 등록 방법 |
|------|----------|----------|
| 법령 상수 | `src/lib/utils/law-constants.ts` | `IT_LAWS` 배열에 추가. `sync` 가 이 목록을 읽으므로 **가장 먼저** 등록 |
| 조문·3단비교·신구대조 | `src/lib/mcp/mock-data.ts` | `require()` + `articlesMap`·`threeTierMap`·`compareMap` 등록 (개정이력은 `amendments.json` 에서 자동으로 읽음) |
| 법령 계층 | `src/lib/data/hierarchy-data.ts` | `baseLawHierarchy` (법률→시행령→시행규칙), `relatedLawsMap`, `agencyHierarchyData` |
| 완전성 검사 목록 | `scripts/validate-data-completeness.ts` | `LAWS` 배열에 id 추가 |

### 작업 순서

```
1. korean-law search_law → lawId, mst 확보
2. law-constants.ts 에 법령 상수 추가
3. /usr/bin/python3 scripts/sync-law-data.py sync <lawId>
4. sync 가 "해설 필요"로 알려 준 조문의 commentary 작성
5. mock-data.ts, hierarchy-data.ts, validate-data-completeness.ts 등록
6. /usr/bin/python3 scripts/sync-law-data.py verify <lawId>
7. npx tsx scripts/validate-data-completeness.ts, npm run build
```

---

## 트리거 조건

이 스킬은 다음 상황에서 **반드시** 참조/실행된다:

1. 사용자가 "법령 추가", "법 추가", "새 법률 등록" 등을 요청할 때 → 체크리스트로 활용
2. 데이터 수집 작업이 완료된 직후 → 검증으로 활용
3. 사용자가 "검증해줘", "데이터 확인" 요청 시
4. 커밋/배포 직전 → 품질 게이트로 활용

---

## 대상 법령

`src/lib/utils/law-constants.ts` 의 `IT_LAWS` 가 기준이다. 목록을 이 문서에 따로 적지 않는다.

---

## 검증 점수 (5대 축, 100점 만점)

### 1. 조문 데이터 (articles/*.json) — 20점
- 모든 조문에 content가 존재하는가
- 삭제된 조문(title: "삭제")은 제외하고 카운트

### 2. hang/ho/mok 분리 완전성 — 20점
- content에 ①②③ 등 원문자가 포함된 조문은 반드시 `hang[]` 배열로 분리되어야 함
- hang.number는 숫자 문자열(`"1"`, `"2"`)이어야 함 (원문자 `"①"` 금지)
- **[HARD] "다음 각 목" 불변조건**: ho 또는 hang의 content에 "다음 각 목"이 포함되면 반드시 `mok[]` 배열이 존재해야 함
- mok 형식: `{ "number": "가", "content": "..." }` (한글 가나다 순서)
- 미분리 조문이 있으면 조문번호 목록과 함께 경고
- **검증 스크립트**: 수집 완료 후 전체 JSON에서 `"다음 각 목"` 패턴 스캔 → mok 누락 시 FAIL

### 3. commentary 커버리지 — 30점 (최대 가중치)
- 활성 조문 대비 commentary 존재 비율
- 100% = 30점, 50% = 15점, 0% = 0점
- **LR-002 준수**: 원문으로 검증되지 않은 허위 commentary 생성 금지
- commentary 생성 시 반드시 `[AI 생성]` 태그 포함

### 4. 신구대조 (compare/*.json) — 15점
- 파일 존재 + entry가 1개 이상 = 10점
- 모든 entry에 items[]가 비어있지 않으면 +5점
- 제정법률(신구대조 불가)은 빈 파일 `{}` 존재 시 10점

### 5. 3단비교 (three-tier/*.json) — 15점
- 파일 존재 + rows > 0 = 15점

## 점수 기준

| 점수 | 등급 | 의미 |
|------|------|------|
| 80+ | PASS | 데이터 충분, 커밋/배포 가능 |
| 50-79 | WARN | 일부 누락, 보충 후 커밋 |
| 0-49 | FAIL | 심각한 누락, 커밋 금지 |

## 우선순위 규칙

1. **P0** — commentary 전체 누락: 사용자가 가장 먼저 체감하는 품질 문제
2. **P0** — 신구대조 미수집: 핵심 비교 기능 불가
3. **P1** — hang 분리 누락: 조문 구조 정확성 문제
4. **P2** — 3단비교 누락: 위임조문이 있는데 rows 가 비어 있음
5. **P3** — commentary 부족 (<50%): 부분적 품질 문제

## Commentary 생성 가이드

commentary가 누락된 법률에 대해 보충할 때:

1. `sync` 로 받은 `articles/{lawId}.json` 의 조문 원문을 읽는다
2. 조문 내용을 기반으로 LLM에게 해설 생성 요청
3. 생성된 해설 앞에 `[AI 생성]` 태그 부착
4. 절대 원문 확인 없이 추측성 해설을 작성하지 않음 (LR-002)
5. 해설은 비법률 전공자가 이해할 수 있는 수준으로 작성
6. "이 조항은 ~에 대해 규정합니다" 같은 의미없는 반복 금지 → 구체적 의의/영향/적용사례 포함
