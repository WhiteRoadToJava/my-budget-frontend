// The support page: the user writes a question, WhatsApp opens with it ready to send.

export const SUPPORT_TOPICS = ["question", "problem", "suggestion", "subscription"];
export const SUPPORT_MAX_LENGTH = 1000;

// "" when the message can be sent, else an i18n key
export const validateSupport = ({ topic, text }) => {
  if (!SUPPORT_TOPICS.includes(topic)) return "support.chooseTopic";
  const length = String(text ?? "").trim().length;
  if (length === 0) return "support.writeMessage";
  if (length > SUPPORT_MAX_LENGTH) return "support.tooLong";
  return "";
};

// The WhatsApp text: topic, account email and language first, so the answer needs no questions back.
// t is i18n.t; the labels are in the user's language.
export const buildSupportMessage = ({ topic, text, email, language }, t) =>
  [
    `MyBudget · ${t("support.title")}`,
    `${t("support.topicLabel")}: ${t(`support.topics.${topic}`)}`,
    `${t("support.emailLabel")}: ${email || "—"}`,
    `${t("support.languageLabel")}: ${language || "—"}`,
    "",
    String(text ?? "").trim(),
  ].join("\n");