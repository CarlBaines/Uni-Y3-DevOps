import { describe, expect, it } from 'vitest';
import {
  createReservation,
  markReservationCollected,
  markReservationReturned,
} from '../src/domain/reservation';
import type { CreateReservationParams } from '../src/domain/reservation';
import { testReservations } from './reservation-fixtures';

describe('createReservation', () => {
  const validParams: CreateReservationParams = testReservations[0];

  it('creates a reservation with the supplied valid parameters', () => {
    const params = { ...validParams };

    expect(createReservation(params)).toEqual(params);
  });

  describe('reservation collection lifecycle', () => {
    it('records collection and return timestamps in order', () => {
      const collectedAt = new Date('2026-01-05T13:00:00.000Z');
      const returnedAt = new Date('2026-01-06T13:00:00.000Z');
      const collected = markReservationCollected(
        validReservation(),
        collectedAt,
      );
      const returned = markReservationReturned(collected, returnedAt);

      expect(collected.collectedAt).toEqual(collectedAt);
      expect(returned.returnedAt).toEqual(returnedAt);
    });

    it('does not allow return before collection', () => {
      expect(() =>
        markReservationReturned(validReservation(), new Date()),
      ).toThrowError('Only a collected, unreturned reservation can be returned.');
    });
  });

  function validReservation() {
    return createReservation({
      id: 'reservation-lifecycle',
      deviceId: 'device-lifecycle',
      deviceName: 'Lifecycle device',
      studentId: 'student-lifecycle',
      startDate: new Date('2026-01-05T12:00:00.000Z'),
    });
  }

  it('sets the end date two days after the start date by default', () => {
    const { endDate: _endDate, ...params } = validParams;

    const reservation = createReservation(params);

    expect(reservation.endDate).toEqual(
      new Date('2026-01-07T12:00:00.000Z'),
    );
  });

  it('preserves a supplied end date', () => {
    const endDate = new Date('2026-01-09T12:00:00.000Z');
    const params = { ...validParams, endDate };

    expect(createReservation(params).endDate).toBe(endDate);
  });

  it('throws an error if the id is a whitespace-only string', () => {
    const params = { ...validParams, id: ' ' };

    expect(() => createReservation(params)).toThrowError(
      'Reservation id must be a non-empty string.',
    );
  });

  it('throws an error if the device name is empty', () => {
    const params = { ...validParams, deviceName: '' };

    expect(() => createReservation(params)).toThrowError(
      'Device name must be a non-empty string.',
    );
  });

  it('rejects multiple invalid fields using the first validation error', () => {
    const params = {
      ...validParams,
      id: '',
      deviceName: '',
      studentId: '',
    };

    expect(() => createReservation(params)).toThrowError(
      'Reservation id must be a non-empty string.',
    );
  });

  it('throws an error if the start date is invalid', () => {
    const params = { ...validParams, startDate: new Date('invalid') };

    expect(() => createReservation(params)).toThrowError(
      'Reservation startDate must be a valid Date object.',
    );
  });

  it('throws an error if the supplied end date is invalid', () => {
    const params = { ...validParams, endDate: new Date('invalid') };

    expect(() => createReservation(params)).toThrowError(
      'Reservation endDate must be a valid Date object.',
    );
  });
});
