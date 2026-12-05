import { FieldValue } from "firebase-admin/firestore";

export async function notifyUser(adminDb, payload) {
  const {
    userId,
    type = "info",
    title,
    message,
    link = null,
    eventId = null,
    metadata = null,
  } = payload;

  if (!userId) return null;

  const ref = adminDb.collection("notifications").doc();

  await ref.set({
    userId,
    type,
    title,
    message,
    link,
    eventId,
    metadata,
    isRead: false,
    createdAt: FieldValue.serverTimestamp(),
  });

  return ref.id;
}

export async function queueEmail(adminDb, payload) {
  const { to, subject, text, html = null, type = "info", eventId = null } =
    payload;

  if (!to) return null;

  const ref = adminDb.collection("mailOutbox").doc();

  await ref.set({
    to,
    subject,
    text,
    html,
    type,
    eventId,
    status: "pending",
    createdAt: FieldValue.serverTimestamp(),
  });

  return ref.id;
}

export function decisionMessage(decision, language = "fr") {
  const fr = {
    accepted: "Votre communication a été acceptée par le comité scientifique.",
    rejected: "Votre communication a été refusée par le comité scientifique.",
    revision:
      "Le comité scientifique demande une version révisée de votre communication.",
  };

  const en = {
    accepted: "Your paper has been accepted by the scientific committee.",
    rejected: "Your paper has been rejected by the scientific committee.",
    revision:
      "The scientific committee requests a revised version of your paper.",
  };

  return (language === "en" ? en : fr)[decision] || decision;
}
