import { createAuth0 } from '@auth0/auth0-vue';
import { createApp } from 'vue';
import App from './App.vue';
import { APP_SETTINGS_KEY } from './config/settings-key';
import { DEVICES_KEY } from './composables/devices-key';
import { RESERVATIONS_KEY } from './composables/reservations-key';
import router from './router';

async function bootstrap(): Promise<void> {
  try {
    const [{ appSettings }, { createDeviceService, createReservationService }] =
      await Promise.all([
        import('./config/app-settings'),
        import('./config/composition-root'),
      ]);
    const auth0 = createAuth0({
      domain: appSettings.auth0.domain,
      clientId: appSettings.auth0.clientId,
      authorizationParams: {
        audience: appSettings.auth0.audience,
        redirect_uri: window.location.origin,
        scope: 'openid profile email',
      },
    });
    const getAccessToken = async (
      scope?: string,
    ): Promise<string | undefined> => {
      if (!auth0.isAuthenticated.value) return undefined;
      const token = await auth0.getAccessTokenSilently({
        authorizationParams: {
          ...(scope ? { scope: `openid profile email ${scope}` } : {}),
        },
      });
      if (!token) throw new Error('Auth0 did not return an access token.');
      return token;
    };
    const app = createApp(App);
    app.use(router);
    app.use(auth0);
    app.provide(APP_SETTINGS_KEY, appSettings);
    app.provide(DEVICES_KEY, createDeviceService(appSettings));
    app.provide(
      RESERVATIONS_KEY,
      createReservationService(appSettings, getAccessToken),
    );
    app.mount('#app');
  } catch (error) {
    console.error('Devices app startup failed.', error);
    const target = document.querySelector('#app');
    if (target) {
      target.textContent =
        'The app could not start. Check its local configuration and reload.';
    }
  }
}

void bootstrap();
