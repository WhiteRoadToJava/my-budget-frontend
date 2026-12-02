import { describe, it, expect } from "vitest";
import { canonicalUrl, isPublicPath } from "../seo/seo";

describe("isPublicPath", () => {
  it("the home, login and register pages may be indexed", () => {
    expect(isPublicPath("/")).toBe(true);
    expect(isPublicPath("/auth/register")).toBe(true);
    expect(isPublicPath("/auth/login/")).toBe(true);
  });

  it("the app, the admin pages and one-time links may not", () => {
    expect(isPublicPath("/user/accounts")).toBe(false);
    expect(isPublicPath("/admin/users")).toBe(false);
    expect(isPublicPath("/auth/reset-password")).toBe(false);
    expect(isPublicPath("/auth/activate")).toBe(false);
  });

  it("one address for each public page", () => {
    expect(canonicalUrl("/home")).toBe("https://mybudget.win/");
    expect(canonicalUrl("/login")).toBe("https://mybudget.win/auth/login");
    expect(canonicalUrl("/auth/register/")).toBe("https://mybudget.win/auth/register");
  });
});