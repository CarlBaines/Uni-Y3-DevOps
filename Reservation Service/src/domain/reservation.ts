export type Reservation = {
  id: string;
  deviceId: string;
  deviceName: string;
  studentId: string;
  startDate: Date;
  // Standard loan duration is two days
  endDate: Date;
};

export type CreateReservationParams = {
  id: string;
  deviceId: string;
  deviceName: string;
  studentId: string;
  startDate: Date;
  endDate?: Date;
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
  };
};
