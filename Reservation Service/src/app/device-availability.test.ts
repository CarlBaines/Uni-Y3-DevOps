import { describe, expect, it } from "vitest";
import type { DeviceSummary } from "../infra/http-devices-client";
import { testReservations } from "../../scripts/reservation-fixtures";
import { calculateDeviceAvailability } from "./device-availability";

describe("calculateDeviceAvailability", () => {
  it("subtracts unreturned reservations and restores stock after return", () => {
    const devices: DeviceSummary[] = [
      {
        id: "device-001",
        name: "Laptop",
        brand: "Example",
        model: "Model 1",
        category: "Laptop",
        quantity: 2,
        description: "Laptop",
        updatedAt: new Date().toISOString(),
      },
    ];
    const active = {
      ...testReservations[0],
      returnedAt: null,
    };
    const returned = {
      ...testReservations[0],
      returnedAt: new Date("2026-01-08T12:00:00.000Z"),
    };

    expect(calculateDeviceAvailability(devices, [active])[0].quantity).toBe(1);
    expect(calculateDeviceAvailability(devices, [returned])[0].quantity).toBe(2);
  });
});
