import { DOCUMENT } from '@angular/common';
import { inject } from '@angular/core';
import type { ActivatedRouteSnapshot, ViewTransitionInfo } from '@angular/router';

/** The patient dock destinations. Every other patient view sits one level below them. */
const tabViews = ['summary', 'health', 'visits', 'sharing'];

function screen(root: ActivatedRouteSnapshot) {
  let route = root;
  const path: string[] = [];
  while (route.firstChild) {
    route = route.firstChild;
    path.push(...route.url.map((segment) => segment.path));
  }
  const view: string = route.queryParams['view'] ?? '';
  const joined = path.join('/');
  const depth = joined === 'work/portal' && !tabViews.includes(view || 'summary') ? 2 : 1;
  return { key: joined + '?' + view, depth };
}

/** Chooses push, pop or fade for a route change, and keeps changes within one screen still. */
export function animateNavigation({ transition, from, to }: ViewTransitionInfo) {
  const document = inject(DOCUMENT);
  // A superseded transition rejects this promise; that is expected.
  void transition.finished.catch(() => undefined);
  const before = screen(from);
  const after = screen(to);
  const reduced = document.defaultView?.matchMedia('(prefers-reduced-motion: reduce)').matches;
  // Skipping would make the router log an error, so a still screen is styled instead.
  document.documentElement.dataset['nav'] =
    reduced || before.key === after.key
      ? 'none'
      : after.depth > before.depth
        ? 'push'
        : after.depth < before.depth
          ? 'pop'
          : 'fade';
}
