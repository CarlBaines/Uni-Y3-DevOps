import { CosmosClient, Container } from '@azure/cosmos';
import { createDevice, type Device } from '../domain/reservation';
import { DeviceRepo } from '../domain/reservation-repo';

type CosmosDeviceDocument = {
  id: string;
  name: string;
  description: string;
  category: string;
  brand: string;
  model: string;
  quantity: number;
  updatedAt: string;
};

export type CosmosDeviceRepoOptions = {
  endpoint: string;
  databaseId: string;
  containerId: string;
  key: string;
};

export class CosmosDeviceRepo implements DeviceRepo {
  private readonly container: Container;

  constructor(options: CosmosDeviceRepoOptions) {
    if (!options) {
      throw new Error('CosmosDeviceRepo requires options');
    }

    const { endpoint, databaseId, containerId, key } = options;

    if (typeof endpoint !== 'string' || endpoint.trim() === '') {
      throw new Error('CosmosDeviceRepo requires a non-empty endpoint option');
    }

    if (typeof databaseId !== 'string' || databaseId.trim() === '') {
      throw new Error(
        'CosmosDeviceRepo requires a non-empty databaseId option',
      );
    }

    if (typeof containerId !== 'string' || containerId.trim() === '') {
      throw new Error(
        'CosmosDeviceRepo requires a non-empty containerId option',
      );
    }

    if (typeof key !== 'string' || key.trim() === '') {
      throw new Error('CosmosDeviceRepo requires a non-empty key option');
    }

    const cosmosClient = new CosmosClient({ endpoint, key });

    this.container = cosmosClient.database(databaseId).container(containerId);
  }

  // This container uses /id: point operations need the id as the partition value.
  // Other partition designs must supply their actual partition value.
  async getById(id: string): Promise<Device | null> {
    try {
      const { resource } = await this.container
        .item(id, id)
        .read<CosmosDeviceDocument>();

      if (!resource) {
        return null;
      }

      return this.mapToDomain(resource);
    } catch (error) {
      if (this.isNotFound(error)) {
        return null;
      }

      throw this.wrapError('Unable to get device', error);
    }
  }

  async list(): Promise<Device[]> {
    try {
      // Fetch all results into memory for this small demo; larger datasets need pagination.
      const { resources } = await this.container.items
        .readAll<CosmosDeviceDocument>()
        .fetchAll();

      return (resources ?? []).map((resource) => this.mapToDomain(resource));
    } catch (error) {
      throw this.wrapError('Unable to list devices', error);
    }
  }

  async save(device: Device): Promise<Device> {
    const document = this.mapToDocument(device);

    try {
      const { resource } =
        await this.container.items.upsert<CosmosDeviceDocument>(document);

      if (!resource) {
        throw new Error('No resource returned from Cosmos DB upsert');
      }

      return this.mapToDomain(resource);
    } catch (error) {
      throw this.wrapError('Unable to save device', error);
    }
  }

  async delete(id: string): Promise<void> {
    try {
      await this.container.item(id, id).delete();
    } catch (error) {
      if (this.isNotFound(error)) {
        return;
      }

      throw this.wrapError('Unable to delete device', error);
    }
  }

  private mapToDomain(document: CosmosDeviceDocument): Device {
    return createDevice({
      id: document.id,
      name: document.name,
      description: document.description,
      category: document.category,
      brand: document.brand,
      model: document.model,
      quantity: document.quantity,
      updatedAt: new Date(document.updatedAt),
    });
  }

  private mapToDocument(device: Device): CosmosDeviceDocument {
    if (!(device.updatedAt instanceof Date)) {
      throw new Error(
        'Device.updatedAt must be a Date instance before persisting',
      );
    }

    return {
      id: device.id,
      name: device.name,
      description: device.description,
      category: device.category,
      brand: device.brand,
      model: device.model,
      quantity: device.quantity,
      updatedAt: device.updatedAt.toISOString(),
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
