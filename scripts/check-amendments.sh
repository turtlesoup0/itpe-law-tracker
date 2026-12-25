#!/bin/bash
# ---------------------------------------------------------------------------
# 법령 개정 감지 (기록만 남김)
#
# crontab: 0 0 * * * <프로젝트>/scripts/check-amendments.sh >> /tmp/law-tracker-cron.log 2>&1
#
# 데이터는 고치지 않는다. 새 개정이 나오면 사람이 확인한 뒤
# scripts/claude-update-prompt.md 의 절차로 반영한다.
# 종료코드: 0=변경없음, 1=새 개정 감지, 2=조회 실패 (그 밖의 값은 실행 오류)
# ---------------------------------------------------------------------------

set -uo pipefail

SCRIPT_DIR="$(cd "$(dirname "$0")" && pwd)"
log() { echo "[$(date '+%Y-%m-%d %H:%M:%S')] $*"; }

echo "============================================"
log "법령 개정 감지 시작"

python3 "$SCRIPT_DIR/amendment-detector.py" 2>&1
CODE=$?

case $CODE in
  0) log "변경 없음." ;;
  1) log "새 개정이 있음. 반영 필요." ;;
  *) log "오류로 확인을 마치지 못함 (exit=$CODE)." ;;
esac
exit $CODE
