/**
 * A success banner fades out a few seconds after it appears. When a screen swaps the text of a
 * banner that is still on the page, the fade has already run and the new message would stay
 * hidden. Replaying the animation whenever the text changes keeps every message visible.
 */
export function replayNoticeOnChange(document: Document) {
  if (typeof MutationObserver === 'undefined') return;
  new MutationObserver((records) => {
    const seen = new Set<Element>();
    for (const record of records) {
      const target = record.target.nodeType === 3 ? record.target.parentElement : record.target;
      const notice = (target as Element | null)?.closest?.('.inline-notice.success');
      if (notice && !seen.has(notice)) {
        seen.add(notice);
        for (const animation of notice.getAnimations()) {
          animation.cancel();
          animation.play();
        }
      }
    }
  }).observe(document.body, { subtree: true, childList: true, characterData: true });
}
