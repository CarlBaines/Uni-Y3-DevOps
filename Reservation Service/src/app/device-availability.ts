import type { Reservation } from "../domain/reservation";
import type { DeviceSummary } from "../infra/http-devices-client";

export type AvailableDevice = {
  readonly deviceId: string;
  readonly quantity: number;
};

export function calculateDeviceAvailability(
  devices: readonly DeviceSummary[],
  reservations: readonly Reservation[],
): readonly AvailableDevice[] {
  const activeReservations = new Map<string, number>();
  for (const reservation of reservations) {
    if (reservation.returnedAt === null) {
      activeReservations.set(
        reservation.deviceId,
        (activeReservations.get(reservation.deviceId) ?? 0) + 1,
      );
    }
  }

  return devices.map((device) => {
    if (device.quantity === null) {
      throw new Error("Devices Service omitted inventory quantity");
    }
    return {
      deviceId: device.id,
      quantity: Math.max(
        0,
        device.quantity - (activeReservations.get(device.id) ?? 0),
      ),
    };
  });
}
