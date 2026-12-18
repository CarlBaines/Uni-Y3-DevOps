export type Reservation = {
  id: string;
  deviceId: string;
  deviceName: string;
  studentId: string;
  startDate: Date;
  // Standard loan duration is two days
  endDate: Date;
  collectedAt: Date | null;
  returnedAt: Date | null;
};

export type CreateReservationParams = {
  id: string;
  deviceId: string;
  deviceName: string;
  studentId: string;
  startDate: Date;
  endDate?: Date;
  collectedAt?: Date | null;
  returnedAt?: Date | null;
};

export class ReservationError extends Error {
  constructor(
    public field: string,
    message: string,
  ) {
    super(message);
    this.name = 'ReservationError';
  }
}

const validateReservation = (params: CreateReservationParams): void => {
  if (!params.id || typeof params.id !== 'string' || params.id.trim() === '') {
    throw new ReservationError(
      'id',
      'Reservation id must be a non-empty string.',
    );
  }
  if (
    !params.deviceId ||
    typeof params.deviceId !== 'string' ||
    params.deviceId.trim() === ''
  ) {
    throw new ReservationError(
      'deviceId',
      'Device id must be a non-empty string.',
    );
  }
  if (
    !params.deviceName ||
    typeof params.deviceName !== 'string' ||
    params.deviceName.trim() === ''
  ) {
    throw new ReservationError(
      'deviceName',
      'Device name must be a non-empty string.',
    );
  }
  if (
    !params.studentId ||
    typeof params.studentId !== 'string' ||
    params.studentId.trim() === ''
  ) {
    throw new ReservationError(
      'studentId',
      'Student id must be a non-empty string.',
    );
  }
  if (
    !(params.startDate instanceof Date) ||
    isNaN(params.startDate.getTime())
  ) {
    throw new ReservationError(
      'startDate',
      'Reservation startDate must be a valid Date object.',
    );
  }
  if (
    params.endDate !== undefined &&
    (!(params.endDate instanceof Date) || isNaN(params.endDate.getTime()))
  ) {
    throw new ReservationError(
      'endDate',
      'Reservation endDate must be a valid Date object.',
    );
  }
  if (
    params.collectedAt != null &&
    (!(params.collectedAt instanceof Date) ||
      isNaN(params.collectedAt.getTime()))
  ) {
    throw new ReservationError(
      'collectedAt',
      'Reservation collectedAt must be a valid Date object or null.',
    );
  }
  if (
    params.returnedAt != null &&
    (!(params.returnedAt instanceof Date) ||
      isNaN(params.returnedAt.getTime()))
  ) {
    throw new ReservationError(
      'returnedAt',
      'Reservation returnedAt must be a valid Date object or null.',
    );
  }
  if (params.returnedAt != null && params.collectedAt == null) {
    throw new ReservationError(
      'returnedAt',
      'A reservation must be collected before it can be returned.',
    );
  }
  if (
    params.collectedAt != null &&
    params.collectedAt.getTime() < params.startDate.getTime()
  ) {
    throw new ReservationError(
      'collectedAt',
      'A reservation cannot be collected before its start date.',
    );
  }
  if (
    params.returnedAt != null &&
    params.collectedAt != null &&
    params.returnedAt.getTime() < params.collectedAt.getTime()
  ) {
    throw new ReservationError(
      'returnedAt',
      'A reservation cannot be returned before it is collected.',
    );
  }
};

export const createReservation = (
  params: CreateReservationParams,
): Reservation => {
  validateReservation(params);

  const endDate = params.endDate ?? new Date(params.startDate);
  if (params.endDate === undefined) {
    endDate.setDate(endDate.getDate() + 2);
  }

  return {
    id: params.id,
    deviceId: params.deviceId,
    deviceName: params.deviceName,
    studentId: params.studentId,
    startDate: params.startDate,
    endDate,
    collectedAt:
      params.collectedAt == null
        ? null
        : new Date(params.collectedAt.getTime()),
    returnedAt:
      params.returnedAt == null ? null : new Date(params.returnedAt.getTime()),
  };
};

export const markReservationCollected = (
  reservation: Reservation,
  collectedAt = new Date(),
): Reservation => {
  if (reservation.collectedAt !== null || reservation.returnedAt !== null) {
    throw new ReservationError(
      'collectedAt',
      'This reservation has already been collected or returned.',
    );
  }
  if (
    !(collectedAt instanceof Date) ||
    isNaN(collectedAt.getTime()) ||
    collectedAt.getTime() < reservation.startDate.getTime()
  ) {
    throw new ReservationError(
      'collectedAt',
      'Collection time must be a valid date after the reservation start.',
    );
  }
  return {
    ...reservation,
    collectedAt: new Date(collectedAt.getTime()),
  };
};

export const markReservationReturned = (
  reservation: Reservation,
  returnedAt = new Date(),
): Reservation => {
  if (reservation.collectedAt === null || reservation.returnedAt !== null) {
    throw new ReservationError(
      'returnedAt',
      'Only a collected, unreturned reservation can be returned.',
    );
  }
  if (
    !(returnedAt instanceof Date) ||
    isNaN(returnedAt.getTime()) ||
    returnedAt.getTime() < reservation.collectedAt.getTime()
  ) {
    throw new ReservationError(
      'returnedAt',
      'Return time must be a valid date after collection.',
    );
  }
  return {
    ...reservation,
    returnedAt: new Date(returnedAt.getTime()),
  };
};
