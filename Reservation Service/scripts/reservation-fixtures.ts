import { createReservation, type Reservation } from '../src/domain/reservation';

export const testReservations: Reservation[] = [
  createReservation({
    id: 'reservation-001',
    deviceId: 'device-001',
    deviceName: 'Test Laptop Deluxe',
    studentId: 'student-001',
    startDate: new Date('2026-01-05T12:00:00.000Z'),
  }),
  createReservation({
    id: 'reservation-002',
    deviceId: 'device-002',
    deviceName: 'Test Tablet',
    studentId: 'student-002',
    startDate: new Date('2026-01-06T08:30:00.000Z'),
  }),
  createReservation({
    id: 'reservation-003',
    deviceId: 'device-003',
    deviceName: 'Test Phone',
    studentId: 'student-003',
    startDate: new Date('2026-01-07T16:45:00.000Z'),
  }),
];
