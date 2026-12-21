import { describe, expect, it } from "vitest";

import {
  generateStrongPassword,
  isStrongPassword,
  isValidEmail,
  passwordError,
} from "@/lib/credentials";

describe("isValidEmail()", () => {
  it.each([
    "ravi@example.com",
    "Ravi.K+waiter@mail.example.co.in",
    "o'brien@example.org",
    "  padded@example.com  ",
  ])("accepts %s", (email) => {
    expect(isValidEmail(email)).toBe(true);
  });

  it.each([
    "",
    "plainaddress",
    "@example.com",
    "ravi@",
    "ravi@example",
    "ravi@@example.com",
    "ravi@exa mple.com",
    "ravi example@example.com",
    ".ravi@example.com",
    "ravi.@example.com",
    "ra..vi@example.com",
    "ravi@-example.com",
    "ravi@example-.com",
    "ravi@example.c",
    "ravi@example.123",
    `${"a".repeat(65)}@example.com`,
  ])("rejects %j", (email) => {
    expect(isValidEmail(email)).toBe(false);
  });
});

describe("passwords", () => {
  it("accepts one that meets every rule", () => {
    expect(passwordError("Tr0ub4dor&3x")).toBeNull();
    expect(isStrongPassword("Tr0ub4dor&3x")).toBe(true);
  });

  it("reports the first rule that fails", () => {
    expect(passwordError("Ab1!")).toBe("Password must be at least 8 characters");
    expect(passwordError("a".repeat(73))).toBe("Password is too long");
    expect(passwordError("alllowercase1!")).toBe("Password needs an uppercase letter");
  });

  it("always generates a password that passes", () => {
    for (let i = 0; i < 200; i++) {
      expect(isStrongPassword(generateStrongPassword())).toBe(true);
    }
    expect(generateStrongPassword(20)).toHaveLength(20);
  });
});
