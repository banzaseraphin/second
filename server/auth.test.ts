import { describe, it, expect } from "vitest";
import {
  hashPassword,
  verifyPassword,
  validatePasswordStrength,
  validateEmail,
} from "./auth";

describe("Authentication", () => {
  describe("Password Hashing", () => {
    it("should hash a password", async () => {
      const password = "TestPassword123";
      const hash = await hashPassword(password);

      expect(hash).toBeDefined();
      expect(hash).not.toBe(password);
      expect(hash.length).toBeGreaterThan(0);
    });

    it("should verify a correct password", async () => {
      const password = "TestPassword123";
      const hash = await hashPassword(password);
      const isValid = await verifyPassword(password, hash);

      expect(isValid).toBe(true);
    });

    it("should reject an incorrect password", async () => {
      const password = "TestPassword123";
      const wrongPassword = "WrongPassword456";
      const hash = await hashPassword(password);
      const isValid = await verifyPassword(wrongPassword, hash);

      expect(isValid).toBe(false);
    });

    it("should create different hashes for the same password", async () => {
      const password = "TestPassword123";
      const hash1 = await hashPassword(password);
      const hash2 = await hashPassword(password);

      expect(hash1).not.toBe(hash2);
      // But both should verify correctly
      expect(await verifyPassword(password, hash1)).toBe(true);
      expect(await verifyPassword(password, hash2)).toBe(true);
    });
  });

  describe("Password Strength Validation", () => {
    it("should reject passwords shorter than 8 characters", () => {
      const result = validatePasswordStrength("Short1");
      expect(result.valid).toBe(false);
      expect(result.message).toContain("8 characters");
    });

    it("should reject passwords without uppercase letters", () => {
      const result = validatePasswordStrength("lowercase123");
      expect(result.valid).toBe(false);
      expect(result.message).toContain("uppercase");
    });

    it("should reject passwords without lowercase letters", () => {
      const result = validatePasswordStrength("UPPERCASE123");
      expect(result.valid).toBe(false);
      expect(result.message).toContain("lowercase");
    });

    it("should reject passwords without numbers", () => {
      const result = validatePasswordStrength("NoNumbers");
      expect(result.valid).toBe(false);
      expect(result.message).toContain("number");
    });

    it("should accept strong passwords", () => {
      const result = validatePasswordStrength("StrongPassword123");
      expect(result.valid).toBe(true);
      expect(result.message).toBeUndefined();
    });

    it("should accept various strong password formats", () => {
      const strongPasswords = [
        "Test1234",
        "MyPassword99",
        "Secure@Pass123",
        "Complex!Pass2024",
      ];

      strongPasswords.forEach((password) => {
        const result = validatePasswordStrength(password);
        expect(result.valid).toBe(true);
      });
    });
  });

  describe("Email Validation", () => {
    it("should validate correct email addresses", () => {
      const validEmails = [
        "user@example.com",
        "test.user@domain.co.uk",
        "name+tag@company.org",
        "admin@system.local",
      ];

      validEmails.forEach((email) => {
        expect(validateEmail(email)).toBe(true);
      });
    });

    it("should reject invalid email addresses", () => {
      const invalidEmails = [
        "notanemail",
        "missing@domain",
        "@nodomain.com",
        "spaces in@email.com",
        "double@@domain.com",
      ];

      invalidEmails.forEach((email) => {
        expect(validateEmail(email)).toBe(false);
      });
    });
  });
});
