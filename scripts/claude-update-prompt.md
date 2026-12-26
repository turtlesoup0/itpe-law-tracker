# 법령 개정 반영 절차

`check-amendments.sh` 는 새 개정을 기록만 하고 데이터를 고치지 않는다.
개정이 감지되면 사람이 확인한 뒤, 아래 지시를 Claude Code 에 전달해 반영한다.

---

다음 법령에서 새 개정이 감지되었습니다: {{LAWS}}

## 작업 지시

조문·신구대조·3단비교·개정이력은 직접 작성하지 말고 원문 수집 도구로 만드세요.
완료 기준은 data-completeness-validator 스킬의 체크리스트를 따릅니다.

1. **원문 수집**: `/usr/bin/python3 scripts/sync-law-data.py sync <lawId>`
   - 조문, 신구대조, 3단비교, `src/lib/data/amendments.json` 이 함께 갱신됩니다.
   - 조문이 그대로면 기존 해설을 유지하고, 바뀐 조문은 "해설 필요"로 알려 줍니다.
2. **해설 작성**: "해설 필요"로 나온 조문만 원문을 근거로 작성합니다.
3. **검증**: 아래가 모두 통과해야 합니다.
   - `/usr/bin/python3 scripts/sync-law-data.py verify <lawId>`
   - "다음 각 목" 포함 호·항의 `mok[]` 누락 0건
   - `npm run build`
4. **커밋 및 배포**: 사용자가 커밋을 요청하면 배포까지 마칩니다 (LR-005).
   - 커밋 메시지: `fix: {법령명} {개정유형} 반영 ({개정일})`
   - `git push origin main`
   - `npx vercel --prod`

## 주의사항
- LR-002: 원문으로 검증되지 않은 데이터 생성 금지
- LR-003: 6가지 필수 항목 완전 수집 후 커밋
- LR-004: "다음 각 목" → mok[] 필수
