/**
 * 신구대조 diff 하이라이팅 유틸리티
 */

/**
 * 단어 단위로 oldText/newText를 비교하여 변경 부분에 HTML 태그를 씌운다.
 */
export function highlightDiff(
  oldText: string,
  newText: string,
): { oldHtml: string; newHtml: string } {
  if (!oldText)
    return {
      oldHtml: "",
      newHtml: `<span class="bg-success/25 underline">${escapeHtml(newText)}</span>`,
    };
  if (!newText)
    return {
      oldHtml: `<span class="bg-destructive/25 line-through">${escapeHtml(oldText)}</span>`,
      newHtml: "",
    };

  const oldWords = oldText.split(/(\s+)/);
  const newWords = newText.split(/(\s+)/);

  // 최장 공통 부분열. 같은 자리끼리 비교하면 단어 하나만 끼어도 뒤가 전부 바뀐 것으로 보인다.
  const n = oldWords.length;
  const m = newWords.length;
  const lcs = Array.from({ length: n + 1 }, () => new Uint16Array(m + 1));
  for (let i = n - 1; i >= 0; i--) {
    for (let j = m - 1; j >= 0; j--) {
      lcs[i][j] =
        oldWords[i] === newWords[j]
          ? lcs[i + 1][j + 1] + 1
          : Math.max(lcs[i + 1][j], lcs[i][j + 1]);
    }
  }

  let oldHtml = "";
  let newHtml = "";
  const removed = (w: string) =>
    w.trim()
      ? `<span class="bg-destructive/25 line-through rounded px-0.5">${escapeHtml(w)}</span>`
      : w;
  const added = (w: string) =>
    w.trim()
      ? `<span class="bg-success/25 underline rounded px-0.5">${escapeHtml(w)}</span>`
      : w;

  let i = 0;
  let j = 0;
  while (i < n || j < m) {
    if (i < n && j < m && oldWords[i] === newWords[j]) {
      oldHtml += escapeHtml(oldWords[i++]);
      newHtml += escapeHtml(newWords[j++]);
    } else if (j >= m || (i < n && lcs[i + 1][j] >= lcs[i][j + 1])) {
      oldHtml += removed(oldWords[i++]);
    } else {
      newHtml += added(newWords[j++]);
    }
  }

  return { oldHtml, newHtml };
}

function escapeHtml(text: string): string {
  return text
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}
