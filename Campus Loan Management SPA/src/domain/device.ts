export type Device = {
  readonly id: string;
  readonly name: string;
  readonly description: string;
  readonly category: string;
  readonly brand: string;
  readonly model: string;
  readonly quantity: number | null;
  readonly updatedAt: Date;
};

export function createDevice(input: {
  readonly id: unknown;
  readonly name: unknown;
  readonly description: unknown;
  readonly category: unknown;
  readonly brand: unknown;
  readonly model: unknown;
  readonly quantity: unknown;
  readonly updatedAt: unknown;
}): Device {
  if (
    typeof input.id !== 'string' ||
    input.id.trim() === '' ||
    typeof input.name !== 'string' ||
    input.name.trim() === '' ||
    typeof input.description !== 'string' ||
    input.description.trim() === '' ||
    typeof input.category !== 'string' ||
    input.category.trim() === '' ||
    typeof input.brand !== 'string' ||
    input.brand.trim() === '' ||
    typeof input.model !== 'string' ||
    input.model.trim() === '' ||
    !isValidQuantity(input.quantity) ||
    !(input.updatedAt instanceof Date) ||
    !Number.isFinite(input.updatedAt.getTime())
  ) {
    throw new Error('Devices API returned invalid device fields');
  }

  function isValidQuantity(value: unknown): value is number | null {
    return (
      value === null ||
      (typeof value === 'number' &&
        Number.isSafeInteger(value) &&
        value >= 0)
    );
  }

  return {
    id: input.id,
    name: input.name,
    description: input.description,
    category: input.category,
    brand: input.brand,
    model: input.model,
    quantity: input.quantity,
    updatedAt: new Date(input.updatedAt.getTime()),
  };
}
