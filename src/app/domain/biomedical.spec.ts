import { describe, expect, it } from 'vitest';
import { serviceDueOn, serviceState } from './biomedical';

describe('preventive service schedule', () => {
  const today = '2026-12-12';
  it('counts the next due day from the last service', () => {
    expect(serviceDueOn({ serviceEveryDays: 90, lastServicedOn: '2026-09-13' })).toBe('2026-12-12');
    expect(serviceDueOn({ serviceEveryDays: 365 })).toBeUndefined();
    expect(serviceDueOn({})).toBeUndefined();
  });

  it('marks equipment overdue, due soon, scheduled or unscheduled', () => {
    expect(serviceState({}, today)).toBe('No schedule');
    expect(serviceState({ serviceEveryDays: 90, lastServicedOn: '2026-08-01' }, today)).toBe(
      'Overdue',
    );
    expect(serviceState({ serviceEveryDays: 90, lastServicedOn: '2026-09-13' }, today)).toBe(
      'Due soon',
    );
    expect(serviceState({ serviceEveryDays: 180, lastServicedOn: '2026-12-01' }, today)).toBe(
      'Scheduled',
    );
  });
});
