import { NextResponse } from "next/server";

import { getAdminDb } from "@/lib/firebase-admin";
import {
  findCommitteeMemberships,
  normalizeEmail,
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
    const email = normalizeEmail(decoded.email);

    const memberships = await findCommitteeMemberships(decoded, adminDb);

    if (memberships.length === 0) {
      return NextResponse.json({ assignments: [] });
    }

    const eventIds = [...new Set(memberships.map((item) => item.eventId))];
    const assignments = [];

    for (const eventId of eventIds) {
      const eventSnap = await adminDb.collection("events").doc(eventId).get();

      if (!eventSnap.exists) continue;

      const event = { id: eventSnap.id, ...eventSnap.data() };
      const member = memberships.find((item) => item.eventId === eventId);

      if (!member) continue;

      const submissionsSnap = await adminDb
        .collection("submissions")
        .where("eventId", "==", eventId)
        .get();

      const evaluationsSnap = await adminDb
        .collection("evaluations")
        .where("eventId", "==", eventId)
        .get();

      for (const submissionDoc of submissionsSnap.docs) {
        const submission = submissionDoc.data();
        const assignedIds = Array.isArray(submission.assignedEvaluators)
          ? submission.assignedEvaluators
          : [];
        const assignedEmails = Array.isArray(submission.assignedEvaluatorEmails)
          ? submission.assignedEvaluatorEmails.map(normalizeEmail)
          : [];

        const isAssigned =
          assignedIds.includes(member.memberId) ||
          (email && assignedEmails.includes(email));

        if (!isAssigned) continue;

        const evaluationDoc = evaluationsSnap.docs.find(
          (doc) =>
            doc.id === `${submissionDoc.id}__${member.memberId}` ||
            (doc.data().submissionId === submissionDoc.id &&
              doc.data().evaluatorMemberId === member.memberId)
        );
        const evaluation = evaluationDoc?.data();

        assignments.push({
          id: submissionDoc.id,
          submissionNumber: submission.submissionNumber || "",
          eventId,
          eventTitle: event.title || "",
          title: submission.title || "",
          theme: submission.theme || "",
          abstract: submission.abstract || "",
          keywords: Array.isArray(submission.keywords)
            ? submission.keywords
            : [],
          status: submission.status || "submitted",
          evaluationStatus:
            evaluation?.status === "submitted"
              ? "completed"
              : evaluation?.status === "draft"
                ? "in_progress"
                : "pending",
          weightedScore:
            typeof evaluation?.weightedScore === "number"
              ? evaluation.weightedScore
              : null,
          recommendation: evaluation?.recommendation || null,
          submittedAt: toISO(submission.submittedAt),
          assignedAt: toISO(submission.assignedAt),
          deadline: event.callForPapers?.submissionDeadline || null,
          notificationDate: event.callForPapers?.notificationDate || null,
        });
      }
    }

    assignments.sort((a, b) =>
      String(b.submittedAt || "").localeCompare(String(a.submittedAt || ""))
    );

    return NextResponse.json({ assignments });
  } catch (error) {
    console.error("Assignments API error:", error);

    return NextResponse.json(
      {
        message:
          "Impossible de charger les évaluations. Vérifiez la configuration Firebase Admin.",
      },
      { status: 500 }
    );
  }
}
