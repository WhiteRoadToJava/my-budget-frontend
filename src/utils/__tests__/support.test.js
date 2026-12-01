import { describe, it, expect } from "vitest";
import { buildSupportMessage, SUPPORT_MAX_LENGTH, SUPPORT_TOPICS, validateSupport } from "../support/support";
import en from "../../locales/en/translation.json";
import ar from "../../locales/ar/translation.json";
import sv from "../../locales/sv/translation.json";

const t = (key) => `<${key}>`;

describe("validateSupport", () => {
  it("needs a topic and a message", () => {
    expect(validateSupport({ topic: "", text: "hi" })).toBe("support.chooseTopic");
    expect(validateSupport({ topic: "problem", text: "   " })).toBe("support.writeMessage");
    expect(validateSupport({ topic: "problem", text: "x".repeat(SUPPORT_MAX_LENGTH + 1) })).toBe("support.tooLong");
    expect(validateSupport({ topic: "problem", text: "The report is empty" })).toBe("");
  });
});

describe("buildSupportMessage", () => {
  it("puts topic, email and language before the trimmed text", () => {
    const message = buildSupportMessage(
      { topic: "problem", text: "  The report is empty \n", email: "sara@mail.se", language: "ar" }, t);
    expect(message.split("\n")).toEqual([
      "MyBudget · <support.title>",
      "<support.topicLabel>: <support.topics.problem>",
      "<support.emailLabel>: sara@mail.se",
      "<support.languageLabel>: ar",
      "",
      "The report is empty",
    ]);
  });

  it.each([["en", en], ["ar", ar], ["sv", sv]])("%s has a name for every topic", (_, json) => {
    for (const topic of SUPPORT_TOPICS) expect(json.support.topics[topic]).toBeTruthy();
  });
});