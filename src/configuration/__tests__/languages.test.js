import { describe, it, expect } from "vitest";
import { languageAfterLogin } from "../languages";

describe("language after login: the last choice wins", () => {
  it("keeps the language chosen on the sign-in page and saves it with the user", () => {
    expect(languageAfterLogin({ pending: true, current: "sv", saved: "ar" })).toEqual({ apply: null, save: "sv" });
    expect(languageAfterLogin({ pending: true, current: "en", saved: null })).toEqual({ apply: null, save: "en" });
  });

  it("sends nothing when the sign-in choice is already the saved one", () => {
    expect(languageAfterLogin({ pending: true, current: "ar", saved: "ar" })).toEqual({ apply: null, save: null });
  });

  it("uses the saved language when nothing was chosen on the sign-in page", () => {
    expect(languageAfterLogin({ pending: false, current: "ar", saved: "sv" })).toEqual({ apply: "sv", save: null });
    expect(languageAfterLogin({ pending: false, current: "sv", saved: "sv" })).toEqual({ apply: null, save: null });
  });

  it("saves the current language when none is saved yet", () => {
    expect(languageAfterLogin({ pending: false, current: "ar", saved: null })).toEqual({ apply: null, save: "ar" });
  });
});