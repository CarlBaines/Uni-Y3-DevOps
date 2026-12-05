import { describe, expect, it } from 'vitest';
import { createDevice } from '../src/domain/device';
import type { CreateDeviceParams } from '../src/domain/device';
import { testDevices } from './device-fixtures';

describe('createDevice', () => {
  const validParams: CreateDeviceParams = testDevices[0];

  it('should create a device with the supplied valid parameters', () => {
    // Arrange
    const params = { ...validParams };
    // Act
    const device = createDevice(params);

    // Assert
    expect(device).toEqual(params);
  });

  it('should throw an error if the id is a whitespace-only string', () => {
    // Arrange
    const params = { ...validParams, id: ' ' };
    // Act
    const createDeviceWithWhitespaceId = () => createDevice(params);
    // Assert
    expect(createDeviceWithWhitespaceId).toThrowError(
      'Device id must be a non-empty string.',
    );
  });

  it('should throw an error if the name is an empty string', () => {
    // Arrange
    const params = { ...validParams, name: '' };
    // Act
    const createDeviceWithEmptyName = () => createDevice(params);
    // Assert
    expect(createDeviceWithEmptyName).toThrowError(
      'Device name must be a non-empty string.',
    );
  });

  it('rejects invalid parameters with a validation error', () => {
    // Arrange
    const params = {
      ...validParams,
      name: '',
      description: '',
      category: '',
      brand: '',
      model: '',
      quantity: -1,
    };
    // Act
    const createDeviceWithMultipleInvalidFields = () => createDevice(params);
    // Assert
    expect(createDeviceWithMultipleInvalidFields).toThrowError(
      'Device name must be a non-empty string.',
    );
  });

  // Rejects a negative quantity as invalid input
  it('should throw an error if the quantity is negative', () => {
    // Arrange
    const params = { ...validParams, quantity: -5 };
    // Act
    const createDeviceWithNegativeQuantity = () => createDevice(params);
    // Assert
    expect(createDeviceWithNegativeQuantity).toThrowError(
      'Device quantity must be a non-negative integer.',
    );
  });

  // Accepts a zero quantity as valid input
  it('should create a device and accept a device with a quantity of zero', () => {
    // Arrange
    const params = { ...validParams, quantity: 0 };
    // Act
    const device = createDevice(params);
    // Assert
    expect(device).toEqual(params);
  });
});
