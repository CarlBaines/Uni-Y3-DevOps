import { beforeEach, describe, expect, it, vi } from "vitest";
import type { HttpRequest, InvocationContext } from "@azure/functions";

const { validateAccessToken, getReservationRepo, registerHttp } = vi.hoisted(
  () => ({
    validateAccessToken: vi.fn(),
    getReservationRepo: vi.fn(),
    registerHttp: vi.fn(),
  }),
);

vi.mock("@azure/functions", () => ({ app: { http: registerHttp } }));
vi.mock("../config/composition-root", () => ({
  validateAccessToken,
  getReservationRepo,
}));

import { updateReservationStatusHandler } from "./update-reservation-status-http";
import type { Reservation } from "../domain/reservation";
import { testReservations } from "../../scripts/reservation-fixtures";

describe("updateReservationStatusHandler", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("allows staff to mark a reservation collected and records the time", async () => {
    const reservation = testReservations[0];
    const save = vi.fn(async (value: Reservation) => value);
    validateAccessToken.mockResolvedValue({
      authenticated: true,
      scopes: [],
      roles: ["Staff"],
      subject: "staff-001",
    });
    getReservationRepo.mockReturnValue({
      getById: vi.fn().mockResolvedValue(reservation),
      save,
    });
    const request = {
      headers: new Headers({ authorization: "Bearer valid-token" }),
      params: { reservationId: reservation.id },
      json: vi.fn().mockResolvedValue({ status: "collected" }),
    } as unknown as HttpRequest;
    const context = { error: vi.fn() } as unknown as InvocationContext;

    const response = await updateReservationStatusHandler(request, context);

    expect(response.status).toBe(200);
    expect(save).toHaveBeenCalledOnce();
    expect(save.mock.calls[0][0].collectedAt).toBeInstanceOf(Date);
  });

  it("denies students from changing collection status", async () => {
    validateAccessToken.mockResolvedValue({
      authenticated: true,
      scopes: [],
      roles: ["Student"],
      subject: "student-001",
    });
    const request = {
      headers: new Headers({ authorization: "Bearer valid-token" }),
      params: { reservationId: testReservations[0].id },
      json: vi.fn(),
    } as unknown as HttpRequest;
    const context = { error: vi.fn() } as unknown as InvocationContext;

    const response = await updateReservationStatusHandler(request, context);

    expect(response.status).toBe(403);
    expect(getReservationRepo).not.toHaveBeenCalled();
    expect(request.json).not.toHaveBeenCalled();
  });
});
