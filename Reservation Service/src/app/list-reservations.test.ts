import { describe, expect, it, vi } from 'vitest';
import type { ReservationRepo } from '../domain/reservation-repo';
import { testReservations } from '../../scripts/reservation-fixtures';
import { listReservations } from './list-reservations';

describe('listReservations', () => {
  const reservations = [testReservations[0], testReservations[1]];

  const createRepo = () => {
    const reservationRepo = {
      getById: vi.fn(),
      list: vi.fn().mockResolvedValue(reservations),
      save: vi.fn(),
      delete: vi.fn(),
    } satisfies ReservationRepo;
    return reservationRepo;
  };

  it('returns only the authenticated student reservations', async () => {
    const reservationRepo = createRepo();
    const authContext = {
      authenticated: true,
      scopes: [],
      roles: ['Student'],
      subject: reservations[0].studentId,
    };

    const result = await listReservations({ reservationRepo, authContext });

    expect(result).toEqual({ success: true, data: [reservations[0]] });
    expect(reservationRepo.list).toHaveBeenCalledOnce();
  });

  it('returns all reservations for staff', async () => {
    const reservationRepo = createRepo();
    const authContext = {
      authenticated: true,
      scopes: [],
      roles: ['Staff'],
      subject: 'staff-001',
    };

    const result = await listReservations({ reservationRepo, authContext });

    expect(result).toEqual({ success: true, data: reservations });
    expect(reservationRepo.list).toHaveBeenCalledOnce();
  });

  it('denies users without a Student or Staff role', async () => {
    const reservationRepo = createRepo();
    const result = await listReservations({
      reservationRepo,
      authContext: {
        authenticated: true,
        scopes: [],
        roles: [],
        subject: 'user-001',
      },
    });

    expect(result).toMatchObject({ success: false, failure: 'forbidden' });
    expect(reservationRepo.list).not.toHaveBeenCalled();
  });
});