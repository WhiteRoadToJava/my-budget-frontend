// The invitation of a worker to MyBudget (phase 5B): the link the owner sends by WhatsApp,
// and the token kept in the browser while the worker signs in or registers.

const PENDING_KEY = "pendingWorkerInvite";
const TOKEN = /^[A-Za-z0-9_-]{20,100}$/;

export const isInviteToken = (token) => TOKEN.test(String(token ?? ""));

export const inviteLink = (origin, token) => `${origin}/join/worker/${token}`;

// the WhatsApp text: who invites, to which project, the link and how long it works
export const inviteText = ({ t, ownerName, projectName, link }) =>
  t("work.inviteText", { owner: ownerName, project: projectName, link });

// the owner's first name for the text (the navbar's copy of the user, saved at login)
export const myFirstName = (storage = globalThis.localStorage) => {
  try {
    const profile = JSON.parse(storage?.getItem("profiles") ?? "null");
    return String(profile?.data?.firstName ?? "").trim();
  } catch {
    return "";
  }
};

// WhatsApp to the worker's phone, or the chooser when he has none
export const whatsappTo = (phone, text) => {
  const digits = String(phone ?? "").replace(/^00/, "").replace(/\D/g, "");
  return digits
    ? `https://wa.me/${digits}?text=${encodeURIComponent(text)}`
    : `https://wa.me/?text=${encodeURIComponent(text)}`;
};

export const savePendingInvite = (token, storage = globalThis.localStorage) => {
  if (!isInviteToken(token)) return;
  try {
    storage?.setItem(PENDING_KEY, token);
  } catch {
    // private mode: the worker opens the link again after signing in
  }
};

export const pendingInvite = (storage = globalThis.localStorage) => {
  try {
    const token = storage?.getItem(PENDING_KEY);
    return isInviteToken(token) ? token : null;
  } catch {
    return null;
  }
};

export const clearPendingInvite = (storage = globalThis.localStorage) => {
  try {
    storage?.removeItem(PENDING_KEY);
  } catch {
    // nothing kept
  }
};

// where a user goes after signing in: the invitation he opened first, or his overview
export const afterLoginPath = (storage = globalThis.localStorage) => {
  const token = pendingInvite(storage);
  return token ? `/user/work/join/${token}` : "/user";
};