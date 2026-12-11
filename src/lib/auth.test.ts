import { afterEach, describe, expect, it } from "vitest";
import { SignJWT } from "jose";
import {
  assertAdminCredentials,
  assertAuthSecret,
  createToken,
  sessionCookieOptions,
  validateCredentials,
  verifyToken,
} from "@/lib/auth";

// 32 chars exactly — the documented floor in getSecret().
const VALID_SECRET = "a".repeat(32);

afterEach(() => {
  delete process.env.AUTH_SECRET;
  delete process.env.ADMIN_USERNAME;
  delete process.env.ADMIN_PASSWORD;
});

describe("assertAuthSecret", () => {
  it("throws when AUTH_SECRET is missing", () => {
    expect(() => assertAuthSecret()).toThrow("AUTH_SECRET is not set");
  });

  it("throws when AUTH_SECRET is shorter than 32 characters", () => {
    process.env.AUTH_SECRET = "a".repeat(31);
    expect(() => assertAuthSecret()).toThrow(/at least 32 characters/);
  });

  it("does not throw at exactly 32 characters (positive control)", () => {
    process.env.AUTH_SECRET = VALID_SECRET;
    expect(() => assertAuthSecret()).not.toThrow();
  });

  // The value .env.example used to ship. It is 33 characters, so the length
  // check alone lets it through — while it sits in a public repository.
  it("throws when AUTH_SECRET is the old .env.example placeholder", () => {
    process.env.AUTH_SECRET = "your-secret-key-at-least-32-chars";
    expect(() => assertAuthSecret()).toThrow(/placeholder/);
  });
});

describe("assertAdminCredentials", () => {
  it("throws when ADMIN_USERNAME is missing", () => {
    process.env.ADMIN_PASSWORD = "correct-horse-battery-staple";
    expect(() => assertAdminCredentials()).toThrow("ADMIN_USERNAME is not set");
  });

  it("throws when ADMIN_PASSWORD is missing", () => {
    process.env.ADMIN_USERNAME = "admin";
    expect(() => assertAdminCredentials()).toThrow("ADMIN_PASSWORD is not set");
  });

  it("throws when ADMIN_PASSWORD is a shipped default, in any case", () => {
    process.env.ADMIN_USERNAME = "admin";
    process.env.ADMIN_PASSWORD = "ChangeMe";
    expect(() => assertAdminCredentials()).toThrow(/shipped default/);
  });

  it("does not throw with a real password (positive control)", () => {
    process.env.ADMIN_USERNAME = "admin";
    process.env.ADMIN_PASSWORD = "correct-horse-battery-staple";
    expect(() => assertAdminCredentials()).not.toThrow();
  });
});

describe("createToken / verifyToken", () => {
  it("round-trips a fresh login token with a seven-day cookie (positive control)", async () => {
    process.env.AUTH_SECRET = VALID_SECRET;
    const now = Date.parse("2026-12-11T12:00:00Z") / 1000;
    const token = await createToken(undefined, now);
    const session = await verifyToken(token, now);

    expect(session).toEqual({
      sub: "admin",
      auth_time: now,
      exp: now + 604_800,
    });
    expect(sessionCookieOptions(session!.exp, now).maxAge).toBe(604_800);
  });

  it("rejects a token signed with the same secret but the wrong subject", async () => {
    process.env.AUTH_SECRET = VALID_SECRET;
    const forged = await new SignJWT({ sub: "someone-else" })
      .setProtectedHeader({ alg: "HS256" })
      .setIssuedAt()
      .setExpirationTime("7d")
      .sign(new TextEncoder().encode(VALID_SECRET));

    await expect(verifyToken(forged)).resolves.toBeNull();
  });

  it("rejects a token signed with a different secret", async () => {
    process.env.AUTH_SECRET = VALID_SECRET;
    const wrongSecretToken = await new SignJWT({ sub: "admin" })
      .setProtectedHeader({ alg: "HS256" })
      .setIssuedAt()
      .setExpirationTime("7d")
      .sign(new TextEncoder().encode("b".repeat(32)));

    await expect(verifyToken(wrongSecretToken)).resolves.toBeNull();
  });

  it("rejects garbage input rather than throwing", async () => {
    process.env.AUTH_SECRET = VALID_SECRET;
    await expect(verifyToken("not-a-jwt")).resolves.toBeNull();
  });
});

describe("validateCredentials", () => {
  it("accepts the exact configured username/password (positive control)", () => {
    process.env.ADMIN_USERNAME = "admin";
    process.env.ADMIN_PASSWORD = "correct-horse-battery-staple";
    expect(validateCredentials("admin", "correct-horse-battery-staple")).toBe(
      true
    );
  });

  it("rejects a wrong password of the same length", () => {
    process.env.ADMIN_USERNAME = "admin";
    process.env.ADMIN_PASSWORD = "correct-horse-battery-staple";
    expect(validateCredentials("admin", "wrong-horse-battery-staple!")).toBe(
      false
    );
  });

  it("rejects a wrong username", () => {
    process.env.ADMIN_USERNAME = "admin";
    process.env.ADMIN_PASSWORD = "secret";
    expect(validateCredentials("not-admin", "secret")).toBe(false);
  });

  it("rejects a password of a different length without throwing", () => {
    process.env.ADMIN_USERNAME = "admin";
    process.env.ADMIN_PASSWORD = "short";
    expect(() =>
      validateCredentials("admin", "a-much-longer-guess")
    ).not.toThrow();
    expect(validateCredentials("admin", "a-much-longer-guess")).toBe(false);
  });
});
