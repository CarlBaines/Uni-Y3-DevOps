import { inject, ref } from 'vue';
import type { Ref } from 'vue';
import type { Device } from '../domain/device';
import { DEVICES_KEY } from './devices-key';

export type UseDevices = {
  readonly devices: Ref<readonly Device[]>;
  readonly loading: Ref<boolean>;
  readonly error: Ref<string | null>;
  readonly fetchDevices: () => Promise<void>;
};

export function useDevices(): UseDevices {
  const service = inject(DEVICES_KEY);
  if (!service) throw new Error('Device dependencies were not provided');

  const devices = ref<readonly Device[]>([]);
  const loading = ref(false);
  const error = ref<string | null>(null);

  const fetchDevices = async (): Promise<void> => {
    if (loading.value) return;
    loading.value = true;
    error.value = null;
    try {
      devices.value = [...(await service.listDevices())].sort((a, b) =>
        a.name.localeCompare(b.name),
      );
    } catch (requestError) {
      console.error('Device list request failed.', requestError);
      error.value =
        requestError instanceof Error
          ? requestError.message
          : 'Devices could not be loaded. Please try again.';
    } finally {
      loading.value = false;
    }
  };

  return { devices, loading, error, fetchDevices };
}
