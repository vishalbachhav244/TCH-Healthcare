import { expect, it } from 'vitest';
import { summarizeWorklist } from './worklist-summary';

it('keeps completed arrivals in daily totals and measures only eligible first calls', () => {
  const now = 30 * 60_000;
  const day = '2026-12-07';
  const input = [
    { appointment: { status: 'Booked' } },
    { appointment: { status: 'Cancelled' }, ticket: { status: 'Waiting', arrivedAt: 0 } },
    { appointment: { status: 'Checked in' }, ticket: { status: 'Waiting', arrivedAt: 0 } },
    {
      appointment: { status: 'Checked in' },
      ticket: { status: 'Called', arrivedAt: 0, calledAt: 0 },
    },
    {
      appointment: { status: 'In consultation' },
      ticket: { status: 'In consultation', arrivedAt: 0, calledAt: 10 * 60_000 },
    },
    {
      appointment: { status: 'Completed' },
      ticket: { status: 'Completed', arrivedAt: 0, calledAt: 20 * 60_000 },
    },
    {
      appointment: { status: 'Completed' },
      ticket: { status: 'Completed', arrivedAt: 0, calledAt: now + 1 },
    },
    {
      appointment: { status: 'Completed' },
      ticket: { status: 'Completed', arrivedAt: 1, calledAt: 0 },
    },
  ] as const;
  expect(summarizeWorklist(day, input, now)).toEqual({
    day,
    appointments: 7,
    booked: 1,
    checkedIn: 2,
    inConsultation: 1,
    completed: 3,
    arrivals: 6,
    waiting: 1,
    called: 1,
    waitSamples: 3,
    medianWaitMinutes: 10,
  });
  expect(summarizeWorklist(day, [input[0]], now)).toMatchObject({
    medianWaitMinutes: null,
    waitSamples: 0,
  });
});
