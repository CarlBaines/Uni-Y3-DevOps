export type AuthContext = {
  readonly authenticated: boolean;
  readonly scopes: readonly string[];
  readonly roles: readonly string[];
  readonly subject?: string;
};
