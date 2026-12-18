import type { InjectionKey } from 'vue';
import type { AppSettings } from './app-settings';

export const APP_SETTINGS_KEY: InjectionKey<AppSettings> =
  Symbol('app-settings');
