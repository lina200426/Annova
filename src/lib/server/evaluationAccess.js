import { NextResponse } from "next/server";

import { getAdminAuth, getAdminDb } from "@/lib/firebase-admin";

export function jsonError(message, status = 400) {
  return NextResponse.json({ message }, { status });
}

export async function requireUser(request) {
  const authorization = request.headers.get("authorization");

  if (!authorization?.startsWith("Bearer ")) {
    return { error: jsonError("Authentification requise.", 401) };
  }

  try {
    const decoded = await getAdminAuth().verifyIdToken(
      authorization.slice(7)
    );

    return { decoded };
  } catch (error) {
    console.error("Token verification error:", error);

    return { error: jsonError("Session invalide ou expirée.", 401) };
  }
}

export function normalizeEmail(value) {
  return String(value || "").trim().toLowerCase();
}

export function toISO(value) {
  if (!value) return null;

  if (typeof value.toDate === "function") {
    return value.toDate().toISOString();
  }

  if (value instanceof Date) {
    return value.toISOString();
  }

  if (typeof value === "string") {
    return value;
  }

  if (typeof value.seconds === "number") {
    return new Date(value.seconds * 1000).toISOString();
  }

  return null;
}

export async function getEventAccess(eventId, decoded, adminDb = getAdminDb()) {
  const eventRef = adminDb.collection("events").doc(eventId);
  const eventSnap = await eventRef.get();

  if (!eventSnap.exists) {
    return { error: jsonError("Événement introuvable.", 404) };
  }

  const event = { id: eventSnap.id, ...eventSnap.data() };
  const uid = decoded.uid;
  const email = normalizeEmail(decoded.email);

  const committeeSnap = await eventRef.collection("committee").get();
  const members = committeeSnap.docs.map((memberDoc) => ({
    id: memberDoc.id,
    ...memberDoc.data(),
  }));

  const membership =
    members.find((member) => member.uid && member.uid === uid) ||
    (email
      ? members.find((member) => normalizeEmail(member.email) === email)
      : null) ||
    null;

  const isOwner = event.createdBy === uid;
  const isPresident = membership?.role === "president";
  const isManager = isOwner || isPresident;

  return {
    event,
    eventRef,
    members,
    membership,
    isOwner,
    isPresident,
    isManager,
  };
}

export async function findCommitteeMemberships(decoded, adminDb = getAdminDb()) {
  const uid = decoded.uid;
  const email = normalizeEmail(decoded.email);
  const memberships = [];

  const collect = (eventId, memberDoc) => {
    const member = { id: memberDoc.id, ...memberDoc.data() };

    const matches =
      member.uid === uid ||
      (email && normalizeEmail(member.email) === email);

    if (!matches) return;

    if (memberships.some((item) => item.memberId === member.id && item.eventId === eventId)) {
      return;
    }

    memberships.push({
      eventId,
      memberId: member.id,
      member,
    });
  };

  try {
    if (email) {
      const snapshot = await adminDb
        .collectionGroup("committee")
        .where("email", "==", email)
        .get();

      for (const memberDoc of snapshot.docs) {
        const eventRef = memberDoc.ref.parent.parent;

        if (eventRef) {
          collect(eventRef.id, memberDoc);
        }
      }
    }
  } catch (error) {
    console.error("Committee collection-group query failed:", error);
  }

  if (memberships.length === 0) {
    const eventsSnap = await adminDb.collection("events").get();

    for (const eventDoc of eventsSnap.docs) {
      const committeeSnap = await eventDoc.ref.collection("committee").get();

      for (const memberDoc of committeeSnap.docs) {
        const data = memberDoc.data();

        if (
          data.uid === uid ||
          (email && normalizeEmail(data.email) === email)
        ) {
          collect(eventDoc.id, memberDoc);
        }
      }
    }
  }

  return memberships;
}
