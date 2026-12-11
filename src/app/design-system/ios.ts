/** Marks work tables so phones can show them as grouped lists with their column names. */
export function labelStackedTables(root: HTMLElement) {
  for (const table of root.querySelectorAll<HTMLTableElement>(
    '.table-scroll table, .table-panel table',
  )) {
    const headings = [...table.querySelectorAll('thead th')].map(
      (heading) => heading.textContent?.trim() ?? '',
    );
    if (!headings.length) continue;
    // Changing display drops table semantics in some browsers, so state the roles.
    table.setAttribute('data-stack', '');
    table.setAttribute('role', 'table');
    for (const group of table.querySelectorAll('thead, tbody'))
      group.setAttribute('role', 'rowgroup');
    for (const row of table.querySelectorAll('tr')) row.setAttribute('role', 'row');
    for (const heading of table.querySelectorAll('thead th'))
      heading.setAttribute('role', 'columnheader');
    for (const row of table.querySelectorAll('tbody tr')) {
      [...row.children].forEach((cell, index) => {
        cell.setAttribute('role', cell.tagName === 'TH' ? 'rowheader' : 'cell');
        const label = headings[index];
        if (label && cell.getAttribute('data-label') !== label)
          cell.setAttribute('data-label', label);
      });
    }
  }
}

/**
 * Pull a sheet down by its header to dismiss it. Dismissal goes through the sheet's own
 * Close button, so busy states and unsaved-change guards still apply.
 */
export function enableSheetDrag(document: Document) {
  document.addEventListener('pointerdown', (start) => {
    const target = start.target as Element;
    const head = target.closest<HTMLElement>('dialog[open] .dialog-head');
    if (!head || target.closest('button, a, input, select')) return;
    if (!document.defaultView?.matchMedia('(max-width: 760px)').matches) return;
    const sheet = head.closest('dialog')!;
    let distance = 0;
    let velocity = 0;
    let last = { y: start.clientY, time: start.timeStamp };
    sheet.style.transition = 'none';
    const move = (event: PointerEvent) => {
      if (event.pointerId !== start.pointerId) return;
      const pull = event.clientY - start.clientY;
      // Upward pulls move a little and then hold, like a native sheet.
      distance = pull < 0 ? -Math.sqrt(-pull) * 2 : pull;
      velocity = (event.clientY - last.y) / Math.max(1, event.timeStamp - last.time);
      last = { y: event.clientY, time: event.timeStamp };
      sheet.style.translate = `0 ${distance}px`;
    };
    const end = (event: PointerEvent) => {
      if (event.pointerId !== start.pointerId) return;
      document.removeEventListener('pointermove', move);
      document.removeEventListener('pointerup', end);
      document.removeEventListener('pointercancel', end);
      sheet.style.transition = '';
      sheet.style.translate = '';
      const flicked = velocity > 0.6 && distance > 30;
      if (event.type === 'pointerup' && (distance > 110 || flicked))
        head.querySelector<HTMLButtonElement>('button[aria-label^="Close"]')?.click();
    };
    document.addEventListener('pointermove', move);
    document.addEventListener('pointerup', end);
    document.addEventListener('pointercancel', end);
  });
}
