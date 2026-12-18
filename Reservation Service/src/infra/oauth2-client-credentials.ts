type OAuth2ClientCredentialsOptions = {
  readonly issuer: string;
  readonly audience: string;
  readonly clientId: string;
  readonly clientSecret: string;
  readonly scope: string;
};

export class OAuth2ClientCredentials {
  private cachedToken: string | null = null;
  private expiresAt = 0;
  private readonly tokenEndpoint: string;

  constructor(private readonly options: OAuth2ClientCredentialsOptions) {
    const issuer = new URL(options.issuer);
    if (issuer.protocol !== "https:") {
      throw new Error("Auth0 issuer must use HTTPS.");
    }
    this.tokenEndpoint = new URL("/oauth/token", issuer).toString();
  }

  async getAccessToken(): Promise<string> {
    if (this.cachedToken && this.expiresAt > Date.now() + 30_000) {
      return this.cachedToken;
    }

    const response = await fetch(this.tokenEndpoint, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        grant_type: "client_credentials",
        client_id: this.options.clientId,
        client_secret: this.options.clientSecret,
        audience: this.options.audience,
        scope: this.options.scope,
      }),
    });
    if (!response.ok) {
      throw new Error(`Auth0 token endpoint returned HTTP ${response.status}`);
    }

    const body: unknown = await response.json();
    if (
      typeof body !== "object" ||
      body === null ||
      Array.isArray(body) ||
      !("access_token" in body) ||
      typeof body.access_token !== "string" ||
      body.access_token === "" ||
      !("expires_in" in body) ||
      typeof body.expires_in !== "number" ||
      !Number.isFinite(body.expires_in) ||
      body.expires_in <= 0
    ) {
      throw new Error("Auth0 returned an invalid client credentials token.");
    }

    this.cachedToken = body.access_token;
    this.expiresAt = Date.now() + body.expires_in * 1000;
    return this.cachedToken;
  }
}
