<script setup lang="ts">
import { useAuth } from '@/composables/use-auth';

const auth = useAuth();
</script>

<template>
  <main>
    <header class="app-header">
      <span v-if="auth.isAuthenticated.value">
        {{ auth.user.value?.name }} · {{ auth.role.value }}
      </span>
      <span v-else-if="!auth.isLoading.value">Not signed in</span>
      <button
        v-if="!auth.isLoading.value"
        type="button"
        @click="auth.isAuthenticated.value ? auth.signOut() : auth.signIn()"
      >
        {{ auth.isAuthenticated.value ? 'Sign Out' : 'Sign In' }}
      </button>
    </header>
    <router-view />
  </main>
</template>

<style scoped>
main {
  font-family:
    ui-sans-serif,
    system-ui,
    -apple-system,
    Segoe UI,
    Roboto,
    Noto Sans,
    Ubuntu,
    Cantarell,
    Helvetica Neue,
    Arial,
    'Apple Color Emoji',
    'Segoe UI Emoji';
  color: #111827; /* gray-900 */
  background: #f9fafb; /* gray-50 */
  min-height: 100vh;
}
.app-header {
  display: flex;
  justify-content: flex-end;
  align-items: center;
  gap: 1rem;
  padding: 1rem max(1rem, calc((100vw - 1000px) / 2));
  background: white;
  border-bottom: 1px solid #dbe3ec;
}
.app-header button {
  padding: 0.5rem 0.8rem;
  border: 0;
  border-radius: 0.4rem;
  background: #0f4c81;
  color: white;
  font-weight: 700;
  cursor: pointer;
}
</style>
