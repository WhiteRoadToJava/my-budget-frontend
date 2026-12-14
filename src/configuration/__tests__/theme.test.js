import { describe, it, expect, vi, afterEach } from "vitest";
import { currentTheme, fromServerTheme, resolveTheme, storedTheme, toServerTheme } from "../theme";

const storage = (value) => ({ getItem: () => value, setItem: () => {} });

afterEach(() => vi.unstubAllGlobals());

describe("theme", () => {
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
