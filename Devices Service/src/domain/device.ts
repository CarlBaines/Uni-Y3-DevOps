export type Device = {
  id: string;
  name: string;
  description: string;
  category: string;
  brand: string;
  model: string;
  quantity: number;
  updatedAt: Date;
  // waitlistedUsers?: string[]; // Optional property for waitlisted users
};

export type CreateDeviceParams = {
  id: string;
  name: string;
  description: string;
  category: string;
  brand: string;
  model: string;
  quantity: number;
  updatedAt: Date;
  // waitlistedUsers?: string[]; // Optional property for waitlisted users
};

export class DeviceError extends Error {
  constructor(
    public field: string,
    message: string,
  ) {
    super(message);
    this.name = 'DeviceError';
  }
}

const validateDevice = (params: CreateDeviceParams): void => {
  if (!params.id || typeof params.id !== 'string' || params.id.trim() === '') {
    throw new DeviceError('id', 'Device id must be a non-empty string.');
  }
  if (
    !params.name ||
    typeof params.name !== 'string' ||
    params.name.trim() === ''
  ) {
    throw new DeviceError('name', 'Device name must be a non-empty string.');
  }
  if (
    !params.description ||
    typeof params.description !== 'string' ||
    params.description.trim() === ''
  ) {
    throw new DeviceError(
      'description',
      'Device description must be a non-empty string.',
    );
  }
  if (
    !params.category ||
    typeof params.category !== 'string' ||
    params.category.trim() === ''
  ) {
    throw new DeviceError(
      'category',
      'Device category must be a non-empty string.',
    );
  }
  if (
    !params.brand ||
    typeof params.brand !== 'string' ||
    params.brand.trim() === ''
  ) {
    throw new DeviceError('brand', 'Device brand must be a non-empty string.');
  }
  if (
    !params.model ||
    typeof params.model !== 'string' ||
    params.model.trim() === ''
  ) {
    throw new DeviceError('model', 'Device model must be a non-empty string.');
  }
  if (
    typeof params.quantity !== 'number' ||
    params.quantity < 0 ||
    !Number.isInteger(params.quantity)
  ) {
    throw new DeviceError(
      'quantity',
      'Device quantity must be a non-negative integer.',
    );
  }
  if (
    !(params.updatedAt instanceof Date) ||
    isNaN(params.updatedAt.getTime())
  ) {
    throw new DeviceError(
      'updatedAt',
      'Device updatedAt must be a valid Date object.',
    );
  }
  // if (
  //   // Check if waitlistedUsers is provided and is an array of strings
  //   params.waitlistedUsers !== undefined &&
  //   (!Array.isArray(params.waitlistedUsers) ||
  //     !params.waitlistedUsers.every((userId) => typeof userId === 'string'))
  // ) {
  //   throw new DeviceError(
  //     'waitlistedUsers',
  //     'Device waitlistedUsers must be an array of strings.',
  //   );
  // }
};

export const createDevice = (params: CreateDeviceParams): Device => {
  validateDevice(params);

  return {
    id: params.id,
    name: params.name,
    description: params.description,
    category: params.category,
    brand: params.brand,
    model: params.model,
    quantity: params.quantity,
    updatedAt: params.updatedAt,
    // waitlistedUsers: params.waitlistedUsers,
  };
};
