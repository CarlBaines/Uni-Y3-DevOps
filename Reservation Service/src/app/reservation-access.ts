import type { AuthContext } from "./auth-context";

export function hasRole(authContext: AuthContext, expected: string): boolean {
  return authContext.roles.some(
    (role) => role.toLowerCase() === expected.toLowerCase(),
  );
}

