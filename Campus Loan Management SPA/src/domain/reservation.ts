export type Reservation = {
  readonly id: string;
  readonly deviceId: string;
  readonly deviceName: string;
  readonly studentId: string;
  readonly startDate: Date;
  readonly endDate: Date;
  readonly collectedAt: Date | null;
  readonly returnedAt: Date | null;
};

export function decodeReservation(value: unknown): Reservation {
  if (typeof value !== 'object' || value === null || Array.isArray(value)) {
    throw new Error('Reservations API returned an invalid reservation');
  }

  const record = value as Record<string, unknown>;
  const startDate =
    typeof record.startDate === 'string'
      ? new Date(record.startDate)
      : new Date(Number.NaN);
  const endDate =
    typeof record.endDate === 'string'
      ? new Date(record.endDate)
      : new Date(Number.NaN);
  const collectedAt = decodeOptionalDate(record.collectedAt);
  const returnedAt = decodeOptionalDate(record.returnedAt);

  if (
    typeof record.id !== 'string' ||
    record.id.trim() === '' ||
    typeof record.deviceId !== 'string' ||
    record.deviceId.trim() === '' ||
    typeof record.deviceName !== 'string' ||
    record.deviceName.trim() === '' ||
    typeof record.studentId !== 'string' ||
    record.studentId.trim() === '' ||
    !Number.isFinite(startDate.getTime()) ||
    !Number.isFinite(endDate.getTime()) ||
    (record.collectedAt !== undefined && collectedAt === undefined) ||
    (record.returnedAt !== undefined && returnedAt === undefined)
  ) {
    throw new Error('Reservations API returned invalid reservation fields');
  }

  return {
    id: record.id,
    deviceId: record.deviceId,
    deviceName: record.deviceName,
    studentId: record.studentId,
    startDate,
    endDate,
    collectedAt: collectedAt ?? null,
    returnedAt: returnedAt ?? null,
  };
}

function decodeOptionalDate(value: unknown): Date | null | undefined {
  if (value === null || value === undefined) return null;
  if (typeof value !== 'string') return undefined;
  const date = new Date(value);
  return Number.isFinite(date.getTime()) ? date : undefined;
}
