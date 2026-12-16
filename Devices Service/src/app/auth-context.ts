export type AuthContext = {
  readonly authenticated: boolean;
  readonly scopes: readonly string[];
  readonly subject?: string;
};
