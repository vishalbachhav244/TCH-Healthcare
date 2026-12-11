import { provideHttpClient, withInterceptors } from '@angular/common/http';
import { isDevMode, type ApplicationConfig } from '@angular/core';
import { provideRouter, withInMemoryScrolling, withViewTransitions } from '@angular/router';
import { animateNavigation } from './design-system/navigation-motion';
import { provideIcons } from '@ng-icons/core';
import { provideServiceWorker } from '@angular/service-worker';
import { routes } from './app.routes';
import { LocalDoseLog } from './core/dose-log.local';
import { DoseLog } from './domain/dose-log';
import { evaluationAvailable, evaluationInterceptor } from './core/evaluation';
import { icons } from './design-system/icons';

export const appConfig: ApplicationConfig = {
  providers: [
    provideRouter(
      routes,
      withViewTransitions({
        skipInitialTransition: true,
        onViewTransitionCreated: animateNavigation,
      }),
      withInMemoryScrolling({ scrollPositionRestoration: 'enabled', anchorScrolling: 'enabled' }),
    ),
    provideHttpClient(withInterceptors([evaluationInterceptor])),
    provideIcons(icons),
    { provide: DoseLog, useClass: LocalDoseLog },
    provideServiceWorker('ngsw-worker.js', {
      enabled: evaluationAvailable && !isDevMode(),
      registrationStrategy: 'registerWhenStable:30000',
    }),
  ],
};
