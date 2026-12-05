import { NextResponse } from "next/server";

import { FieldValue } from "firebase-admin/firestore";

import { getAdminDb } from "@/lib/firebase-admin";
import { getEventAccess, requireUser } from "@/lib/server/evaluationAccess";
import { notifyUser, queueEmail } from "@/lib/server/notify";

export const runtime = "nodejs";

export async function POST(request, { params }) {
  const auth = await requireUser(request);

  if (auth.error) return auth.error;

  try {
    const adminDb = getAdminDb();
    const { eventId } = await params;
    const access = await getEventAccess(eventId, auth.decoded, adminDb);

    if (access.error) return access.error;

    if (!access.isManager) {
      return NextResponse.json(
        {
          message:
            "Seul l'organisateur ou le président du comité peut envoyer des relances.",
        },
        { status: 403 }
      );
    }

    const body = await request.json().catch(() => ({}));
    const targetSubmissionId = body.submissionId
      ? String(body.submissionId)
      : null;

    const [submissionsSnap, evaluationsSnap] = await Promise.all([
      adminDb.collection("submissions").where("eventId", "==", eventId).get(),
      adminDb.collection("evaluations").where("eventId", "==", eventId).get(),
    ]);

    const submittedKeys = new Set(
      evaluationsSnap.docs
        .filter((doc) => doc.data().status === "submitted")
        .map((doc) => `${doc.data().submissionId}__${doc.data().evaluatorMemberId}`)
    );

    let reminders = 0;
    const reminded = [];

    for (const submissionDoc of submissionsSnap.docs) {
      if (targetSubmissionId && submissionDoc.id !== targetSubmissionId) {
        continue;
      }

      const submission = submissionDoc.data();
      const assignedIds = Array.isArray(submission.assignedEvaluators)
        ? submission.assignedEvaluators
        : [];

      for (const memberId of assignedIds) {
        if (submittedKeys.has(`${submissionDoc.id}__${memberId}`)) {
          continue;
        }

        const member = access.members.find((item) => item.id === memberId);

        if (!member) continue;

        const title = "Relance : évaluation en attente";
        const message = `Votre évaluation de ${
          submission.submissionNumber || submission.title
        } est toujours attendue.`;

        if (member.uid) {
          await notifyUser(adminDb, {
            userId: member.uid,
            type: "evaluation_reminder",
            title,
            message,
            link: `/Evaluation/evaluationScientifique?submissionId=${submissionDoc.id}`,
            eventId,
            metadata: { submissionId: submissionDoc.id },
          });
        }

        if (member.email) {
          await queueEmail(adminDb, {
            to: member.email,
            subject: title,
            text: message,
            type: "evaluation_reminder",
            eventId,
          });
        }

        reminders++;
        reminded.push({
          submissionId: submissionDoc.id,
          memberId,
          email: member.email || "",
        });
      }
    }

    if (reminders > 0) {
      await adminDb
        .collection("events")
        .doc(eventId)
        .collection("history")
        .add({
          type: "evaluation_reminder",
          actorId: auth.decoded.uid,
          actorName: access.membership?.fullName || "",
          message: `${reminders} relance(s) envoyée(s).`,
          createdAt: FieldValue.serverTimestamp(),
        });
    }

    return NextResponse.json({
      message:
        reminders > 0
          ? `${reminders} relance(s) envoyée(s).`
          : "Toutes les évaluations attendues ont déjà été reçues.",
      reminders,
      reminded,
    });
  } catch (error) {
    console.error("Reminder API error:", error);

    return NextResponse.json(
      {
        message:
          "Impossible d'envoyer les relances. Vérifiez la configuration Firebase Admin.",
      },
      { status: 500 }
    );
  }
}
