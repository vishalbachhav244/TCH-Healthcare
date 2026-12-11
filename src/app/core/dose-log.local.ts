import { Injectable } from '@angular/core';
import { DoseLog } from '../domain/dose-log';

/** Demo adapter: replace with an HTTP implementation once a backend exists. */
@Injectable()
export class LocalDoseLog extends DoseLog {
  taken(patientKey: string, day: string): readonly string[] {
    try {
      const value: unknown = JSON.parse(localStorage.getItem(this.key(patientKey, day)) ?? '[]');
      return Array.isArray(value) ? value.filter((id) => typeof id === 'string') : [];
    } catch {
      return [];
    }
  }

  save(patientKey: string, day: string, medicationIds: readonly string[]) {
    try {
      localStorage.setItem(this.key(patientKey, day), JSON.stringify(medicationIds));
    } catch {
      // Storage can be unavailable in private browsing; the check mark then lasts one visit.
    }
  }

  private key(patientKey: string, day: string) {
    return `truecare.doses.${patientKey}.${day}`;
  }
}
