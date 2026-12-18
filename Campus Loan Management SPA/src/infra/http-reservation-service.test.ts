import { afterEach, describe, expect, it, vi } from 'vitest';
import { HttpReservationService } from './http-reservation-service';

afterEach(() => {
  vi.unstubAllGlobals();
});

describe('HttpReservationService', () => {
  it('creates reservations for the signed-in student without accepting a student id', async () => {
    const fetchMock = vi.fn().mockResolvedValue(
      new Response(
        JSON.stringify({
          id: 'reservation-1',
          deviceId: 'device-1',
          deviceName: 'Laptop',
          studentId: 'auth0|student-1',
          startDate: '2026-01-05T12:00:00.000Z',
          endDate: '2026-01-07T12:00:00.000Z',
          collectedAt: null,
          returnedAt: null,
        }),
        { status: 201, headers: { 'Content-Type': 'application/json' } },
      ),
    );
    vi.stubGlobal('fetch', fetchMock);
    const tokenProvider = vi.fn().mockResolvedValue('student-token');
    const service = new HttpReservationService({
      baseUrl: 'https://reservations.example/api',
      getAccessToken: tokenProvider,
    });

    await service.createReservation('device-1');

    expect(tokenProvider).toHaveBeenCalledWith('create:reservations');
    expect(fetchMock).toHaveBeenCalledWith(
      'https://reservations.example/api/reservations',
      expect.objectContaining({
        method: 'POST',
        body: JSON.stringify({ deviceId: 'device-1' }),
        headers: expect.objectContaining({
          Authorization: 'Bearer student-token',
        }),
      }),
    );
  });

  it('uses the staff-only status endpoint and decodes event timestamps', async () => {
    const fetchMock = vi.fn().mockResolvedValue(
      new Response(
        JSON.stringify({
          id: 'reservation-1',
          deviceId: 'device-1',
          deviceName: 'Laptop',
          studentId: 'auth0|student-1',
          startDate: '2026-01-05T12:00:00.000Z',
          endDate: '2026-01-07T12:00:00.000Z',
          collectedAt: '2026-01-05T13:00:00.000Z',
          returnedAt: null,
        }),
        { status: 200, headers: { 'Content-Type': 'application/json' } },
      ),
    );
    vi.stubGlobal('fetch', fetchMock);
    const service = new HttpReservationService({
      baseUrl: 'https://reservations.example/api',
      getAccessToken: async () => 'staff-token',
    });

    const reservation = await service.updateReservationStatus(
      'reservation-1',
      'collected',
    );

    expect(fetchMock).toHaveBeenCalledWith(
      'https://reservations.example/api/reservations/reservation-1/status',
      expect.objectContaining({
        method: 'PATCH',
        body: JSON.stringify({ status: 'collected' }),
      }),
    );
    expect(reservation.collectedAt).toEqual(
      new Date('2026-01-05T13:00:00.000Z'),
    );
    expect(reservation.returnedAt).toBeNull();
  });
});
