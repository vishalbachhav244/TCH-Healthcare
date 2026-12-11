import {
  ChangeDetectionStrategy,
  Component,
  computed,
  ElementRef,
  inject,
  signal,
  viewChild,
} from '@angular/core';
import { DatePipe } from '@angular/common';
import { toSignal } from '@angular/core/rxjs-interop';
import { FormControl, FormGroup, ReactiveFormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { NgIcon } from '@ng-icons/core';
import { debounceTime } from 'rxjs';
import { Api, errorMessage } from '../core/api';
import { facilityQuery } from '../core/query';
import { SessionStore } from '../core/session';
import { missedOutcomes, type DeskArrival } from '../domain/front-desk';
import type { Patient } from '../domain/operations';

@Component({
  imports: [DatePipe, NgIcon, ReactiveFormsModule, RouterLink],
  templateUrl: './front-desk.html',
  styleUrl: './front-desk.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class FrontDeskPage {
  private readonly api = inject(Api);
  protected readonly store = inject(SessionStore);
  private readonly walkInDialog = viewChild<ElementRef<HTMLDialogElement>>('walkIn');
  protected readonly filter = signal('');
  protected readonly reload = signal(0);
  protected readonly busy = signal('');
  protected readonly notice = signal('');
  protected readonly error = signal('');
  protected readonly formError = signal('');
  protected readonly chosen = signal<Patient | undefined>(undefined);
  protected readonly registering = signal(false);

  protected readonly outcomes = missedOutcomes;
  protected readonly lookup = new FormControl('', { nonNullable: true });
  protected readonly form = new FormGroup({
    name: new FormControl('', { nonNullable: true }),
    age: new FormControl('', { nonNullable: true }),
    mobile: new FormControl('', { nonNullable: true }),
    practitionerId: new FormControl('', { nonNullable: true }),
    reason: new FormControl('', { nonNullable: true }),
    confirmNew: new FormControl(false, { nonNullable: true }),
  });

  private readonly params = computed(() => ({
    facility: this.store.facility()?.id ?? '',
    token: this.store.session()?.token ?? '',
    reload: this.reload(),
  }));
  protected readonly data = facilityQuery(
    this.params,
    ({ facility, token }) => this.api.frontDesk(token, facility),
    undefined,
    true,
  );

  private readonly query = toSignal(this.lookup.valueChanges.pipe(debounceTime(220)), {
    initialValue: '',
  });
  private readonly searchParams = computed(() => {
    const query = this.query().trim();
    return {
      facility: query.length > 1 ? (this.store.facility()?.id ?? '') : '',
      token: this.store.session()?.token ?? '',
      query,
    };
  });
  protected readonly matches = facilityQuery(this.searchParams, ({ facility, token, query }) =>
    this.api.patients('patients', token, facility, query),
  );

  protected readonly arrivals = computed(() => {
    const state = this.data();
    const text = this.filter().trim().toLowerCase();
    if (state.state !== 'ready') return [];
    return state.data.arrivals.filter((row) =>
      (row.patient + ' ' + row.patientId + ' ' + row.clinician).toLowerCase().includes(text),
    );
  });

  protected openWalkIn(practitionerId = '') {
    this.form.reset({ practitionerId });
    this.lookup.reset();
    this.chosen.set(undefined);
    this.registering.set(false);
    this.formError.set('');
    this.walkInDialog()?.nativeElement.showModal();
  }

  protected choose(patient: Patient | undefined) {
    this.chosen.set(patient);
    this.formError.set('');
  }

  protected async arrive(row: DeskArrival) {
    if (this.busy()) return;
    this.busy.set(row.appointmentId);
    this.error.set('');
    this.notice.set('');
    try {
      await this.run('reception/arrive', { appointmentId: row.appointmentId });
      this.notice.set(`${row.patient} is checked in and in the queue.`);
    } catch (error) {
      this.error.set(errorMessage(error));
    } finally {
      this.busy.set('');
    }
  }

  protected async referralBooked(referralId: string) {
    if (this.busy()) return;
    this.busy.set(referralId);
    this.error.set('');
    try {
      await this.run('reception/referral-booked', { referralId });
      this.notice.set('Referral closed.');
    } catch (error) {
      this.error.set(errorMessage(error));
    } finally {
      this.busy.set('');
    }
  }

  protected async missedOutcome(appointmentId: string, outcome: string) {
    if (!outcome || this.busy()) return;
    this.busy.set(appointmentId);
    this.error.set('');
    try {
      await this.run('reception/missed-followup', { appointmentId, outcome });
      this.notice.set('Follow-up recorded.');
    } catch (error) {
      this.error.set(errorMessage(error));
    } finally {
      this.busy.set('');
    }
  }

  protected async submitWalkIn() {
    if (this.busy()) return;
    const { confirmNew, ...values } = this.form.getRawValue();
    const patient = this.chosen();
    if (!patient && !this.registering()) {
      this.formError.set('Choose a patient, or register a new one.');
      return;
    }
    if (!values.practitionerId) {
      this.formError.set('Choose a doctor.');
      return;
    }
    this.busy.set('walk-in');
    this.formError.set('');
    try {
      await this.run('reception/walk-in', {
        ...values,
        patientId: patient?.id ?? '',
        confirmNew: confirmNew ? 'yes' : '',
      });
      this.notice.set(`${patient?.name ?? values.name.trim()} is in the queue.`);
      this.walkInDialog()?.nativeElement.close();
    } catch (error) {
      this.formError.set(errorMessage(error));
    } finally {
      this.busy.set('');
    }
  }

  private async run(path: string, body: Record<string, string>) {
    await this.api.execute(
      path,
      this.store.session()?.token ?? '',
      this.store.facility()?.id ?? '',
      body,
    );
    this.reload.update((value) => value + 1);
  }
}
