import { describe, it, expect, vi, afterEach } from "vitest";
import { currentTheme, fromServerTheme, resolveTheme, storedTheme, themeAfterLogin, toServerTheme } from "../theme";
const storage = (value) => ({ getItem: () => value, setItem: () => {} });

afterEach(() => vi.unstubAllGlobals());

describe("theme", () => {
    describe("after login, the last choice wins", () => {
    it("keeps the look chosen on the sign-in page and saves it with the user", () => {
      expect(themeAfterLogin({ pending: true, local: "dark", saved: "light" })).toEqual({ apply: null, save: "dark" });
      expect(themeAfterLogin({ pending: true, local: "auto", saved: null })).toEqual({ apply: null, save: "auto" });
    });

    it("sends nothing when the sign-in choice is already the saved one", () => {
      expect(themeAfterLogin({ pending: true, local: "dark", saved: "dark" })).toEqual({ apply: null, save: null });
    });

    it("uses the saved look when nothing was chosen on the sign-in page", () => {
      expect(themeAfterLogin({ pending: false, local: null, saved: "dark" })).toEqual({ apply: "dark", save: null });
      expect(themeAfterLogin({ pending: false, local: "light", saved: "auto" })).toEqual({ apply: "auto", save: null });
    });

    it("saves nothing when the user never chose (light stays the default)", () => {
      expect(themeAfterLogin({ pending: false, local: null, saved: null })).toEqual({ apply: null, save: null });
    });
  });
  it("auto follows the device, the others do not", () => {
    expect(resolveTheme("auto", true)).toBe("dark");
    expect(resolveTheme("auto", false)).toBe("light");
    expect(resolveTheme("dark", false)).toBe("dark");
    expect(resolveTheme("light", true)).toBe("light");
  });

  it("is light when nothing or something unknown is saved", () => {
    vi.stubGlobal("localStorage", storage(null));
    expect(storedTheme()).toBeNull();
    expect(currentTheme()).toBe("light");
    vi.stubGlobal("localStorage", storage("blue"));
    expect(currentTheme()).toBe("light");
    vi.stubGlobal("localStorage", storage("dark"));
    expect(currentTheme()).toBe("dark");
  });

  it("is light when the storage can't be read", () => {
    vi.stubGlobal("localStorage", { getItem: () => { throw new Error("private mode"); } });
    expect(currentTheme()).toBe("light");
  });

  it("is LIGHT / DARK / AUTO on the server", () => {
    expect(toServerTheme("auto")).toBe("AUTO");
    expect(toServerTheme("blue")).toBeNull();
    expect(fromServerTheme("DARK")).toBe("dark");
    expect(fromServerTheme(null)).toBeNull();
    expect(fromServerTheme("PINK")).toBeNull();
  });
});
