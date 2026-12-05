import { NextResponse } from "next/server";

import { getAdminDb } from "@/lib/firebase-admin";
import {
  findCommitteeMemberships,
  requireUser,
  toISO,
} from "@/lib/server/evaluationAccess";

export const runtime = "nodejs";

export async function GET(request) {
  const auth = await requireUser(request);

  if (auth.error) return auth.error;

  try {
    const adminDb = getAdminDb();
    const decoded = auth.decoded;

    const [ownedSnap, memberships] = await Promise.all([
      adminDb.collection("events").where("createdBy", "==", decoded.uid).get(),
      findCommitteeMemberships(decoded, adminDb),
    ]);

    const eventIds = new Set(ownedSnap.docs.map((doc) => doc.id));

    for (const membership of memberships) {
      if (
        membership.member.role === "president" ||
        membership.member.role === "rapporteur"
      ) {
        eventIds.add(membership.eventId);
      }
    }

    const events = [];

    for (const eventId of eventIds) {
      const eventSnap = await adminDb.collection("events").doc(eventId).get();

      if (!eventSnap.exists) continue;

      const event = eventSnap.data();

      events.push({
        id: eventId,
        title: event.title || "",
        status: event.status || "",
        startDate: toISO(event.startDate),
        endDate: toISO(event.endDate),
      });
    }

    events.sort((a, b) =>
      String(b.startDate || "").localeCompare(String(a.startDate || ""))
    );

    return NextResponse.json({ events });
  } catch (error) {
    console.error("Managed events API error:", error);

    return NextResponse.json(
      {
        message:
          "Impossible de charger vos manifestations. Vérifiez la configuration Firebase Admin.",
      },
      { status: 500 }
    );
  }
}
