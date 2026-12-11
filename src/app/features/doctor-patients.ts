import { DatePipe } from '@angular/common';
import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { NgIcon } from '@ng-icons/core';
import { Api } from '../core/api';
import { facilityQuery } from '../core/query';
import { SessionStore } from '../core/session';
import type { DoctorPatient } from '../domain/doctor-workspace';
import { PatientGlancePanel } from './patient-glance';
import { PatientRecordPanel } from './patient-record';

const filters = ['All', 'Today', 'Allergies', 'Conditions'] as const;

@Component({
  imports: [DatePipe, NgIcon, PatientGlancePanel, PatientRecordPanel],
  template: `
    <h1>Patients</h1>
    <label class="search"
      ><ng-icon name="search" aria-hidden="true" /><span class="sr-only">Search my patients</span>
      <input #box type="search" placeholder="Search name or ID" (input)="query.set(box.value)"
    /></label>
    <div class="segments" role="group" aria-label="Show">
      @for (option of filters; track option) {
        <button
          type="button"
          [attr.aria-pressed]="filter() === option"
          (click)="filter.set(option)"
        >
          {{ option }}
        </button>
      }
    </div>
    @let state = data();
    @if (state.state === 'loading') {
      <p class="card" role="status">Loading patients…</p>
    } @else if (state.state === 'error') {
      <p class="card" role="alert">{{ state.message }}</p>
    } @else {
      <p class="count" role="status">{{ shown().length }} patients</p>
      <ul class="card list" aria-label="My patients">
        @for (patient of shown().slice(0, limit()); track patient.id) {
          <li>
            <button type="button" class="row" (click)="open(patient, record)">
              <span class="avatar" aria-hidden="true">{{ patient.initials }}</span>
              <span class="main"
                ><strong>{{ patient.name }}</strong>
                <small>{{ patient.reason ?? patient.id }} · {{ patient.age }} years</small></span
              >
              @if (patient.allergies.length) {
                <span class="pill red">Allergy</span>
              }
              @if (patient.today) {
                <span class="pill">Today</span>
              } @else if (patient.nextVisit) {
                <small>Next {{ patient.nextVisit | date: 'd MMM' }}</small>
              } @else if (patient.lastSeen) {
                <small>Seen {{ patient.lastSeen | date: 'd MMM' }}</small>
              }
              <ng-icon name="next" aria-hidden="true" />
            </button>
          </li>
        } @empty {
          <li class="empty">No patients match.</li>
        }
      </ul>
      @if (shown().length > limit()) {
        <button type="button" class="button secondary" (click)="limit.set(limit() + 30)">
          Show more
        </button>
      }
    }
    <dialog #record aria-labelledby="record-title" (close)="selected.set(undefined)">
      <div class="dialog-head">
        <h2 id="record-title">{{ selected()?.name }}</h2>
        <button type="button" class="icon-button" aria-label="Close" (click)="record.close()">
          <ng-icon name="close" />
        </button>
      </div>
      @if (selected(); as patient) {
        <div class="dialog-body">
          <p class="meta">{{ patient.id }} · {{ patient.age }} years</p>
          @if (patient.encounterId) {
            <tc-patient-glance [encounterId]="patient.encounterId" />
            <tc-patient-record [encounterId]="patient.encounterId" />
          } @else {
            <p class="card">The record opens once you have started a consultation.</p>
          }
        </div>
      }
    </dialog>
  `,
  styleUrl: './doctor-screens.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class DoctorPatients {
  private readonly api = inject(Api);
  private readonly store = inject(SessionStore);
  protected readonly filters = filters;
  protected readonly filter = signal<(typeof filters)[number]>('All');
  protected readonly query = signal('');
  protected readonly limit = signal(30);
  protected readonly selected = signal<DoctorPatient | undefined>(undefined);
  protected readonly data = facilityQuery(
    computed(() => ({
      token: this.store.session()?.token ?? '',
      facility: this.store.facility()?.id ?? '',
    })),
    ({ token, facility }) => this.api.doctorPatients(token, facility),
  );
  protected readonly shown = computed(() => {
    const state = this.data();
    if (state.state !== 'ready') return [];
    const query = this.query().trim().toLowerCase();
    const filter = this.filter();
    return state.data.filter(
      (row) =>
        (!query || `${row.name} ${row.id}`.toLowerCase().includes(query)) &&
        (filter === 'All' ||
          (filter === 'Today' && !!row.today) ||
          (filter === 'Allergies' && !!row.allergies.length) ||
          (filter === 'Conditions' && !!row.conditions.length)),
    );
  });

  protected open(patient: DoctorPatient, dialog: HTMLDialogElement) {
    this.selected.set(patient);
    dialog.showModal();
  }
}
