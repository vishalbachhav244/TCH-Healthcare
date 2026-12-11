import { DatePipe, formatDate } from '@angular/common';
import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import {
  FormControl,
  NonNullableFormBuilder,
  ReactiveFormsModule,
  Validators,
} from '@angular/forms';
import { NgIcon } from '@ng-icons/core';
import { Api, errorMessage } from '../core/api';
import { facilityQuery } from '../core/query';
import { SessionStore } from '../core/session';
import {
  exchangeRecordKinds,
  type ConsentAction,
  type RecordReference,
  type RequestSummary,
} from '../domain/interoperability';

const recordLabels: Record<RecordReference['kind'], string> = {
  'Laboratory report': 'Report',
  'Imaging report': 'Imaging report',
  'Discharge summary': 'Discharge summary',
  'Patient document': 'Document',
};

function releaseDate(time: number) {
  return formatDate(time, 'd MMM y, HH:mm', 'en', '+0530') + ' IST';
}

@Component({
  selector: 'tc-patient-sharing',
  imports: [DatePipe, NgIcon, ReactiveFormsModule],
  templateUrl: './patient-sharing.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class PatientSharing {
  private readonly api = inject(Api);
  private readonly store = inject(SessionStore);
  protected readonly reload = signal(0);
  protected readonly notice = signal('');
  protected readonly error = signal('');
  protected readonly busy = signal(false);
  protected readonly recordKinds = exchangeRecordKinds;
  protected readonly labels = recordLabels;
  protected readonly connector = new FormControl('', {
    nonNullable: true,
    validators: [Validators.required],
  });
  protected readonly code = signal<{ code: string; expiresAt: number } | undefined>(undefined);
  protected readonly selected = signal<
    { request: RequestSummary; action: ConsentAction } | undefined
  >(undefined);
  protected readonly grant = inject(NonNullableFormBuilder).group({
    recordKind: new FormControl<RecordReference['kind']>('Laboratory report', {
      nonNullable: true,
    }),
    recordSelection: ['', Validators.required],
    hours: ['24', Validators.required],
  });
  private readonly scope = computed(() => ({
    facility: this.store.facility()?.id ?? '',
    token: this.store.session()?.token ?? '',
    reload: this.reload(),
  }));
  protected readonly response = facilityQuery(this.scope, ({ token, facility }) =>
    this.api.patientSharing(token, facility),
  );
  protected readonly recordKind = toSignal(this.grant.controls.recordKind.valueChanges, {
    initialValue: this.grant.controls.recordKind.value,
  });
  private readonly catalogue = computed(() => {
    const response = this.response();
    if (response.state !== 'ready') return [];
    const data = response.data;
    const entry = (kind: RecordReference['kind'], id: string, version: number, label: string) => ({
      kind,
      id,
      version,
      label,
    });
    return [
      ...data.reports.map((r) =>
        entry('Laboratory report', r.id, r.version, r.test + ' · ' + r.accession),
      ),
      ...data.imagingReports.map((r) =>
        entry('Imaging report', r.id, r.version, r.study + ' · ' + releaseDate(r.publishedAt)),
      ),
      ...data.dischargeSummaries.map((r) =>
        entry(
          'Discharge summary',
          r.admissionId,
          r.version,
          'Discharge summary · ' + releaseDate(r.releasedAt),
        ),
      ),
      ...data.documents.map((r) =>
        entry('Patient document', r.id, r.version, r.title + ' · ' + r.format),
      ),
    ];
  });
  protected readonly choices = computed(() =>
    this.catalogue().filter((item) => item.kind === this.recordKind()),
  );
  private readonly selection = toSignal(this.grant.controls.recordSelection.valueChanges, {
    initialValue: '',
  });
  protected readonly others = computed(() => {
    const chosen = this.selection().split('|')[0];
    return chosen ? this.catalogue().filter((item) => item.id !== chosen) : [];
  });
  /** Extra records ticked for this consent, as `kind|id|version`. */
  protected readonly extras = signal<ReadonlySet<string>>(new Set());

  /** Other records of the type being shared, capped at what one consent holds. */
  protected readonly sameKind = computed(() =>
    this.others()
      .filter((item) => item.kind === this.recordKind())
      .slice(0, 10),
  );

  protected toggleKind(on: boolean) {
    const values = this.sameKind().map((item) => item.kind + '|' + item.id + '|' + item.version);
    const next = new Set(this.extras());
    for (const value of values)
      if (on && next.size < 10) next.add(value);
      else if (!on) next.delete(value);
    this.extras.set(next);
  }

  protected toggleExtra(value: string, on: boolean) {
    const next = new Set(this.extras());
    if (on) next.add(value);
    else next.delete(value);
    this.extras.set(next);
  }

  protected async issue() {
    if (this.busy() || this.connector.invalid) return;
    const { token, facility } = this.scope();
    this.busy.set(true);
    this.error.set('');
    this.code.set(undefined);
    try {
      const code = await this.api.matchingCode(token, facility, this.connector.value);
      this.code.set(code);
    } catch (error) {
      this.error.set(errorMessage(error));
    } finally {
      this.busy.set(false);
    }
  }

  protected async copy() {
    const code = this.code();
    if (!code) return;
    try {
      await navigator.clipboard.writeText(code.code);
      this.notice.set('Matching code copied.');
    } catch {
      this.notice.set('Select and copy the matching code shown above.');
    }
  }

  protected open(request: RequestSummary, action: ConsentAction, dialog: HTMLDialogElement) {
    this.selected.set({ request, action });
    this.grant.reset();
    this.extras.set(new Set());
    this.error.set('');
    dialog.showModal();
  }

  protected async decide(dialog: HTMLDialogElement) {
    const target = this.selected();
    if (!target || this.busy() || (target.action === 'grant' && this.grant.invalid)) return;
    const { token, facility } = this.scope();
    this.busy.set(true);
    this.notice.set('');
    this.error.set('');
    try {
      const { recordSelection, hours, recordKind } = this.grant.getRawValue();
      const [reportId, recordVersion] = recordSelection.split('|');
      await this.api.decideReportConsent(
        token,
        facility,
        target.request,
        target.action,
        target.action === 'grant'
          ? {
              reportId,
              recordVersion,
              hours,
              recordKind,
              additional: [...this.extras()]
                .filter((value) => value.split('|')[1] !== reportId)
                .join('\n'),
            }
          : undefined,
      );
      this.notice.set(
        target.action === 'grant'
          ? recordLabels[recordKind] + ' access granted.'
          : target.action === 'decline'
            ? 'Request declined.'
            : recordLabels[target.request.recordKind ?? 'Laboratory report'] + ' access revoked.',
      );
      dialog.close();
    } catch (error) {
      this.error.set(errorMessage(error));
    } finally {
      this.busy.set(false);
    }
  }
}
