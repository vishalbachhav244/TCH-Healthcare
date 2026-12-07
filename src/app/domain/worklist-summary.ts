import type { Appointment, Ticket } from './operations';

export interface WorklistSummary {
  day: string;
  appointments: number;
  booked: number;
  checkedIn: number;
  inConsultation: number;
  completed: number;
  arrivals: number;
  waiting: number;
  called: number;
  waitSamples: number;
  medianWaitMinutes: number | null;
}

export function summarizeWorklist(
  day: string,
  rows: readonly {
    appointment: Pick<Appointment, 'status'>;
    ticket?: Pick<Ticket, 'status' | 'arrivedAt' | 'calledAt'>;
  }[],
  now: number,
): WorklistSummary {
  const visits = rows.filter(({ appointment }) => appointment.status !== 'Cancelled');
  const count = (status: Appointment['status']) =>
    visits.filter(({ appointment }) => appointment.status === status).length;
  const tickets = visits.flatMap(({ ticket }) => (ticket ? [ticket] : []));
  const arrivals = tickets.filter(({ arrivedAt }) => arrivedAt <= now);
  const waits = arrivals
    .flatMap(({ arrivedAt, calledAt }) =>
      calledAt !== undefined && calledAt >= arrivedAt && calledAt <= now
        ? [(calledAt - arrivedAt) / 60_000]
        : [],
    )
    .sort((a, b) => a - b);
  const middle = Math.floor(waits.length / 2);
  return {
    day,
    appointments: visits.length,
    booked: count('Booked'),
    checkedIn: count('Checked in'),
    inConsultation: count('In consultation'),
    completed: count('Completed'),
    arrivals: arrivals.length,
    waiting: tickets.filter(({ status }) => status === 'Waiting').length,
    called: tickets.filter(({ status }) => status === 'Called').length,
    waitSamples: waits.length,
    medianWaitMinutes: waits.length
      ? Math.round((waits[Math.floor((waits.length - 1) / 2)] + waits[middle]) / 2)
      : null,
  };
}
