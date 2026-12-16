import { describe, expect, it } from "vitest";
import {
  afterLoginPath, clearPendingInvite, inviteLink, inviteText, isInviteToken, myFirstName,
  pendingInvite, savePendingInvite, whatsappTo,
} from "../projects/workerInvite";
import { getUserMenuItems } from "../user/getUserMenuItem.jsx";

const TOKEN = "AbCdEfGhIjKlMnOpQrStUvWxYz0123456789_-abcd";

const memory = () => {
  const data = {};
  return {
    getItem: (k) => (k in data ? data[k] : null),
    setItem: (k, v) => { data[k] = String(v); },
    removeItem: (k) => { delete data[k]; },
  };
};

describe("invitation token", () => {
  it("accepts only url-safe tokens of a sane length", () => {
    expect(isInviteToken(TOKEN)).toBe(true);
    expect(isInviteToken("short")).toBe(false);
    expect(isInviteToken("../../etc/passwd-aaaaaaaaaaaaaaaa")).toBe(false);
    expect(isInviteToken(undefined)).toBe(false);
  });

  it("builds the link and the WhatsApp text", () => {
    const link = inviteLink("https://mybudget.win", TOKEN);
    expect(link).toBe(`https://mybudget.win/join/worker/${TOKEN}`);
    const t = (key, v) => `${key}:${v.owner}|${v.project}|${v.link}`;
    expect(inviteText({ t, ownerName: "Ali", projectName: "Villa", link })).toBe(`work.inviteText:Ali|Villa|${link}`);
  });

  it("sends WhatsApp to the phone, or to the chooser without one", () => {
    expect(whatsappTo("+46 70-123 45 67", "hi")).toBe("https://wa.me/46701234567?text=hi");
    expect(whatsappTo("0046701234567", "hi")).toBe("https://wa.me/46701234567?text=hi");
    expect(whatsappTo("", "a b")).toBe("https://wa.me/?text=a%20b");
  });
});

describe("pending invitation", () => {
  it("goes back to the invitation after signing in, once", () => {
    const storage = memory();
    expect(afterLoginPath(storage)).toBe("/user");
    savePendingInvite(TOKEN, storage);
    expect(pendingInvite(storage)).toBe(TOKEN);
    expect(afterLoginPath(storage)).toBe(`/user/work/join/${TOKEN}`);
    clearPendingInvite(storage);
    expect(afterLoginPath(storage)).toBe("/user");
  });

  it("does not keep a bad token", () => {
    const storage = memory();
    savePendingInvite("bad", storage);
    expect(pendingInvite(storage)).toBe(null);
    storage.setItem("pendingWorkerInvite", "x/y");
    expect(pendingInvite(storage)).toBe(null);
  });

  it("reads the owner's first name from the saved profile", () => {
    const storage = memory();
    expect(myFirstName(storage)).toBe("");
    storage.setItem("profiles", JSON.stringify({ data: { firstName: " Ali " } }));
    expect(myFirstName(storage)).toBe("Ali");
    storage.setItem("profiles", "{broken");
    expect(myFirstName(storage)).toBe("");
  });
});

describe("menu", () => {
  it("shows My work only for a worker", () => {
    expect(getUserMenuItems().some((i) => i.link === "/user/work")).toBe(false);
    expect(getUserMenuItems({ work: true }).some((i) => i.link === "/user/work")).toBe(true);
  });
});