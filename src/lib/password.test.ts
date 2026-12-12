import { describe, expect, it } from "vitest";
import { hashPassword, verifyPassword } from "./password";

describe("password hashing", () => {
  it("verifies the original password and rejects another one", async () => {
    const stored = await hashPassword("aromo-secreto");

    expect(stored.startsWith("pbkdf2$120000$")).toBe(true);
    await expect(verifyPassword("aromo-secreto", stored)).resolves.toBe(true);
    await expect(verifyPassword("otra-clave", stored)).resolves.toBe(false);
  });

  it("rejects malformed hashes", async () => {
    await expect(verifyPassword("x", "plain-text")).resolves.toBe(false);
  });
});
