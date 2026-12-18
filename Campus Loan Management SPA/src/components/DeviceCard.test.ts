import { mount } from '@vue/test-utils';
import { describe, expect, it } from 'vitest';
import DeviceCard from './DeviceCard.vue';
import type { Device } from '@/domain/device';

const device: Device = {
  id: 'device-001',
  name: 'Laptop',
  description: 'A laptop',
  category: 'Laptop',
  brand: 'Example',
  model: 'Model 1',
  quantity: null,
  updatedAt: new Date('2026-01-01T00:00:00.000Z'),
};

describe('DeviceCard', () => {
  it('does not display the hidden quantity', () => {
    const wrapper = mount(DeviceCard, { props: { device } });

    expect(wrapper.text()).not.toContain('null available');
    expect(wrapper.find('.availability').text()).toBe('');
  });
});
