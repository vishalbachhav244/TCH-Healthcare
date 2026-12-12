import { DatePipe, NgTemplateOutlet } from '@angular/common';
import {
  ChangeDetectionStrategy,
  Component,
  computed,
  effect,
  ElementRef,
  inject,
  signal,
  viewChild,
} from '@angular/core';
import { NonNullableFormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { takeUntilDestroyed, toSignal } from '@angular/core/rxjs-interop';
import { ActivatedRoute, NavigationEnd, Router, RouterLink } from '@angular/router';
import { SwUpdate } from '@angular/service-worker';
import { filter, fromEvent, map, merge } from 'rxjs';
import { NgIcon } from '@ng-icons/core';
import { Api, errorMessage } from '../core/api';
import { downloadBlob } from '../core/download';
import { createReportPdf, reportTimestamp } from '../core/report-pdf';
import { facilityQuery } from '../core/query';
import { SessionStore } from '../core/session';
import { Rupees, StatusTone } from '../design-system/format';
import { dayInIndia, invoiceStatus, shiftDay, type Appointment } from '../domain/operations';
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
import {
  findPortalQueueVisit,
  type PortalAppointment,
  type PortalInvoice,
  type PortalLabReport,
  type PortalPaymentAttempt,
  type PortalPaymentReceipt,
} from '../domain/portal';
import { PatientTimeline } from './patient-timeline';
import { LivePassCamera } from './live-pass-camera';
import { readAppointmentPass } from '../core/qr-pass';
import { CareToday } from './care-today';
import { LaboratoryPanel } from './lab-panel';
import { PatientProfileCard } from './patient-profile-card';
import { PatientTrends } from './patient-trends';

const tabs = [
  { id: 'summary', label: 'Summary', icon: 'home' },
  { id: 'health', label: 'Records', icon: 'folder' },
  { id: 'visits', label: 'Care', icon: 'stethoscope' },
  { id: 'sharing', label: 'Sharing', icon: 'share' },
] as const;
const views = [
  ...tabs.map(({ id }) => id),
  'notifications',
  'records',
  'billing',
  'medications',
  'preferences',
  'documents',
  'family',
  'history',
  'timeline',
  'profile',
  'queue',
  'trends',
] as const;
type View = (typeof views)[number];
const viewLabels: Record<View, string> = {
  summary: 'Summary',
  health: 'Records',
  visits: 'Care',
  sharing: 'Sharing',
  records: 'Reports',
  billing: 'Bills',
  medications: 'Medications',
  preferences: 'Contact preferences',
  documents: 'Documents',
  family: 'Family profiles',
  notifications: 'Updates',
  history: 'Health history',
  timeline: 'Timeline',
  profile: 'Patient profile',
  queue: 'Live queue',
  trends: 'Health trends',
};

const upcomingStatuses: readonly Appointment['status'][] = [
  'Booked',
  'Checked in',
  'In consultation',
];
const queueLabels = {
  Waiting: 'Checked in',
  Called: 'Called',
  'In consultation': 'In consultation',
  Completed: 'Completed',
  Skipped: 'Skipped',
} as const;

const recordLinks = [
  {
    id: 'trends',
    label: 'Health trends',
    description: 'Blood glucose, HbA1c and vital signs',
    icon: 'activity',
    tone: 'violet',
  },
  {
    id: 'timeline',
    label: 'Care timeline',
    description: 'Visits, treatments and released records',
    icon: 'list',
    tone: 'indigo',
  },
  {
    id: 'records',
    label: 'Reports',
    description: 'Laboratory, imaging and discharge summaries',
    icon: 'flask',
    tone: 'pink',
  },
  {
    id: 'history',
    label: 'Health history',
    description: 'Conditions, allergies and procedures',
    icon: 'heart',
    tone: 'pink',
  },
  {
    id: 'medications',
    label: 'Medications',
    description: 'Prescriptions and dispensing',
    icon: 'cross',
    tone: 'violet',
  },
  {
    id: 'documents',
    label: 'Documents',
    description: 'Visit notes and uploaded files',
    icon: 'clipboard',
    tone: 'blue',
  },
  {
    id: 'profile',
    label: 'Patient profile',
    description: 'Personal details and alternate contact',
    icon: 'users',
    tone: 'indigo',
  },
] as const;

@Component({
  imports: [
    DatePipe,
    DischargeDocument,
    NgIcon,
    NgTemplateOutlet,
    PatientSharing,
    ContactPreferences,
    PatientDocumentLibrary,
    FamilyAccess,
    HealthHistory,
    PatientNotifications,
    PatientTimeline,
    LivePassCamera,
    CareToday,
    LaboratoryPanel,
    PatientProfileCard,
    PatientTrends,
    ReactiveFormsModule,
    Rupees,
    RouterLink,
    StatusTone,
  ],
  templateUrl: './portal.html',
  styleUrls: ['./portal.scss', './portal-report.scss'],
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class Portal {
  private readonly api = inject(Api);
  private readonly router = inject(Router);
  private readonly route = inject(ActivatedRoute);
  private readonly heading = viewChild<ElementRef<HTMLElement>>('portalHeading');
  private readonly content = viewChild<ElementRef<HTMLDivElement>>('portalView');
  protected readonly store = inject(SessionStore);
  protected readonly today = dayInIndia();
  protected readonly latest = shiftDay(this.today, 90);
  protected readonly tabs = tabs;
  protected readonly recordLinks = recordLinks;
  protected readonly viewLabels = viewLabels;
  protected readonly queueLabels = queueLabels;
  protected readonly active = toSignal(
    this.route.queryParamMap.pipe(
      map((params): View => {
        const view = params.get('view') as View | null;
        if (params.get('view') === 'activity') return 'notifications';
        return view && views.includes(view) ? view : 'summary';
      }),
    ),
    { initialValue: 'summary' as View },
  );
  protected readonly tab = computed(() => {
    const view = this.active();
    if (view === 'notifications') return 'summary';
    if (
      ['records', 'documents', 'medications', 'history', 'timeline', 'profile', 'trends'].includes(
        view,
      )
    )
      return 'health';
    if (view === 'billing' || view === 'queue') return 'visits';
    if (view === 'family' || view === 'preferences') return 'sharing';
    return view;
  });
  protected readonly tabIndex = computed(() =>
    Math.max(
      0,
      tabs.findIndex((item) => item.id === this.tab()),
    ),
  );
  private readonly fromSummary = toSignal(
    this.route.queryParamMap.pipe(map((params) => params.get('from') === 'summary')),
    { initialValue: false },
  );
  protected readonly backView = computed(() =>
    this.active() === 'trends' && this.fromSummary() ? 'summary' : this.tab(),
  );
  private readonly queueAppointmentId = toSignal(
    this.route.queryParamMap.pipe(map((params) => params.get('appointment'))),
    { initialValue: null },
  );
  protected readonly offline = toSignal(
    merge(fromEvent(window, 'offline'), fromEvent(window, 'online')).pipe(
      map(() => !navigator.onLine),
    ),
    { initialValue: !navigator.onLine },
  );
  protected readonly updateReady = toSignal(
    inject(SwUpdate).versionUpdates.pipe(
      filter((event) => event.type === 'VERSION_READY'),
      map(() => true),
    ),
    { initialValue: false },
  );
  protected readonly invoiceStatus = invoiceStatus;
  protected readonly report = signal<PortalLabReport | undefined>(undefined);
  protected readonly imagingReport = signal<ReleasedImagingReport | undefined>(undefined);
  protected readonly dischargeSummary = signal<ReleasedSummary | undefined>(undefined);
  protected readonly busy = signal(false);
  protected readonly message = signal('');
  protected readonly error = signal('');
  protected readonly pass = signal('');
  protected readonly qr = signal('');
  protected readonly booking = signal(false);
  protected readonly editing = signal<Appointment | undefined>(undefined);
  protected readonly cancelling = signal<Appointment | undefined>(undefined);
  protected readonly selectedInvoiceId = signal<string | undefined>(undefined);
  protected readonly checkingIn = signal(false);
  protected readonly checkInError = signal('');
  protected readonly checkInBusy = signal(false);
  protected readonly checkInForm = inject(NonNullableFormBuilder).group({
    pass: ['', Validators.required],
    appointmentId: [''],
  });
  protected readonly paymentBill = signal<PortalInvoice | undefined>(undefined);
  protected readonly paymentReceipt = signal<PortalPaymentReceipt | undefined>(undefined);
  protected readonly paymentBusy = signal(false);
  protected readonly paymentError = signal('');
  protected readonly paymentOutcome = inject(NonNullableFormBuilder).control<
    'Success' | PortalPaymentAttempt['outcome']
  >('Success');
  protected readonly paymentAttempt = signal<PortalPaymentAttempt | undefined>(undefined);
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
  protected readonly data = facilityQuery(
    this.scope,
    ({ token, facility }) => this.api.portal(token, facility),
    undefined,
    true,
  );
  private readonly contentReady = computed(() => this.data().state === 'ready');
  protected readonly billDetail = computed(() => {
    const data = this.data();
    const invoiceId = this.selectedInvoiceId();
    return data.state === 'ready' && invoiceId
      ? data.data.invoices.find((invoice) => invoice.id === invoiceId)
      : undefined;
  });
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
  protected readonly appointments = computed(() => {
    const data = this.data();
    return data.state === 'ready' ? data.data.appointments : [];
  });
  protected readonly upcomingVisits = computed(() => {
    return this.appointments()
      .filter(({ appointment }) => this.isUpcoming(appointment))
      .sort(
        (a, b) =>
          a.appointment.day.localeCompare(b.appointment.day) ||
          a.appointment.time.localeCompare(b.appointment.time),
      );
  });
  protected readonly pastVisits = computed(() =>
    this.appointments().filter(({ appointment }) => !this.isUpcoming(appointment)),
  );
  protected readonly currentVisit = computed(() =>
    findPortalQueueVisit(this.upcomingVisits(), this.scope().facility, this.today),
  );
  protected readonly next = computed(() => this.currentVisit() ?? this.upcomingVisits()[0]);
  protected readonly queueVisit = computed(() => {
    const appointmentId = this.queueAppointmentId();
    return appointmentId
      ? findPortalQueueVisit(this.appointments(), this.scope().facility, this.today, appointmentId)
      : this.currentVisit();
  });
  protected readonly checkInVisits = computed(() => {
    const state = this.data();
    return state.state === 'ready'
      ? state.data.appointments.filter(
          ({ appointment }) =>
            appointment.status === 'Booked' &&
            appointment.day === this.today &&
            appointment.channel === 'Scheduled',
        )
      : [];
  });
  protected readonly outstanding = computed(() => {
    const state = this.data();
    return state.state === 'ready'
      ? state.data.invoices.reduce((sum, invoice) => sum + invoice.balanceMinor, 0)
      : 0;
  });
  protected readonly reportCount = computed(() => {
    const state = this.data();
    return state.state === 'ready'
      ? state.data.records.length +
          state.data.imagingReports.length +
          state.data.dischargeSummaries.length
      : 0;
  });
  protected readonly latestLab = computed(() => {
    const state = this.data();
    return state.state === 'ready' ? state.data.records[0] : undefined;
  });
  protected readonly followUp = computed(() => {
    const state = this.data();
    return state.state === 'ready'
      ? state.data.followUps.find((item) => item.status === 'To book')
      : undefined;
  });

  constructor() {
    this.router.events
      .pipe(
        filter((event) => event instanceof NavigationEnd),
        takeUntilDestroyed(),
      )
      .subscribe(() => {
        if (this.router.currentNavigation()?.extras.info === 'focus-patient-heading') {
          this.heading()?.nativeElement.focus();
        }
      });
    effect((cleanup) => {
      this.active();
      const element = this.content()?.nativeElement;
      if (
        !element?.animate ||
        !this.contentReady() ||
        matchMedia('(prefers-reduced-motion: reduce)').matches
      )
        return;
      const animation = element.animate(
        [
          { opacity: 0.65, transform: 'translateY(6px)' },
          { opacity: 1, transform: 'none' },
        ],
        { duration: 240, easing: 'cubic-bezier(0.16, 1, 0.3, 1)' },
      );
      cleanup(() => animation.cancel());
    });
  }

  protected openNotificationView(target: PatientNotificationTarget) {
    void this.go(target);
  }

  protected async go(view: View, appointment?: string) {
    if (view === this.active() && (view !== 'queue' || appointment === this.queueAppointmentId()))
      return;
    this.message.set('');
    this.shareTitle();
    await this.router.navigate([], {
      relativeTo: this.route,
      queryParams: view === 'summary' ? {} : appointment ? { view, appointment } : { view },
    });
    this.heading()?.nativeElement.focus({ preventScroll: true });
  }

  /** Names the tapped row's label so it travels into the next screen's title. */
  private shareTitle() {
    const label = document.activeElement?.closest('.patient-row')?.querySelector('strong');
    const title = this.heading()?.nativeElement;
    if (!label || !title) return;
    title.style.viewTransitionName = 'none';
    label.style.viewTransitionName = 'screen-title';
    setTimeout(() => {
      title.style.viewTransitionName = label.style.viewTransitionName = '';
    }, 500);
  }

  private isUpcoming(appointment: Appointment) {
    return appointment.day >= this.today && upcomingStatuses.includes(appointment.status);
  }

  protected navigateTab(event: MouseEvent, view: View) {
    if (event.button !== 0 || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey)
      return;
    event.preventDefault();
    void this.go(view);
  }

  protected reloadApp() {
    window.location.reload();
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
    this.paymentAttempt.set(undefined);
    this.paymentOutcome.reset();
    dialog.showModal();
  }

  protected closePayment(heading: HTMLElement) {
    this.paymentBill.set(undefined);
    this.paymentReceipt.set(undefined);
    const trigger = this.paymentTrigger?.isConnected ? this.paymentTrigger : undefined;
    this.paymentTrigger = undefined;
    (trigger ?? heading).focus();
  }

  protected guardPaymentCancel(event: Event) {
    if (this.paymentBusy()) event.preventDefault();
  }

  protected async payBill(heading: HTMLElement) {
    const bill = this.paymentBill();
    if (!bill || this.paymentBusy() || this.paymentReceipt() || this.paymentAttempt()) return;
    const { token, facility } = this.scope();
    if (token !== this.paymentIdentity?.token || facility !== this.paymentIdentity?.facility) {
      this.paymentError.set('The active facility or session changed. Reopen the bill.');
      return;
    }
    this.paymentError.set('');
    this.paymentBusy.set(true);
    try {
      const outcome = this.paymentOutcome.value;
      if (outcome !== 'Success') {
        const attempt = await this.api.simulatePortalPaymentAttempt(
          token,
          facility,
          bill.id,
          bill.balanceMinor,
          outcome,
        );
        if (this.scope().token === token && this.scope().facility === facility) {
          this.paymentAttempt.set(attempt);
          heading.focus();
        }
        return;
      }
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
      'TrueCare simulated payment receipt',
      this.store.facility()?.name ?? '',
      'Payment reference ' + receipt.id,
      'Posting date ' + receipt.day + ' IST',
      'Recorded amount INR ' + (receipt.amountMinor / 100).toFixed(2),
      'Generated in the TrueCare evaluation portal.',
    ].join('\n');
    downloadBlob(
      `truecare-payment-receipt-${receipt.id}.txt`,
      new Blob([text], { type: 'text/plain' }),
    );
  }

  protected open(dialog: HTMLDialogElement, id?: string) {
    this.booking.set(!id);
    this.editing.set(undefined);
    this.selectedFollowUp.set(undefined);
    this.form.reset();
    this.error.set('');
    this.pass.set('');
    this.qr.set('');
    dialog.showModal();
    if (id)
      void this.requestPass((token, facility) => this.api.issuePortalPass(token, facility, id));
  }

  protected reschedule(dialog: HTMLDialogElement, visit: PortalAppointment) {
    this.open(dialog);
    this.editing.set(visit.appointment);
    this.form.patchValue({ day: visit.appointment.day, practitionerId: visit.practitioner.id });
  }

  protected confirmCancellation(dialog: HTMLDialogElement, appointment: Appointment) {
    this.error.set('');
    this.cancelling.set(appointment);
    dialog.showModal();
  }

  protected async cancelVisit(dialog: HTMLDialogElement) {
    const appointment = this.cancelling();
    if (!appointment || this.busy()) return;
    const { token, facility } = this.scope();
    this.busy.set(true);
    this.error.set('');
    try {
      await this.api.changePortalVisit(token, facility, 'cancel', appointment);
      dialog.close();
      this.message.set('Appointment cancelled.');
      this.heading()?.nativeElement.focus();
    } catch (error) {
      this.error.set(errorMessage(error));
    } finally {
      this.busy.set(false);
    }
  }

  protected openCheckIn(dialog: HTMLDialogElement, appointmentId?: string) {
    this.checkInError.set('');
    const eligible = this.checkInVisits();
    this.checkInForm.reset({
      appointmentId:
        eligible.find(({ appointment }) => appointment.id === appointmentId)?.appointment.id ??
        eligible[0]?.appointment.id ??
        '',
    });
    this.checkingIn.set(true);
    dialog.showModal();
  }

  protected async scanCheckIn(event: Event) {
    const input = event.target as HTMLInputElement;
    const file = input.files?.[0];
    input.value = '';
    if (!file) return;
    this.checkInError.set('');
    try {
      const pass = await readAppointmentPass(file, true);
      if (this.checkingIn()) this.checkInForm.controls.pass.setValue(pass);
    } catch {
      if (this.checkingIn())
        this.checkInError.set('This image does not contain a readable TrueCare check-in code.');
    }
  }

  protected async checkIn(dialog: HTMLDialogElement) {
    if (this.checkInBusy() || this.checkInForm.invalid) return;
    const { token, facility } = this.scope();
    const { pass, appointmentId } = this.checkInForm.getRawValue();
    this.checkInBusy.set(true);
    this.checkInError.set('');
    try {
      const { id } = await this.api.checkInFromPortal(token, facility, pass, appointmentId);
      dialog.close();
      this.reload.update((value) => value + 1);
      await this.go('queue', id);
      this.message.set('You’re checked in. Follow your queue token below.');
    } catch (error) {
      this.checkInError.set(errorMessage(error));
    } finally {
      this.checkInBusy.set(false);
    }
  }

  protected downloadInvoice(bill: PortalInvoice) {
    const amount = (minor: number) =>
      'INR ' +
      (minor / 100).toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
    const text = [
      'TrueCare invoice',
      this.store.facility()?.name ?? '',
      bill.id,
      bill.day,
      ...bill.lines.map(
        (line) =>
          `${line.description} × ${line.quantity}   ${amount(line.unitMinor * line.quantity)}`,
      ),
      'Total ' + amount(bill.totalMinor),
      'Balance ' + amount(bill.balanceMinor),
      ...bill.payments.map(
        (payment) => `${payment.day} · ${payment.source} · ${amount(payment.amountMinor)}`,
      ),
    ].join('\n');
    downloadBlob('truecare-invoice-' + bill.id + '.txt', new Blob([text], { type: 'text/plain' }));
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
    const editing = this.editing();
    if (editing) {
      await this.requestPass(
        (token, facility) =>
          this.api.changePortalVisit(token, facility, 'reschedule', editing, fields),
        'Appointment rescheduled.',
      );
    } else if (request) {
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

  protected showReport(report: PortalLabReport, dialog: HTMLDialogElement) {
    this.report.set(report);
    dialog.showModal();
  }

  protected showImagingReport(report: ReleasedImagingReport, dialog: HTMLDialogElement) {
    this.imagingReport.set(report);
    dialog.showModal();
  }

  protected downloadLabReport(id: string) {
    const scope = this.data();
    const facility = this.store.facility();
    if (scope.state !== 'ready' || !facility) return;
    const item = scope.data.records.find((row) => row.id === id && row.facilityId === facility.id);
    if (!item) return;
    const reference = item.accession || item.id;
    downloadBlob(
      reference + '.pdf',
      createReportPdf({
        facility: facility.name,
        title: item.test,
        details: [
          ['Patient', scope.data.patient.name + ' | ' + scope.data.patient.id],
          ['Report reference', reference],
          ['Ordering clinician', item.orderingClinician],
          ['Verified by', item.reviewerName],
          ['Published', reportTimestamp(item.changedAt)],
          ...(item.panel
            ? ([
                ['Specimen', item.panel.specimen],
                ['Collected', reportTimestamp(item.panel.collectedAt)],
              ] as const)
            : []),
        ],
        sections: [
          ['Result summary', item.finding ?? 'A result summary is unavailable for this report.'],
          ...(!item.panel
            ? ([['Measurement detail', 'This released report contains a summary only.']] as const)
            : []),
        ],
        measurements: item.panel?.measurements.map(
          ({ name, result, reference, interpretation }) => [
            name,
            result,
            reference,
            interpretation,
          ],
        ),
      }),
    );
  }

  protected downloadImagingReport(id: string) {
    const scope = this.data();
    const facility = this.store.facility();
    if (scope.state !== 'ready' || !facility) return;
    const item = scope.data.imagingReports.find((row) => row.id === id);
    if (!item) return;
    const reference = item.detail?.accession ?? item.id;
    downloadBlob(
      reference + '.pdf',
      createReportPdf({
        facility: facility.name,
        title: item.study,
        details: [
          ['Patient', scope.data.patient.name + ' | ' + scope.data.patient.id],
          ['Report reference', reference],
          ['Released by', item.reviewer],
          ['Published', reportTimestamp(item.publishedAt)],
          ...(item.detail
            ? ([['Performed', reportTimestamp(item.detail.performedAt)]] as const)
            : []),
        ],
        sections: item.detail
          ? [
              ['Technique', item.detail.technique],
              ['Findings', item.detail.findings],
              ['Impression', item.detail.impression],
            ]
          : [['Report summary', item.note]],
      }),
    );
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
