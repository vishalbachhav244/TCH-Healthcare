import { describe, expect, it } from 'vitest';
import { findPortalQueueVisit, type PortalAppointment } from './portal';

const day = '2026-12-07';
const facilityId = 'facility-one';
const currentVisit: PortalAppointment = {
  appointment: {
    id: 'visit-one',
    facilityId,
    patientId: 'patient-one',
    practitionerId: 'clinician-one',
    day,
    time: '09:00',
    channel: 'Scheduled',
    status: 'Checked in',
  },
  practitioner: {
    id: 'clinician-one',
    facilityId,
    name: 'Dr. Example',
    specialty: 'General Medicine',
  },
  ticket: {
    id: 'ticket-one',
    appointmentId: 'visit-one',
    facilityId,
    number: 12,
    arrivedAt: 0,
    status: 'Waiting',
  },
};

describe('patient queue visit selection', () => {
  it('selects a current ticket at the current facility and day', () => {
    const noTicket = { ...currentVisit, ticket: undefined };
    expect(findPortalQueueVisit([noTicket, currentVisit], facilityId, day)).toBe(currentVisit);
    expect(findPortalQueueVisit([currentVisit], 'facility-two', day)).toBeUndefined();
    expect(findPortalQueueVisit([currentVisit], facilityId, '2026-12-08')).toBeUndefined();
    const unrelatedTicket = {
      ...currentVisit,
      ticket: { ...currentVisit.ticket!, appointmentId: 'visit-two' },
    };
    expect(findPortalQueueVisit([unrelatedTicket], facilityId, day, 'visit-one')).toBeUndefined();
  });

  it('never substitutes a different ticket when an explicit appointment was requested', () => {
    expect(findPortalQueueVisit([currentVisit], facilityId, day, 'visit-two')).toBeUndefined();
    expect(findPortalQueueVisit([currentVisit], facilityId, day, 'visit-one')).toBe(currentVisit);
  });

  it('lets an opened ticket display its completion without treating it as active care', () => {
    const completed: PortalAppointment = {
      ...currentVisit,
      appointment: { ...currentVisit.appointment, status: 'Completed' },
    };
    expect(findPortalQueueVisit([completed], facilityId, day)).toBeUndefined();
    expect(findPortalQueueVisit([completed], facilityId, day, 'visit-one')).toBe(completed);
  });
});
