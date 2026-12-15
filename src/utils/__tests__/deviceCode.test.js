import { describe, it, expect } from "vitest";
import { deviceCodeMessage } from "../auth/deviceCode";

const answer = (status, code) => ({ response: { status, data: { code } } });

describe("the new-device code answers", () => {
  it("lets the user type again after a wrong code", () => {
    expect(deviceCodeMessage(answer(400, "DEVICE_CODE_WRONG"))).toEqual({ key: "deviceCode.wrong", restart: false });
  });

  it("starts the sign-in again when the code can't be used any more", () => {
    expect(deviceCodeMessage(answer(400, "DEVICE_CODE_EXPIRED"))).toEqual({ key: "deviceCode.expired", restart: true });
    expect(deviceCodeMessage(answer(400, "DEVICE_CODE_TOO_MANY_ATTEMPTS"))).toEqual({ key: "deviceCode.tooMany", restart: true });
  });

  it("waits when a new code was asked too soon", () => {
    expect(deviceCodeMessage(answer(429, "DEVICE_CODE_TOO_SOON"))).toEqual({ key: "deviceCode.tooSoon", restart: false });
  });

  it("keeps the form when nothing answered (no internet)", () => {
    expect(deviceCodeMessage(new Error("Network Error"))).toEqual({ key: "login.genericError", restart: false });
  });
});