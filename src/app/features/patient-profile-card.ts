import { DatePipe } from '@angular/common';
import { ChangeDetectionStrategy, Component, input } from '@angular/core';
import type { PatientProfileView } from '../domain/patient-profile';
import { StatusTone } from '../design-system/format';

@Component({
  selector: 'tc-patient-profile',
  imports: [DatePipe, StatusTone],
  template: `
    <div class="profile-identity">
      <span class="profile-avatar" aria-hidden="true">{{ patient().initials }}</span>
      <div>
        <p class="profile-name">{{ patient().name }}</p>
        <p class="profile-subtitle">{{ patient().id }} · {{ facility() }}</p>
      </div>
    </div>
    <section class="panel profile-group" aria-label="Personal details">
      <h2>Personal details</h2>
      @if (profile(); as details) {
        <dl>
          <div>
            <dt>Date of birth</dt>
            <dd>{{ details.birthDate + 'T12:00Z' | date: 'd MMMM y' : 'UTC' }}</dd>
          </div>
          <div>
            <dt>Location</dt>
            <dd>{{ details.city }}, {{ details.state }}</dd>
          </div>
          <div>
            <dt>Preferred language</dt>
            <dd>{{ details.preferredLanguage }}</dd>
          </div>
          <div class="profile-email">
            <dt>Email</dt>
            <dd>{{ details.email }}</dd>
          </div>
        </dl>
      } @else {
        <p class="profile-subtitle">Contact details have yet to be added to this record.</p>
      }
    </section>
    @if (profile(); as details) {
      <section class="panel profile-group" aria-label="Alternate contact">
        <h2>Alternate contact</h2>
        <dl>
          <div>
            <dt>Name</dt>
            <dd>{{ details.alternateContact.name }}</dd>
          </div>
          <div>
            <dt>Relationship</dt>
            <dd>{{ details.alternateContact.relationship }}</dd>
          </div>
          <div class="profile-email">
            <dt>Email</dt>
            <dd>{{ details.alternateContact.email }}</dd>
          </div>
        </dl>
      </section>
    }
    @if (visits(); as rows) {
      <section class="panel profile-group" aria-label="Visit history">
        <h2>Visit history</h2>
        @if (rows.length) {
          <ul class="visit-list">
            @for (visit of rows; track visit.id) {
              <li>
                <span
                  ><strong>{{ visit.day + 'T12:00Z' | date: 'd MMM y' : 'UTC' }}</strong>
                  {{ visit.time }} · {{ visit.clinician }}</span
                >
                <span [class]="visit.status | statusTone">{{ visit.status }}</span>
              </li>
            }
          </ul>
        } @else {
          <p class="profile-subtitle">No appointments at this facility yet.</p>
        }
      </section>
    }
  `,
  styleUrl: './patient-profile-card.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class PatientProfileCard {
  readonly patient = input.required<PatientProfileView['patient']>();
  readonly facility = input.required<PatientProfileView['facility']>();
  readonly profile = input.required<PatientProfileView['profile']>();
  readonly visits = input<PatientProfileView['visits']>();
}
