import { describe, expect, it, vi } from 'vitest';
import { HttpDeviceService } from './http-device-service';

describe('HttpDeviceService', () => {
  it('surfaces the API error message when a request fails', async () => {
    const http = vi.fn().mockResolvedValue(
      new Response(
        JSON.stringify({
          success: false,
          message: 'Token verification service unavailable',
        }),
        { status: 503, headers: { 'Content-Type': 'application/json' } },
      ),
    );
    const service = new HttpDeviceService({
      baseUrl: 'https://devices.example/api',
      http,
    });

    await expect(service.listDevices()).rejects.toThrow(
      'Token verification service unavailable',
    );
    expect(http).toHaveBeenCalledWith(
      'https://devices.example/api/devices',
      expect.objectContaining({
        headers: { Accept: 'application/json' },
      }),
    );
  });
});
