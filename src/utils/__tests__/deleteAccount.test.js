import { describe, it, expect } from "vitest";
import {
  deleteAccountError, forgetAccountDeleted, markAccountDeleted, wasAccountDeleted,
} from "../user/deleteAccount";

const answer = (status, data) => ({ response: { status, data, headers: {} } });

describe("delete my account", () => {
  it("says why the account was not deleted", () => {
    expect(deleteAccountError(answer(400, { code: "WRONG_PASSWORD" })).key).toBe("settings.security.currentWrong");
    expect(deleteAccountError(answer(409, { code: "ADMIN_ACCOUNT" })).key).toBe("settings.data.delete.admin");
    expect(deleteAccountError(answer(429, { code: "TOO_MANY_ATTEMPTS", retryAfter: 841 })))
      .toEqual({ key: "login.tooManyAttempts", values: { count: 15 } });
  });

  it("has one message for no internet and server errors", () => {
    expect(deleteAccountError(new Error("Network Error")).key).toBe("settings.data.delete.error");
    expect(deleteAccountError(answer(500, "x")).key).toBe("settings.data.delete.error");
  });

  it("tells the sign-in page once", () => {
    const saved = {};
    const storage = {
      getItem: (k) => saved[k] ?? null,
      setItem: (k, v) => { saved[k] = v; },
      removeItem: (k) => { delete saved[k]; },
    };
    expect(wasAccountDeleted(storage)).toBe(false);
    markAccountDeleted(storage);
    expect(wasAccountDeleted(storage)).toBe(true);
    forgetAccountDeleted(storage);
    expect(wasAccountDeleted(storage)).toBe(false);
  });
});