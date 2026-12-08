import { createReservation, ReservationError } from '../src/domain/reservation';

try {
  const startDate = new Date();
  const reservation = createReservation({
    id: '001',
    deviceId: 'device-001',
    deviceName: 'Test Laptop Deluxe',
    studentId: 'student-001',
    startDate,
  });

  console.log(
    'Created Reservation with a ' + reservation.id.length + '-id number:',
  );
  console.log(reservation);
} catch (error: unknown) {
  if (error instanceof ReservationError && error.field === 'name') {
    console.log(error.name + ' (field: ' + error.field + '): ' + error.message);
  } else {
    throw error;
  }
}
