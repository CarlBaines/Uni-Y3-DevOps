import { useAuth0 } from '@auth0/auth0-vue';
import { computed, inject } from 'vue';
import { APP_SETTINGS_KEY } from '../config/settings-key';

export type AppRole = 'student' | 'staff' | 'unassigned';

export function readAppRole(value: unknown): AppRole {
  const roles = Array.isArray(value)
    ? value.filter((role): role is string => typeof role === 'string')
    : typeof value === 'string'
      ? [value]
      : [];
  const normalized = roles.map((role) => role.toLowerCase());
  if (normalized.includes('staff')) return 'staff';
  if (normalized.includes('student')) return 'student';
  return 'unassigned';
}

export function useAuth() {
  const auth0 = useAuth0();
  const settings = inject(APP_SETTINGS_KEY);
  if (!settings) throw new Error('Application settings were not provided');
  const role = computed(() =>
    readAppRole(auth0.idTokenClaims.value?.[settings.auth0.rolesClaim]),
  );
  const userId = computed(() => {
    const subject = auth0.user.value?.sub;
    return typeof subject === 'string' ? subject : null;
  });

  return {
    isLoading: auth0.isLoading,
    isAuthenticated: auth0.isAuthenticated,
    user: auth0.user,
    role,
    userId,
    signIn: () => auth0.loginWithRedirect(),
    signOut: () =>
      auth0.logout({
        logoutParams: { returnTo: window.location.origin },
      }),
  };
}
