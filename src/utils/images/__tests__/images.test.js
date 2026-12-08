import { describe, expect, it } from "vitest";
import { imageApiPath, uploadErrorKey } from "../images";

describe("imageApiPath", () => {
  it("keeps the path after /api", () => {
    expect(imageApiPath("/api/user/images/u1_a.jpg")).toBe("/user/images/u1_a.jpg");
  });
  it("reads old full links", () => {
    expect(imageApiPath("http://192.168.0.112:8080/user/images/a.png")).toBe("/user/images/a.png");
  });
  it("gives nothing for other links", () => {
    expect(imageApiPath("https://example.com/a.png")).toBeNull();
    expect(imageApiPath(null)).toBeNull();
  });
});

describe("uploadErrorKey", () => {
  it("names the reason", () => {
    expect(uploadErrorKey({ response: { status: 413 } })).toBe("imageUpload.errorTooLarge");
    expect(uploadErrorKey({ response: { status: 415 } })).toBe("imageUpload.errorNotImage");
    expect(uploadErrorKey({})).toBe("imageUpload.errorNetwork");
  });
});
