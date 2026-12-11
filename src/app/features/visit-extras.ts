import { DatePipe } from '@angular/common';
import { ChangeDetectionStrategy, Component, computed, inject, input, signal } from '@angular/core';
import { FormControl, FormGroup, ReactiveFormsModule } from '@angular/forms';
import { Api, errorMessage } from '../core/api';
import { facilityQuery } from '../core/query';
import { SessionStore } from '../core/session';
import { referralUrgencies } from '../domain/opd';
import { specialties } from '../domain/operations';

/** Referrals, and additions to a signed note. */
@Component({
  selector: 'tc-visit-extras',
  imports: [DatePipe, ReactiveFormsModule],
  template: `
    @let state = data();
    @if (state.state === 'error') {
      <p role="alert">{{ state.message }}</p>
    } @else if (state.state === 'ready') {
      @if (state.data.signed) {
        <section aria-labelledby="addenda-title">
          <h3 id="addenda-title">Addenda</h3>
          @for (item of state.data.addenda; track item.id) {
            <p class="entry">
              {{ item.text }}
              <small
                >{{ item.author }} · {{ item.createdAt | date: 'd MMM, HH:mm' : '+0530' }}</small
              >
            </p>
          } @empty {
            <p class="subtle">The signed note is locked. Add a correction or update here.</p>
          }
          <form [formGroup]="addendum" (submit)="$event.preventDefault(); saveAddendum()">
            <label
              >Addendum<textarea formControlName="text" rows="2" maxlength="500"></textarea>
            </label>
            <button type="submit" class="button secondary" [disabled]="busy()">Add addendum</button>
          </form>
        </section>
      }
      <section aria-labelledby="referral-title">
        <h3 id="referral-title">Referrals</h3>
        @for (item of state.data.referrals; track item.id) {
          <p class="entry">
            {{ item.specialty }}: {{ item.reason }}
            <small>{{ item.urgency }} · {{ item.status }}</small>
          </p>
        }
        <details>
          <summary>Refer to another department</summary>
          <form [formGroup]="referral" (submit)="$event.preventDefault(); sendReferral()">
            <label
              >Department
              <select formControlName="specialty">
                <option value="">Choose a department</option>
                @for (item of specialties; track item) {
                  <option [value]="item">{{ item }}</option>
                }
              </select>
            </label>
            <label
              >Urgency
              <select formControlName="urgency">
                @for (item of urgencies; track item) {
                  <option [value]="item">{{ item }}</option>
                }
              </select>
            </label>
            <label
              >Reason<textarea formControlName="reason" rows="2" maxlength="200"></textarea>
            </label>
            <button type="submit" class="button secondary" [disabled]="busy()">
              Send referral
            </button>
          </form>
        </details>
      </section>
      @if (error()) {
        <p class="field-error" role="alert">{{ error() }}</p>
      }
    }
  `,
  styles: `
    :host,
    section,
    form {
      display: grid;
      gap: 0.5rem;
    }
    :host {
      gap: 1rem;
    }
    h3,
    p {
      margin: 0;
    }
    h3 {
      font-size: 1rem;
    }
    .entry {
      display: grid;
      padding: 0.6rem 0.75rem;
      border: 1px solid var(--line);
      border-radius: 0.75rem;
    }
    small {
      color: var(--muted);
    }
    summary {
      min-height: 44px;
      padding-block: 0.6rem;
      cursor: pointer;
    }
    label {
      display: grid;
      gap: 0.3rem;
    }
    button {
      justify-self: start;
    }
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class VisitExtrasPanel {
  readonly encounterId = input.required<string>();
  private readonly api = inject(Api);
  private readonly store = inject(SessionStore);
  protected readonly specialties = specialties;
  protected readonly urgencies = referralUrgencies;
  protected readonly busy = signal(false);
  protected readonly error = signal('');
  protected readonly addendum = new FormGroup({
    text: new FormControl('', { nonNullable: true }),
  });
  protected readonly referral = new FormGroup({
    specialty: new FormControl('', { nonNullable: true }),
    urgency: new FormControl<string>('Routine', { nonNullable: true }),
    reason: new FormControl('', { nonNullable: true }),
  });
  private readonly reload = signal(0);
  private readonly params = computed(() => ({
    facility: this.store.facility()?.id ?? '',
    token: this.store.session()?.token ?? '',
    encounterId: this.encounterId(),
    reload: this.reload(),
  }));
  protected readonly data = facilityQuery(
    this.params,
    ({ facility, token, encounterId }) => this.api.visitExtras(token, facility, encounterId),
    undefined,
    true,
  );

  protected async saveAddendum() {
    if (await this.send('clinical/addendum', this.addendum.getRawValue())) this.addendum.reset();
  }

  protected async sendReferral() {
    if (await this.send('clinical/referrals', this.referral.getRawValue())) this.referral.reset();
  }

  private async send(path: string, body: Record<string, string>) {
    if (this.busy()) return false;
    this.busy.set(true);
    this.error.set('');
    const { facility, token, encounterId } = this.params();
    try {
      await this.api.execute(path, token, facility, { encounterId, ...body });
      this.reload.update((value) => value + 1);
      return true;
    } catch (error) {
      this.error.set(errorMessage(error));
      return false;
    } finally {
      this.busy.set(false);
    }
  }
}
