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

/** Chooses push, pop or fade for a route change, and skips changes that stay on one screen. */
export function animateNavigation({ transition, from, to }: ViewTransitionInfo) {
  const document = inject(DOCUMENT);
  // Skipped or superseded transitions reject these promises; that is expected.
  const ignore = () => undefined;
  void transition.ready.catch(ignore);
  void transition.finished.catch(ignore);
  const before = screen(from);
  const after = screen(to);
  const reduced = document.defaultView?.matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (reduced || before.key === after.key) {
    transition.skipTransition();
    return;
  }
  document.documentElement.dataset['nav'] =
    after.depth > before.depth ? 'push' : after.depth < before.depth ? 'pop' : 'fade';
}
