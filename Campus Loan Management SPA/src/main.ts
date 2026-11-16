import { createApp } from 'vue';
import App from './App.vue';
import { DEVICES_KEY } from './composables/devices-key';
import router from './router';

async function bootstrap(): Promise<void> {
  try {
    const [{ appSettings }, { createDeviceService }] = await Promise.all([
      import('./config/app-settings'),
      import('./config/composition-root'),
    ]);

    const app = createApp(App);
    app.use(router);
    app.provide(DEVICES_KEY, createDeviceService(appSettings));
    app.mount('#app');
  } catch {
    console.error(
      'Devices app startup failed. Check the public configuration.',
    );
    const target = document.querySelector('#app');
    if (target) {
      target.textContent =
        'The devices app could not start. Check its public configuration and reload.';
    }
  }
}

void bootstrap();
