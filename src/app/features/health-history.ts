import { DatePipe } from '@angular/common';
import { ChangeDetectionStrategy, Component, computed, inject, input, signal } from '@angular/core';
import { FormControl, ReactiveFormsModule, Validators } from '@angular/forms';
import { Api, errorMessage } from '../core/api';
import { facilityQuery } from '../core/query';
import { SessionStore } from '../core/session';
import { StatusTone } from '../design-system/format';
import {
  healthHistoryCategories,
  healthHistoryOptions,
  type HealthHistoryOption,
} from '../domain/health-history';

@Component({
  selector: 'tc-health-history',
  imports: [DatePipe, ReactiveFormsModule, StatusTone],
  templateUrl: './health-history.html',
  styles: `
    :host {
      display: block;
      min-inline-size: 0;
    }
    .history-group {
      margin-block-start: 12px;
    }
    .history-entries {
      list-style: none;
      margin: 0;
      padding: 0;
    }
    .history-rows {
      display: flex;
      flex-wrap: wrap;
      gap: 8px 16px;
      align-items: center;
      padding-block: 8px;
    }
    .history-rows + .history-rows {
      border-block-start: 1px solid var(--line);
    }
    .history-item {
      flex: 1 1 8rem;
    }
    .history-item small {
      display: block;
      color: var(--muted);
    }
    .history-editor {
      margin-block-start: 12px;
      max-width: 28rem;
    }
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class HealthHistory {
  readonly encounterId = input<string>();
  private readonly api = inject(Api);
  private readonly store = inject(SessionStore);
  protected readonly reload = signal(0);
  protected readonly error = signal('');
  protected readonly notice = signal('');
  protected readonly busy = signal(false);
  protected readonly withdrawal = signal('');
  protected readonly code = new FormControl<HealthHistoryOption['code'] | ''>('', {
    nonNullable: true,
    validators: Validators.required,
  });
  protected readonly options = healthHistoryCategories.map((category) => ({
    category,
    items: healthHistoryOptions.filter((item) => item.category === category),
  }));
  private readonly scope = computed(() => ({
    token: this.store.session()?.token ?? '',
    facility: this.store.facility()?.id ?? '',
    encounterId: this.encounterId(),
    reload: this.reload(),
  }));
  protected readonly data = facilityQuery(this.scope, ({ token, facility, encounterId }) =>
    this.api.healthHistory(token, facility, encounterId),
  );
  protected readonly categories = computed(() => {
    const state = this.data();
    const entries = state.state === 'ready' ? state.data.entries : [];
    return healthHistoryCategories
      .map((category) => ({
        category,
        entries: entries.filter((entry) => entry.category === category),
      }))
      .filter((group) => group.entries.length > 0);
  });

  protected async save(heading: HTMLElement, withdrawal?: string) {
    const scope = this.scope();
    const { token, facility, encounterId } = scope;
    const code = this.code.value;
    if (!encounterId || this.busy() || (!withdrawal && !code)) return;
    const state = this.data();
    if (state.state !== 'ready' || !state.data.editable) return;
    heading.focus();
    this.error.set('');
    this.notice.set('');
    this.busy.set(true);
    try {
      if (withdrawal)
        await this.api.withdrawHealthHistory(token, facility, encounterId, withdrawal);
      else if (code) await this.api.addHealthHistory(token, facility, encounterId, code);
      if (scope === this.scope()) {
        this.withdrawal.set('');
        this.code.reset();
        this.notice.set(withdrawal ? 'Draft withdrawn.' : 'Health history draft added.');
      }
    } catch (error) {
      if (scope === this.scope()) this.error.set(errorMessage(error));
    } finally {
      this.busy.set(false);
    }
  }
}
