import { DatePipe } from '@angular/common';
import {
  ChangeDetectionStrategy,
  Component,
  computed,
  ElementRef,
  inject,
  signal,
  viewChild,
} from '@angular/core';
import { NonNullableFormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { toSignal } from '@angular/core/rxjs-interop';
import { RouterLink } from '@angular/router';
import { NgIcon } from '@ng-icons/core';
import { Api, errorMessage } from '../core/api';
import { downloadBlob } from '../core/download';
import { facilityQuery } from '../core/query';
import { SessionStore } from '../core/session';
import { Rupees, StatusTone } from '../design-system/format';
import { dayInIndia, invoiceStatus, shiftDay } from '../domain/operations';
import type { LabOrder } from '../domain/diagnostics';
import type { FollowUpDetails } from '../domain/continuity';
import { PatientSharing } from './patient-sharing';
import { ContactPreferences } from './contact-preferences';
import { PatientDocumentLibrary } from './patient-documents';
import { FamilyAccess } from './family-access';
import { HealthHistory } from './health-history';
import { PatientNotifications } from './patient-notifications';
import type { PatientNotificationTarget } from '../domain/patient-notifications';
import { DischargeDocument } from './discharge-document';
import type { DischargeDocument as ReleasedSummary } from '../domain/discharge';
import type { ReleasedImagingReport } from '../domain/radiology';
import type { PortalInvoice, PortalPaymentReceipt } from '../domain/portal';

@Component({
  imports: [
    DatePipe,
    DischargeDocument,
    NgIcon,
    PatientSharing,
    ContactPreferences,
    PatientDocumentLibrary,
    FamilyAccess,
    HealthHistory,
    PatientNotifications,
    ReactiveFormsModule,
    Rupees,
    RouterLink,
    StatusTone,
  ],
  templateUrl: './portal.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class Portal {
  private readonly api = inject(Api);
  private readonly careViews = viewChild<ElementRef<HTMLElement>>('careViews');
  protected readonly store = inject(SessionStore);
  protected readonly today = dayInIndia();
  protected readonly latest = shiftDay(this.today, 90);
  protected readonly active = signal<
    | 'visits'
    | 'records'
    | 'billing'
    | 'sharing'
    | 'medications'
    | 'preferences'
    | 'documents'
    | 'family'
    | 'notifications'
    | 'health'
  >('visits');
  protected readonly showAppointmentSummary = computed(
    () => !['family', 'notifications', 'health'].includes(this.active()),
  );
  protected readonly invoiceStatus = invoiceStatus;
  protected readonly report = signal<LabOrder | undefined>(undefined);
  protected readonly imagingReport = signal<ReleasedImagingReport | undefined>(undefined);
  protected readonly dischargeSummary = signal<ReleasedSummary | undefined>(undefined);
  protected readonly busy = signal(false);
  protected readonly message = signal('');
  protected readonly error = signal('');
  protected readonly pass = signal('');
  protected readonly qr = signal('');
  protected readonly booking = signal(false);
  protected readonly paymentBill = signal<PortalInvoice | undefined>(undefined);
  protected readonly paymentReceipt = signal<PortalPaymentReceipt | undefined>(undefined);
  protected readonly paymentBusy = signal(false);
  protected readonly paymentError = signal('');
  private paymentIdentity?: { token: string; facility: string };
  private paymentTrigger?: HTMLButtonElement;
  protected readonly selectedFollowUp = signal<FollowUpDetails | undefined>(undefined);
  protected readonly earliestBooking = computed(() => {
    const start = this.selectedFollowUp()?.startsOn;
    return start && start > this.today ? start : this.today;
  });

  protected readonly latestBooking = computed(() => this.selectedFollowUp()?.endsOn ?? this.latest);
  protected readonly reload = signal(0);
  protected readonly form = inject(NonNullableFormBuilder).group({
    practitionerId: ['', Validators.required],
    day: [this.today, Validators.required],
    time: ['', Validators.required],
  });
  private readonly practitionerId = toSignal(this.form.controls.practitionerId.valueChanges, {
    initialValue: '',
  });
  private readonly bookingDay = toSignal(this.form.controls.day.valueChanges, {
    initialValue: this.today,
  });
  private readonly scope = computed(() => ({
    token: this.store.session()?.token ?? '',
    facility: this.store.facility()?.id ?? '',
    reload: this.reload(),
  }));
  protected readonly data = facilityQuery(this.scope, ({ token, facility }) =>
    this.api.portal(token, facility),
  );
  private readonly slotParams = computed(() => ({
    ...this.scope(),
    facility:
      this.booking() && this.practitionerId() && this.bookingDay() ? this.scope().facility : '',
    day: this.bookingDay(),
    practitionerId: this.practitionerId(),
  }));
  protected readonly slots = facilityQuery(
    this.slotParams,
    ({ token, facility, day, practitionerId }) =>
      this.api.portalAvailableTimes(token, facility, day, practitionerId),
  );
  protected readonly next = computed(() => {
    const data = this.data();
    return data.state === 'ready'
      ? [...data.data.appointments]
          .reverse()
          .find(
            (row) =>
              row.appointment.day >= this.today &&
              ['Booked', 'Checked in', 'In consultation'].includes(row.appointment.status),
          )
      : undefined;
  });

  protected openNotificationView(target: PatientNotificationTarget) {
    this.active.set(target);
    this.careViews()
      ?.nativeElement.querySelector<HTMLElement>(`[data-care-view="${target}"]`)
      ?.focus();
  }

  protected openPayment(
    dialog: HTMLDialogElement,
    bill: PortalInvoice,
    trigger: HTMLButtonElement,
    receipt?: PortalPaymentReceipt,
  ) {
    this.paymentIdentity = this.scope();
    this.paymentTrigger = trigger;
    this.paymentBill.set(bill);
    this.paymentReceipt.set(receipt);
    this.paymentError.set('');
    dialog.showModal();
  }

  protected closePayment(heading: HTMLElement) {
    this.paymentBill.set(undefined);
    this.paymentReceipt.set(undefined);
    const trigger = this.paymentTrigger?.isConnected
      ? this.paymentTrigger
      : this.careViews()?.nativeElement.querySelector<HTMLElement>('[data-care-view="billing"]');
    this.paymentTrigger = undefined;
    (trigger ?? heading).focus();
  }

  protected guardPaymentCancel(event: Event) {
    if (this.paymentBusy()) event.preventDefault();
  }

  protected async payBill(heading: HTMLElement) {
    const bill = this.paymentBill();
    if (!bill || this.paymentBusy() || this.paymentReceipt()) return;
    const { token, facility } = this.scope();
    if (token !== this.paymentIdentity?.token || facility !== this.paymentIdentity?.facility) {
      this.paymentError.set('The active facility or session changed. Reopen the bill.');
      return;
    }
    this.paymentError.set('');
    this.paymentBusy.set(true);
    try {
      const receipt = await this.api.simulatePortalPayment(
        token,
        facility,
        bill.id,
        bill.balanceMinor,
      );
      if (this.scope().token === token && this.scope().facility === facility) {
        this.paymentReceipt.set(receipt);
        heading.focus();
      }
    } catch (error) {
      this.paymentError.set(errorMessage(error));
    } finally {
      this.paymentBusy.set(false);
    }
  }

  protected downloadPaymentReceipt(receipt: PortalPaymentReceipt) {
    const text = [
      'TrueCare demo payment receipt',
      this.store.facility()?.name ?? '',
      'Payment reference ' + receipt.id,
      'Posting date ' + receipt.day + ' IST',
      'Recorded amount INR ' + (receipt.amountMinor / 100).toFixed(2),
      'Generated in the TrueCare evaluation portal.',
    ].join('\n');
    downloadBlob(
      `truecare-demo-receipt-${receipt.id}.txt`,
      new Blob([text], { type: 'text/plain' }),
    );
  }

  protected open(dialog: HTMLDialogElement, id?: string) {
    this.booking.set(!id);
    this.selectedFollowUp.set(undefined);
    this.form.reset();
    this.error.set('');
    this.pass.set('');
    this.qr.set('');
    dialog.showModal();
    if (id)
      void this.requestPass((token, facility) => this.api.issuePortalPass(token, facility, id));
  }

  protected openFollowUp(dialog: HTMLDialogElement, request: FollowUpDetails) {
    this.open(dialog);
    this.selectedFollowUp.set(request);
    this.form.patchValue({ day: this.earliestBooking(), practitionerId: request.clinician.id });
  }

  protected async book() {
    const slots = this.slots();
    if (
      this.form.invalid ||
      slots.state !== 'ready' ||
      !slots.data.includes(this.form.controls.time.value)
    ) {
      this.error.set('Choose a clinician, date and time.');
      return;
    }
    const fields = this.form.getRawValue();
    if (fields.day < this.earliestBooking() || fields.day > this.latestBooking()) {
      this.error.set('Choose a date within the available booking window.');
      return;
    }
    const request = this.selectedFollowUp();
    if (request) {
      await this.requestPass(
        (token, facility) =>
          this.api.bookFollowUp(token, facility, request, { day: fields.day, time: fields.time }),
        'Follow-up booked.',
      );
    } else {
      await this.requestPass(
        (token, facility) => this.api.bookPortalVisit(token, facility, fields),
        'Appointment booked.',
      );
    }
  }

  protected showReport(report: LabOrder, dialog: HTMLDialogElement) {
    this.report.set(report);
    dialog.showModal();
  }

  protected showImagingReport(report: ReleasedImagingReport, dialog: HTMLDialogElement) {
    this.imagingReport.set(report);
    dialog.showModal();
  }

  protected showSummary(summary: ReleasedSummary, dialog: HTMLDialogElement) {
    this.dischargeSummary.set(summary);
    dialog.showModal();
  }

  private async requestPass(
    command: (token: string, facility: string) => Promise<{ id: string; pass?: string }>,
    message?: string,
  ) {
    if (this.busy()) return;
    const { token, facility } = this.scope();
    this.busy.set(true);
    this.error.set('');
    try {
      const result = await command(token, facility);
      if (message) this.message.set(message);
      if (result.pass) {
        this.pass.set(result.pass);
        const { toDataURL } = await import('qrcode');
        this.qr.set(await toDataURL(result.pass, { width: 192, margin: 2 }).catch(() => ''));
      }
    } catch (error) {
      this.error.set(errorMessage(error));
    } finally {
      this.busy.set(false);
    }
  }
}
