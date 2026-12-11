import {
  ChangeDetectionStrategy,
  Component,
  computed,
  inject,
  signal,
  effect,
  viewChild,
  ElementRef,
} from '@angular/core';
import { DatePipe } from '@angular/common';
import { NonNullableFormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { toSignal } from '@angular/core/rxjs-interop';
import { debounceTime, firstValueFrom } from 'rxjs';
import { NgIcon } from '@ng-icons/core';
import { Api, errorMessage } from '../core/api';
import { facilityQuery } from '../core/query';
import { readAppointmentPass } from '../core/qr-pass';
import { SessionStore } from '../core/session';
import { StatusTone } from '../design-system/format';
import { Ring } from '../design-system/ring';
import {
  canMarkNoShow,
  dayInIndia,
  observations,
  shiftDay,
  type AppointmentRow,
} from '../domain/operations';
import { labCatalogue } from '../domain/diagnostics';
import type { FollowUpSummary } from '../domain/continuity';
import { ClinicalPrescriptions } from './clinical-prescriptions';
import { ClinicalVisitDocuments } from './clinical-visit-documents';
import { ConsultationImaging } from './consultation-imaging';
import { ConsultationContinuity } from './consultation-continuity';
import { DoctorDay } from './doctor-day';
import { PatientGlancePanel } from './patient-glance';
import { VisitExtrasPanel } from './visit-extras';
import { OutpatientChartPanel } from './outpatient-chart';
import { PatientTimeline } from './patient-timeline';
import { LivePassCamera } from './live-pass-camera';
import { HealthHistory } from './health-history';
import { ClinicalMeasurementTrends } from './clinical-measurement-trends';
import type { WorklistSummary } from '../domain/worklist-summary';

const headings = {
  appointments: 'Appointments',
  queue: 'Consultation Queue',
  clinical: 'Today',
} as const;
const descriptions = {
  appointments: 'Manage bookings and review the facility schedule.',
  queue: 'Verify arrivals and manage waiting tokens.',
  clinical: 'Review your assigned patients and complete consultations.',
} as const;
const states = {
  appointments: ['Booked', 'Checked in', 'In consultation', 'Completed', 'No show', 'Cancelled'],
  queue: ['Waiting', 'Called', 'In consultation', 'Skipped'],
  clinical: ['Checked in', 'In consultation', 'Completed'],
};

type WorklistKind = keyof typeof headings;
interface DailyMetric {
  label: string;
  key: Exclude<keyof WorklistSummary, 'day'>;
  icon: string;
  tone: 'blue' | 'amber' | 'green' | 'violet';
  status?: string;
}

const dailyMetrics: Record<WorklistKind, readonly DailyMetric[]> = {
  appointments: [
    { label: 'Appointments', key: 'appointments', icon: 'calendar', tone: 'blue' },
    { label: 'Awaiting check-in', key: 'booked', icon: 'clock', tone: 'amber', status: 'Booked' },
    { label: 'Arrivals', key: 'arrivals', icon: 'scan', tone: 'violet' },
    { label: 'Completed', key: 'completed', icon: 'check', tone: 'green', status: 'Completed' },
  ],
  queue: [
    { label: 'Waiting', key: 'waiting', icon: 'clock', tone: 'amber', status: 'Waiting' },
    { label: 'Called', key: 'called', icon: 'bell', tone: 'blue', status: 'Called' },
    {
      label: 'In consultation',
      key: 'inConsultation',
      icon: 'stethoscope',
      tone: 'green',
      status: 'In consultation',
    },
    {
      label: 'Median wait to first call',
      key: 'medianWaitMinutes',
      icon: 'activity',
      tone: 'violet',
    },
  ],
  clinical: [
    { label: 'Checked in', key: 'checkedIn', icon: 'scan', tone: 'amber', status: 'Checked in' },
    {
      label: 'In consultation',
      key: 'inConsultation',
      icon: 'stethoscope',
      tone: 'blue',
      status: 'In consultation',
    },
    { label: 'Completed', key: 'completed', icon: 'check', tone: 'green', status: 'Completed' },
  ],
};

@Component({
  imports: [
    DoctorDay,
    PatientGlancePanel,
    ClinicalMeasurementTrends,
    ClinicalPrescriptions,
    ClinicalVisitDocuments,
    HealthHistory,
    ConsultationImaging,
    ConsultationContinuity,
    OutpatientChartPanel,
    VisitExtrasPanel,
    PatientTimeline,
    DatePipe,
    LivePassCamera,
    NgIcon,
    ReactiveFormsModule,
    Ring,
    RouterLink,
    StatusTone,
  ],
  templateUrl: './access-worklist.html',
  styleUrl: './access-worklist.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class AccessWorklist {
  protected readonly store = inject(SessionStore);
  private readonly api = inject(Api);
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly fb = inject(NonNullableFormBuilder);
  protected readonly kind = this.route.snapshot.data['resource'] as WorklistKind;
  protected readonly heading = headings[this.kind];
  protected readonly description = descriptions[this.kind];
  protected readonly statuses = states[this.kind];
  protected readonly metrics = dailyMetrics[this.kind];
  protected readonly segments = ['', ...this.statuses.slice(0, 3)];
  protected readonly today = dayInIndia();
  protected readonly latest = shiftDay(this.today, 90);
  private readonly dateParam = this.route.snapshot.queryParamMap.get('day');
  protected readonly day = signal(
    this.dateParam && /^\d{4}-\d{2}-\d{2}$/.test(this.dateParam) ? this.dateParam : this.today,
  );
  private readonly statusParam = this.route.snapshot.queryParamMap.get('status') ?? '';
  protected readonly state = signal(
    this.statuses.includes(this.statusParam) ? this.statusParam : '',
  );
  protected readonly offset = signal(0);
  protected readonly refresh = signal(0);
  protected readonly message = signal('');
  protected readonly failure = signal('');
  protected readonly dialogFailure = signal('');
  protected readonly busy = signal(false);
  protected readonly pass = signal('');
  protected readonly qr = signal('');
  protected readonly search = this.fb.control('');
  protected readonly patientSearch = this.fb.control('');
  private readonly searchValue = toSignal(this.search.valueChanges.pipe(debounceTime(220)), {
    initialValue: '',
  });
  private readonly patientSearchValue = toSignal(
    this.patientSearch.valueChanges.pipe(debounceTime(220)),
    { initialValue: '' },
  );
  protected readonly booking = this.fb.group({
    patientId: ['', Validators.required],
    practitionerId: ['', Validators.required],
    day: [this.today, Validators.required],
    time: ['14:00', Validators.required],
    channel: ['Scheduled'],
  });
  protected readonly checkInCode = this.fb.control('', Validators.required);
  protected readonly checkInOpen = signal(false);
  protected readonly active = signal<AppointmentRow | undefined>(undefined);
  protected readonly editingChart = signal(false);
  protected readonly observation = this.fb.control('', Validators.required);
  protected readonly observations = observations;
  protected readonly labCatalogue = labCatalogue;
  protected readonly selectedTest = this.fb.control('', Validators.required);
  protected readonly clinicalFeedback = signal('');
  protected readonly bookingOpen = signal(false);
  protected readonly bookingTarget = signal<AppointmentRow | undefined>(undefined);
  protected readonly selectedFollowUp = signal<FollowUpSummary | undefined>(undefined);
  protected readonly cancellationTarget = signal<AppointmentRow | undefined>(undefined);
  protected readonly transferTarget = signal<AppointmentRow | undefined>(undefined);
  protected readonly destination = this.fb.control('', Validators.required);
  protected readonly displayEnabled = computed(() => !!this.store.facility()?.publicQueue);
  private readonly scope = computed(() => ({
    token: this.store.session()?.token ?? '',
    facility: this.store.facility()?.id ?? '',
  }));
  protected readonly dailySummary = facilityQuery(
    computed(() => ({ ...this.scope(), day: this.day(), refresh: this.refresh() })),
    ({ token, facility, day }) => this.api.worklistSummary(this.kind, token, facility, day),
    undefined,
    true,
  );
  private readonly labScope = computed(() => {
    const encounterId = this.active()?.encounter?.id ?? '';
    const scope = this.scope();
    return { ...scope, facility: encounterId ? scope.facility : '', encounterId };
  });
  protected readonly labOrders = facilityQuery(
    this.labScope,
    ({ token, facility, encounterId }) =>
      this.api.consultationLabOrders(token, facility, encounterId),
    undefined,
    true,
  );
  private readonly params = computed(() => ({
    ...this.scope(),
    day: this.day(),
    status: this.state(),
    offset: this.offset(),
    q: this.searchValue(),
    refresh: this.refresh(),
  }));
  protected readonly result = facilityQuery(
    this.params,
    ({ token, facility, day, status, offset, q }) =>
      this.api.appointments(this.kind, token, facility, { day, status, offset, q }),
  );

  protected readonly clinicalDay = facilityQuery(
    computed(() => ({
      ...this.scope(),
      facility: this.kind === 'clinical' ? this.scope().facility : '',
      refresh: this.refresh(),
    })),
    ({ token, facility }) => this.api.clinicalDay(token, facility),
    undefined,
    true,
  );
  protected readonly sections = [
    { id: 'visit-today', label: 'Today' },
    { id: 'visit-note', label: 'Note' },
    { id: 'visit-medicines', label: 'Medicines' },
    { id: 'visit-tests', label: 'Tests' },
    { id: 'visit-follow-up', label: 'Follow-up' },
    { id: 'visit-sign', label: 'Sign' },
  ];

  protected jump(id: string) {
    const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
    document.getElementById(id)?.scrollIntoView({
      behavior: calm ? 'auto' : 'smooth',
      block: 'start',
    });
  }

  protected clinicalBrief(row: AppointmentRow) {
    const day = this.clinicalDay();
    return day.state === 'ready' ? day.data.briefs[row.appointment.id] : undefined;
  }

  private readonly consultation = viewChild<ElementRef<HTMLDialogElement>>('consultationDialog');
  private linked = this.route.snapshot.queryParamMap.get('open');

  constructor() {
    // A visit linked from the inbox opens once the day has loaded.
    effect(() => {
      const day = this.clinicalDay();
      const dialog = this.consultation()?.nativeElement;
      if (!this.linked || day.state !== 'ready' || !dialog) return;
      const row = [...day.data.queue, ...day.data.tasks.map((task) => task.row)].find(
        (item) => item.appointment.id === this.linked,
      );
      this.linked = null;
      if (row) this.openConsultation(row, dialog);
    });
  }

  /** Phones show one side of the consultation at a time. */
  protected readonly pane = signal<'note' | 'patient'>('note');

  /** Who needs attention now, taken from the rows on screen. */
  protected readonly focus = computed(() => {
    const state = this.result();
    if (this.kind !== 'queue' || state.state !== 'ready' || this.day() !== this.today)
      return undefined;
    const order = ['In consultation', 'Called', 'Waiting'];
    const rows = state.data.items
      .filter((row) => row.ticket && order.includes(row.ticket.status))
      .sort(
        (a, b) =>
          order.indexOf(a.ticket!.status) - order.indexOf(b.ticket!.status) ||
          a.ticket!.number - b.ticket!.number,
      );
    if (!rows.length) return undefined;
    if (rows[0].ticket!.status === 'Waiting') return undefined;
    return {
      label: 'Now serving',
      rows: rows.filter((row) => row.ticket!.status !== 'Waiting').slice(0, 3),
    };
  });

  protected selectStatus(status: string) {
    if (status && !this.statuses.includes(status)) return;
    this.state.set(status);
    this.offset.set(0);
    void this.router.navigate([], {
      relativeTo: this.route,
      queryParams: { status: status || null },
      queryParamsHandling: 'merge',
      replaceUrl: true,
    });
  }

  protected selectDay(day: string) {
    if (!day || day === this.day()) return;
    this.day.set(day);
    this.offset.set(0);
    void this.router.navigate([], {
      relativeTo: this.route,
      queryParams: { day: day === this.today ? null : day },
      queryParamsHandling: 'merge',
      replaceUrl: true,
    });
  }
  private readonly choiceParams = computed(() =>
    this.bookingOpen()
      ? { ...this.scope(), q: this.patientSearchValue() }
      : { token: '', facility: '', q: '' },
  );
  protected readonly options = facilityQuery(this.choiceParams, ({ token, facility, q }) =>
    this.api.patients('appointments/options', token, facility, q),
  );
  private readonly patientId = toSignal(this.booking.controls.patientId.valueChanges, {
    initialValue: '',
  });
  private readonly contextParams = computed(() => ({
    ...this.scope(),
    facility:
      this.bookingOpen() &&
      this.patientId() &&
      (!this.bookingTarget() || this.bookingTarget()?.appointment.followUpId) &&
      !this.pass()
        ? this.scope().facility
        : '',
    patientId: this.patientId(),
  }));
  protected readonly bookingContext = facilityQuery(
    this.contextParams,
    ({ token, facility, patientId }) => this.api.bookingContext(token, facility, patientId),
  );
  protected readonly bookingWindow = computed(() => {
    const existing = this.bookingTarget()?.appointment.followUpId;
    const context = this.bookingContext();
    return (
      this.selectedFollowUp() ??
      (existing && context.state === 'ready'
        ? context.data.followUps.find((item) => item.id === existing)
        : undefined)
    );
  });
  protected readonly earliestBooking = computed(() => {
    const start = this.bookingWindow()?.startsOn;
    return start && start > this.today ? start : this.today;
  });
  protected readonly latestBooking = computed(() => this.bookingWindow()?.endsOn ?? this.latest);
  private readonly slotProvider = toSignal(this.booking.controls.practitionerId.valueChanges, {
    initialValue: '',
  });
  private readonly slotDay = toSignal(this.booking.controls.day.valueChanges, {
    initialValue: this.today,
  });
  private readonly slotParams = computed(() => ({
    ...this.scope(),
    facility:
      this.bookingOpen() && this.slotProvider() && this.slotDay() ? this.scope().facility : '',
    day: this.slotDay(),
    practitionerId: this.slotProvider(),
    appointmentId: this.bookingTarget()?.appointment.id ?? '',
    patientId: this.patientId(),
  }));
  protected readonly slots = facilityQuery(
    this.slotParams,
    ({ token, facility, day, practitionerId, appointmentId, patientId }) =>
      this.api.availableTimes(token, facility, day, practitionerId, appointmentId, patientId),
  );
  private readonly transferParams = computed(() => ({
    ...this.scope(),
    facility: this.transferTarget() ? this.scope().facility : '',
  }));
  protected readonly transferOptions = facilityQuery(this.transferParams, ({ token, facility }) =>
    this.api.patients('queue/options', token, facility, ''),
  );

  protected openBooking(dialog: HTMLDialogElement, row?: AppointmentRow) {
    this.pass.set('');
    this.qr.set('');
    this.dialogFailure.set('');
    this.selectedFollowUp.set(undefined);
    this.bookingTarget.set(row);
    this.booking.reset({
      patientId: row?.appointment.patientId ?? '',
      practitionerId: row?.appointment.practitionerId ?? '',
      day: row?.appointment.day ?? (this.day() < this.today ? this.today : this.day()),
      time: row?.appointment.time ?? '14:00',
      channel: row?.appointment.channel ?? 'Scheduled',
    });
    this.patientSearch.reset();
    this.bookingOpen.set(true);
    dialog.showModal();
  }

  protected choosePreviousClinician(id: string) {
    this.booking.controls.practitionerId.setValue(id);
    this.booking.controls.time.reset('');
  }

  protected chooseFollowUp(request: FollowUpSummary) {
    this.selectedFollowUp.set(request);
    this.booking.patchValue({
      practitionerId: request.clinician.id,
      day: this.earliestBooking(),
      time: '',
      channel: 'Scheduled',
    });
  }

  protected clearFollowUp() {
    if (!this.selectedFollowUp()) return;
    this.selectedFollowUp.set(undefined);
    this.booking.controls.time.reset('');
  }

  protected changeBookingPatient() {
    this.booking.controls.patientId.reset();
    this.clearFollowUp();
  }

  protected async saveBooking() {
    if (this.booking.invalid) {
      this.booking.markAllAsTouched();
      this.dialogFailure.set('Choose a patient, clinician and appointment time.');
      return;
    }
    const slot = this.booking.getRawValue();
    if (slot.day < this.earliestBooking() || slot.day > this.latestBooking()) {
      this.dialogFailure.set('Choose a date within the available booking window.');
      return;
    }
    const current = this.bookingTarget()?.appointment;
    const followUp = this.selectedFollowUp();
    const result = current
      ? await this.execute(
          'appointments/reschedule',
          { ...slot, appointmentId: current.id, version: String(current.version ?? 0) },
          'Appointment rescheduled.',
          true,
          'PATCH',
        )
      : followUp
        ? await this.runCommand(
            (token, facility) =>
              this.api.bookFollowUp(token, facility, followUp, {
                patientId: slot.patientId,
                day: slot.day,
                time: slot.time,
              }),
            'Follow-up booked.',
            true,
          )
        : await this.execute('appointments', slot, 'Appointment booked.', true);
    if (result?.pass) {
      this.selectDay(slot.day);
      this.offset.set(0);
      this.pass.set(result.pass);
      const { toDataURL } = await import('qrcode');
      this.qr.set(await toDataURL(result.pass, { margin: 2, width: 192 }).catch(() => ''));
    }
  }

  protected readonly missed = signal(false);
  protected readonly canMarkNoShow = canMarkNoShow;

  protected offerCancellation(row: AppointmentRow, dialog: HTMLDialogElement, missed = false) {
    this.missed.set(missed);
    this.cancellationTarget.set(row);
    this.dialogFailure.set('');
    dialog.showModal();
  }

  protected async cancelAppointment(dialog: HTMLDialogElement) {
    const current = this.cancellationTarget()?.appointment;
    if (!current) return;
    if (
      await this.execute(
        this.missed() ? 'appointments/no-show' : 'appointments/cancel',
        { appointmentId: current.id, version: String(current.version ?? 0) },
        this.missed() ? 'Appointment marked as a no-show.' : 'Appointment cancelled.',
        true,
        'PATCH',
      )
    )
      dialog.close();
  }

  protected openTransfer(row: AppointmentRow, dialog: HTMLDialogElement) {
    this.transferTarget.set(row);
    this.destination.reset();
    this.dialogFailure.set('');
    dialog.showModal();
  }

  protected async transfer(dialog: HTMLDialogElement) {
    const row = this.transferTarget();
    if (!row || this.destination.invalid) return;
    if (
      await this.execute(
        'queue/transfer',
        {
          appointmentId: row.appointment.id,
          practitionerId: this.destination.value,
          fromPractitionerId: row.practitioner.id,
          expectedStatus: row.ticket?.status ?? '',
        },
        'Token transferred and returned to the waiting queue.',
        true,
      )
    )
      dialog.close();
  }

  protected async verify(dialog: HTMLDialogElement) {
    if (this.checkInCode.invalid) {
      this.dialogFailure.set('Enter the code shown on the appointment pass.');
      return;
    }
    if (
      await this.execute(
        'queue/check-in',
        { pass: this.checkInCode.value.trim() },
        'Arrival verified and a queue token issued.',
        true,
      )
    )
      dialog.close();
  }

  protected async readQr(event: Event) {
    const field = event.target as HTMLInputElement;
    const file = field.files?.[0];
    this.dialogFailure.set('');
    if (!file) return;
    field.value = '';
    try {
      this.checkInCode.setValue(await readAppointmentPass(file));
    } catch {
      this.dialogFailure.set('The image did not contain a readable TrueCare appointment code.');
    }
  }

  protected openCheckIn(dialog: HTMLDialogElement) {
    this.checkInCode.reset();
    this.dialogFailure.set('');
    this.checkInOpen.set(true);
    dialog.showModal();
  }

  protected openConsultation(row: AppointmentRow, dialog: HTMLDialogElement) {
    this.active.set(row);
    this.pane.set('note');
    this.observation.reset(row.encounter?.observation ?? '');
    this.dialogFailure.set('');
    this.clinicalFeedback.set('');
    this.selectedTest.reset();
    if (!dialog.open) dialog.showModal();
  }

  protected callPatient(row: AppointmentRow) {
    return this.action('clinical/call', row);
  }

  /** Starts the visit and opens it, so beginning takes one action. */
  protected async beginVisit(row: AppointmentRow, dialog: HTMLDialogElement) {
    if (!(await this.action('clinical/start', row))) return;
    const { token, facility } = this.scope();
    const day = await firstValueFrom(this.api.clinicalDay(token, facility));
    const started = day.queue.find((item) => item.appointment.id === row.appointment.id);
    if (started) this.openConsultation(started, dialog);
  }

  protected async orderLab() {
    const encounter = this.active()?.encounter;
    if (!encounter || this.selectedTest.invalid) {
      this.dialogFailure.set('Select a laboratory test.');
      return;
    }
    this.clinicalFeedback.set('');
    if (
      await this.execute(
        'clinical/lab-orders',
        { encounterId: encounter.id, test: this.selectedTest.value },
        'Laboratory order created.',
        true,
      )
    ) {
      this.clinicalFeedback.set('Laboratory order created.');
      this.selectedTest.reset();
    }
  }

  protected async complete(dialog: HTMLDialogElement, callNext = false) {
    if (this.editingChart()) return;
    const active = this.active();
    if (!active || this.observation.invalid) {
      this.dialogFailure.set('Select an observation before signing.');
      return;
    }
    if (
      await this.execute(
        'clinical/complete',
        { appointmentId: active.appointment.id, observation: this.observation.value },
        'Encounter signed and completed.',
        true,
      )
    ) {
      dialog.close();
      if (callNext) await this.callNext(active.appointment.id);
    }
  }

  private async callNext(finished: string) {
    const { token, facility } = this.scope();
    const day = await firstValueFrom(this.api.clinicalDay(token, facility));
    const next = day.queue.find(
      (row) => row.appointment.id !== finished && row.ticket?.status === 'Waiting',
    );
    if (next) await this.callPatient(next);
    else this.message.set('Encounter signed. No one else is waiting.');
  }

  protected action(path: string, row: AppointmentRow) {
    const messages: Record<string, string> = {
      'queue/call': 'Token called.',
      'queue/recall': 'Token recalled.',
      'queue/skip': 'Token skipped.',
      'queue/requeue': 'Token returned to the waiting queue.',
      'clinical/start': 'Consultation started.',
      'clinical/call': 'Patient called.',
    };
    return this.execute(
      path,
      { appointmentId: row.appointment.id, expectedStatus: row.ticket?.status ?? '' },
      messages[path],
      false,
    );
  }

  private execute(
    path: string,
    body: Record<string, string>,
    message: string,
    inDialog: boolean,
    method: 'POST' | 'PATCH' = 'POST',
  ) {
    return this.runCommand(
      (token, facility) => this.api.execute(path, token, facility, body, method),
      message,
      inDialog,
    );
  }

  private async runCommand(
    command: (token: string, facility: string) => Promise<{ id: string; pass?: string }>,
    message: string,
    inDialog: boolean,
  ) {
    if (this.busy()) return;
    const { token, facility } = this.scope();
    this.busy.set(true);
    this.failure.set('');
    this.dialogFailure.set('');
    this.message.set('');
    try {
      const result = await command(token, facility);
      this.message.set(message);
      return result;
    } catch (error) {
      (inDialog ? this.dialogFailure : this.failure).set(errorMessage(error));
      return undefined;
    } finally {
      this.busy.set(false);
    }
  }
}
