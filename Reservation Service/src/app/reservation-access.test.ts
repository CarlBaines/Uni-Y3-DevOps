import { describe, expect, it } from "vitest";
import { hasRole } from "./reservation-access";

describe("hasRole", () => {
  it("matches role names case-insensitively", () => {
    expect(
      hasRole(
        {
          authenticated: true,
          scopes: [],
          roles: ["staff"],
        },
        "Staff",
      ),
    ).toBe(true);
  });
});
