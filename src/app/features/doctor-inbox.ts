import { DatePipe } from '@angular/common';
import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { NgIcon } from '@ng-icons/core';
import { Api, errorMessage } from '../core/api';
import { facilityQuery } from '../core/query';
import { SessionStore } from '../core/session';
import { LaboratoryPanel } from './lab-panel';

const sections = ['Results', 'To sign', 'Follow-ups'] as const;

@Component({
  imports: [DatePipe, LaboratoryPanel, NgIcon, RouterLink],
  template: `
    <h1>Inbox</h1>
    @let state = data();
    @if (state.state === 'loading') {
      <p class="card" role="status">Loading inbox…</p>
    } @else if (state.state === 'error') {
      <p class="card" role="alert">{{ state.message }}</p>
    } @else {
      <div class="segments" role="group" aria-label="Inbox sections">
        @for (name of sections; track name) {
          <button
            type="button"
            [attr.aria-pressed]="section() === name"
            (click)="section.set(name)"
          >
            {{ name }} <span>{{ counts()[name] }}</span>
          </button>
        }
      </div>
      @if (error()) {
        <p class="card" role="alert">{{ error() }}</p>
      }
      <p class="sr-only" role="status">{{ notice() }}</p>
      @switch (section()) {
        @case ('Results') {
          @for (result of state.data.results; track result.id) {
            <article class="card" [attr.aria-label]="result.test + ' for ' + result.patient">
              <div class="head">
                <span class="main"
                  ><strong>{{ result.test }}</strong>
                  <small
                    >{{ result.patient }} · {{ result.changedAt | date: 'd MMM' : '+0530' }}</small
                  ></span
                >
                @if (result.reviewedAt) {
                  <span class="pill green">Reviewed</span>
                } @else {
                  <span class="pill">New</span>
                }
              </div>
              <p>{{ result.finding }}</p>
              @if (result.panel; as panel) {
                <details>
                  <summary>Show measurements</summary>
                  <tc-lab-panel [panel]="panel" />
                </details>
              }
              @if (!result.reviewedAt) {
                <button
                  type="button"
                  class="button secondary"
                  [disabled]="busy()"
                  (click)="review(result.id)"
                >
                  Mark reviewed
                </button>
              }
            </article>
          } @empty {
            <p class="card">No results are waiting.</p>
          }
        }
        @case ('To sign') {
          <ul class="card list" aria-label="To sign">
            @for (item of state.data.unsigned; track item.id) {
              <li>
                <a
                  class="row"
                  routerLink="/work/clinical"
                  [queryParams]="{ open: item.appointmentId }"
                >
                  <span class="main"
                    ><strong>{{ item.patient }}</strong> <small>Unsigned consultation</small></span
                  ><ng-icon name="next" aria-hidden="true" />
                </a>
              </li>
            }
            @for (item of state.data.drafts; track item.id) {
              <li>
                <a
                  class="row"
                  routerLink="/work/clinical"
                  [queryParams]="{ open: item.appointmentId }"
                >
                  <span class="main"
                    ><strong>{{ item.patient }}</strong>
                    <small>Prescription to sign · {{ item.medication }}</small></span
                  ><ng-icon name="next" aria-hidden="true" />
                </a>
              </li>
            }
            @if (!state.data.unsigned.length && !state.data.drafts.length) {
              <li class="empty">Everything is signed.</li>
            }
          </ul>
        }
        @case ('Follow-ups') {
          <ul class="card list" aria-label="Follow-ups">
            @for (item of state.data.followUps; track item.id) {
              <li class="row">
                <span class="main"
                  ><strong>{{ item.patient }}</strong>
                  <small
                    >{{ item.purpose }} · {{ item.startsOn | date: 'd MMM' }} to
                    {{ item.endsOn | date: 'd MMM' }}</small
                  ></span
                >
                <span class="pill" [class.red]="item.state === 'Overdue'">{{ item.state }}</span>
              </li>
            } @empty {
              <li class="empty">No follow-ups are open. Request one from a signed consultation.</li>
            }
          </ul>
        }
      }
    }
  `,
  styleUrl: './doctor-screens.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class DoctorInboxPage {
  private readonly api = inject(Api);
  private readonly store = inject(SessionStore);
  private readonly refresh = signal(0);
  protected readonly sections = sections;
  protected readonly section = signal<(typeof sections)[number]>('Results');
  protected readonly busy = signal(false);
  protected readonly error = signal('');
  protected readonly notice = signal('');
  protected readonly data = facilityQuery(
    computed(() => ({
      token: this.store.session()?.token ?? '',
      facility: this.store.facility()?.id ?? '',
      refresh: this.refresh(),
    })),
    ({ token, facility }) => this.api.doctorInbox(token, facility),
    undefined,
    true,
  );
  protected readonly counts = computed(() => {
    const state = this.data();
    const inbox = state.state === 'ready' ? state.data : undefined;
    return {
      Results: inbox?.results.filter((row) => !row.reviewedAt).length ?? 0,
      'To sign': (inbox?.unsigned.length ?? 0) + (inbox?.drafts.length ?? 0),
      'Follow-ups': inbox?.followUps.length ?? 0,
    };
  });

  protected async review(id: string) {
    if (this.busy()) return;
    this.busy.set(true);
    this.error.set('');
    try {
      await this.api.execute(
        'clinical/results/review',
        this.store.session()?.token ?? '',
        this.store.facility()?.id ?? '',
        { orderId: id },
      );
      this.notice.set('Result marked as reviewed.');
      this.refresh.update((value) => value + 1);
    } catch (error) {
      this.error.set(errorMessage(error));
    } finally {
      this.busy.set(false);
    }
  }
}
