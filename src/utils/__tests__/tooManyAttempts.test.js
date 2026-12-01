import { describe, it, expect } from "vitest";
import { minutesToWait } from "../auth/tooManyAttempts";

const error = (status, data, headers = {}) => ({ response: { status, data, headers } });

describe("minutesToWait", () => {
  it("reads the wait after wrong passwords", () => {
    expect(minutesToWait(error(429, { code: "TOO_MANY_ATTEMPTS", retryAfter: 600 }))).toBe(10);
    expect(minutesToWait(error(429, { code: "TOO_MANY_ATTEMPTS", retryAfter: 61 }))).toBe(2);
  });

  it("reads the Retry-After header of the address limit", () => {
    expect(minutesToWait(error(429, { code: "RATE_LIMITED" }, { "retry-after": "30" }))).toBe(1);
  });

  it("waits a minute when the server says nothing", () => {
    expect(minutesToWait(error(429, {}))).toBe(1);
  });

  it("is null for other errors", () => {
    expect(minutesToWait(error(401, {}))).toBeNull();
    expect(minutesToWait({})).toBeNull();
    expect(minutesToWait(undefined)).toBeNull();
  });
});