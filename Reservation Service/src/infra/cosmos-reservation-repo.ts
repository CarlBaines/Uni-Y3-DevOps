import { CosmosClient, Container } from '@azure/cosmos';
import { createReservation, type Reservation } from '../domain/reservation';
import type { ReservationRepo } from '../domain/reservation-repo';

type CosmosReservationDocument = {
  id: string;
  deviceId: string;
  deviceName: string;
  studentId: string;
  startDate: string;
  endDate: string;
  collectedAt?: string | null;
  returnedAt?: string | null;
};

export type CosmosReservationRepoOptions = {
  endpoint: string;
  databaseId: string;
  containerId: string;
  key: string;
};

export class CosmosReservationRepo implements ReservationRepo {
  private readonly container: Container;

  constructor(options: CosmosReservationRepoOptions) {
    if (!options) {
      throw new Error('CosmosReservationRepo requires options');
    }

    const { endpoint, databaseId, containerId, key } = options;

    if (typeof endpoint !== 'string' || endpoint.trim() === '') {
      throw new Error(
        'CosmosReservationRepo requires a non-empty endpoint option',
      );
    }

    if (typeof databaseId !== 'string' || databaseId.trim() === '') {
      throw new Error(
        'CosmosReservationRepo requires a non-empty databaseId option',
      );
    }

    if (typeof containerId !== 'string' || containerId.trim() === '') {
      throw new Error(
        'CosmosReservationRepo requires a non-empty containerId option',
      );
    }

    if (typeof key !== 'string' || key.trim() === '') {
      throw new Error('CosmosReservationRepo requires a non-empty key option');
    }

    const cosmosClient = new CosmosClient({ endpoint, key });

    this.container = cosmosClient.database(databaseId).container(containerId);
  }

  // This container uses /id: point operations need the id as the partition value.
  // Other partition designs must supply their actual partition value.
  async getById(id: string): Promise<Reservation | null> {
    try {
      const { resource } = await this.container
        .item(id, id)
        .read<CosmosReservationDocument>();

      if (!resource) {
        return null;
      }

      return this.mapToDomain(resource);
    } catch (error) {
      if (this.isNotFound(error)) {
        return null;
      }

      throw this.wrapError('Unable to get reservation', error);
    }
  }

  async list(): Promise<Reservation[]> {
    try {
      // Fetch all results into memory for this small demo; larger datasets need pagination.
      const { resources } = await this.container.items
        .readAll<CosmosReservationDocument>()
        .fetchAll();

      return (resources ?? []).map((resource) => this.mapToDomain(resource));
    } catch (error) {
      throw this.wrapError('Unable to list reservations', error);
    }
  }

  async save(reservation: Reservation): Promise<Reservation> {
    const document = this.mapToDocument(reservation);

    try {
      const { resource } =
        await this.container.items.upsert<CosmosReservationDocument>(document);

      if (!resource) {
        throw new Error('No resource returned from Cosmos DB upsert');
      }

      return this.mapToDomain(resource);
    } catch (error) {
      throw this.wrapError('Unable to save reservation', error);
    }
  }

  async delete(id: string): Promise<void> {
    try {
      await this.container.item(id, id).delete();
    } catch (error) {
      if (this.isNotFound(error)) {
        return;
      }

      throw this.wrapError('Unable to delete reservation', error);
    }
  }

  private mapToDomain(document: CosmosReservationDocument): Reservation {
    return createReservation({
      id: document.id,
      deviceId: document.deviceId,
      deviceName: document.deviceName,
      studentId: document.studentId,
      startDate: new Date(document.startDate),
      endDate: new Date(document.endDate),
      collectedAt:
        typeof document.collectedAt === 'string'
          ? new Date(document.collectedAt)
          : null,
      returnedAt:
        typeof document.returnedAt === 'string'
          ? new Date(document.returnedAt)
          : null,
    });
  }

  private mapToDocument(reservation: Reservation): CosmosReservationDocument {
    if (
      !(reservation.startDate instanceof Date) ||
      !(reservation.endDate instanceof Date)
    ) {
      throw new Error(
        'Reservation dates must be Date instances before persisting',
      );
    }

    return {
      id: reservation.id,
      deviceId: reservation.deviceId,
      deviceName: reservation.deviceName,
      studentId: reservation.studentId,
      startDate: reservation.startDate.toISOString(),
      endDate: reservation.endDate.toISOString(),
      collectedAt: reservation.collectedAt?.toISOString() ?? null,
      returnedAt: reservation.returnedAt?.toISOString() ?? null,
    };
  }

  private isNotFound(error: unknown): boolean {
    if (!error || typeof error !== 'object') {
      return false;
    }

    const statusCode = (error as { statusCode?: number }).statusCode;
    const code = (error as { code?: number | string }).code;

    return (
      statusCode === 404 ||
      code === 404 ||
      code === 'NotFound' ||
      code === 'ResourceNotFound'
    );
  }

  private wrapError(message: string, error: unknown): Error {
    if (error instanceof Error) {
      return new Error(`${message}: ${error.message}`);
    }

    return new Error(`${message}: ${String(error)}`);
  }
}
