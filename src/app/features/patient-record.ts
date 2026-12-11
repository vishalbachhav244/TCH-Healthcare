import { DatePipe } from '@angular/common';
import { ChangeDetectionStrategy, Component, computed, inject, input, signal } from '@angular/core';
import { FormControl, FormGroup, ReactiveFormsModule } from '@angular/forms';
import { Api, errorMessage } from '../core/api';
import { facilityQuery } from '../core/query';
import { SessionStore } from '../core/session';
import { backgroundKinds, recordCategories, type RecordEvent } from '../domain/patient-record';

/** Family history, immunizations and the dated record of one patient. */
@Component({
  selector: 'tc-patient-record',
  imports: [DatePipe, ReactiveFormsModule],
  template: `
    @let state = data();
    @if (state.state === 'loading') {
      <p class="card" role="status">Loading the record…</p>
    } @else if (state.state === 'error') {
      <p class="card" role="alert">{{ state.message }}</p>
    } @else {
      <section class="card" aria-label="Family history and immunizations">
        <h3>Family history</h3>
        <ul>
          @for (item of state.data.family; track item.id) {
            <li>
              {{ item.title }} <small>{{ item.detail }}</small>
            </li>
          } @empty {
            <li><small>None recorded here</small></li>
          }
        </ul>
        <h3>Immunizations</h3>
        <ul>
          @for (item of state.data.immunizations; track item.id) {
            <li>
              {{ item.title }} <small>{{ item.at | date: 'MMM y' : '+0530' }}</small>
            </li>
          } @empty {
            <li><small>None recorded here</small></li>
          }
        </ul>
        <details>
          <summary>Add to the record</summary>
          <form [formGroup]="form" (submit)="$event.preventDefault(); add()">
            <label
              >Type
              <select formControlName="kind">
                @for (kind of kinds; track kind) {
                  <option [value]="kind">{{ kind }}</option>
                }
              </select>
            </label>
            <label>Condition or vaccine<input formControlName="title" maxlength="80" /></label>
            <label>Relative or note<input formControlName="detail" maxlength="120" /></label>
            @if (error()) {
              <p class="field-error" role="alert">{{ error() }}</p>
            }
            <button type="submit" class="button secondary" [disabled]="busy()">Save</button>
          </form>
        </details>
      </section>
      <section class="card" aria-label="Timeline">
        <h3>Timeline</h3>
        <label
          >Show
          <select #category (change)="filter.set(category.value)">
            <option value="">Everything</option>
            @for (item of categories; track item) {
              <option [value]="item">{{ item }}</option>
            }
          </select>
        </label>
        <ol>
          @for (event of shown(state.data.timeline); track event.id) {
            <li>
              <small>{{ event.at | date: 'd MMM y' : '+0530' }} · {{ event.category }}</small>
              <strong>{{ event.title }}</strong>
              <span>{{ event.detail }}</span>
            </li>
          } @empty {
            <li><small>Nothing of this kind is on the record.</small></li>
          }
        </ol>
      </section>
    }
  `,
  styles: `
    :host,
    form {
      display: grid;
      gap: 0.7rem;
      min-width: 0;
    }
    .card {
      margin: 0;
      padding: 0.9rem 1rem;
      border-radius: 1.1rem;
      background: var(--surface);
      box-shadow:
        0 1px 2px rgb(0 0 0 / 5%),
        0 8px 24px rgb(0 0 0 / 5%);
    }
    h3 {
      margin: 0.4rem 0 0.25rem;
      color: var(--muted);
      font-size: 0.8rem;
    }
    ul,
    ol,
    p {
      margin: 0;
      padding: 0;
      list-style: none;
      overflow-wrap: anywhere;
    }
    ol li {
      display: grid;
      padding-block: 0.55rem;
      border-block-start: 1px solid var(--line);
    }
    small {
      color: var(--muted);
      font-size: 0.85rem;
    }
    summary {
      min-height: 44px;
      padding-block: 0.6rem;
      cursor: pointer;
    }
    label {
      display: grid;
      gap: 0.25rem;
      min-width: 0;
    }
    input,
    select {
      width: 100%;
      min-width: 0;
    }
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class PatientRecordPanel {
  readonly encounterId = input.required<string>();
  private readonly api = inject(Api);
  private readonly store = inject(SessionStore);
  protected readonly kinds = backgroundKinds;
  protected readonly categories = recordCategories;
  protected readonly filter = signal('');
  protected readonly busy = signal(false);
  protected readonly error = signal('');
  protected readonly form = new FormGroup({
    kind: new FormControl<string>(backgroundKinds[0], { nonNullable: true }),
    title: new FormControl('', { nonNullable: true }),
    detail: new FormControl('', { nonNullable: true }),
  });
  private readonly reload = signal(0);
  private readonly params = computed(() => ({
    token: this.store.session()?.token ?? '',
    facility: this.store.facility()?.id ?? '',
    encounterId: this.encounterId(),
    reload: this.reload(),
  }));
  protected readonly data = facilityQuery(
    this.params,
    ({ token, facility, encounterId }) => this.api.patientRecord(token, facility, encounterId),
    undefined,
    true,
  );

  protected shown(events: RecordEvent[]) {
    const category = this.filter();
    return events.filter((event) => !category || event.category === category).slice(0, 30);
  }

  protected async add() {
    if (this.busy()) return;
    this.busy.set(true);
    this.error.set('');
    const { token, facility, encounterId } = this.params();
    try {
      await this.api.execute('clinical/background', token, facility, {
        encounterId,
        ...this.form.getRawValue(),
      });
      this.form.controls.title.reset();
      this.form.controls.detail.reset();
      this.reload.update((value) => value + 1);
    } catch (error) {
      this.error.set(errorMessage(error));
    } finally {
      this.busy.set(false);
    }
  }
}
