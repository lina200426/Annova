import { NextResponse } from "next/server";

import { FieldValue } from "firebase-admin/firestore";

import { getAdminDb } from "@/lib/firebase-admin";
import {
  getEventAccess,
  requireUser,
  toISO,
} from "@/lib/server/evaluationAccess";
import { decisionMessage, notifyUser, queueEmail } from "@/lib/server/notify";

export const runtime = "nodejs";

const ALLOWED_DECISIONS = ["accepted", "rejected", "revision"];

export async function POST(request, { params }) {
  const auth = await requireUser(request);

  if (auth.error) return auth.error;

  try {
    const adminDb = getAdminDb();
    const { eventId, submissionId } = await params;
    const access = await getEventAccess(eventId, auth.decoded, adminDb);

    if (access.error) return access.error;

    if (!access.isManager) {
      return NextResponse.json(
        {
          message:
            "Seul l'organisateur ou le président du comité peut prendre une décision.",
        },
        { status: 403 }
      );
    }

    const submissionRef = adminDb
      .collection("submissions")
      .doc(submissionId);
    const submissionSnap = await submissionRef.get();

    if (!submissionSnap.exists) {
      return NextResponse.json(
        { message: "Soumission introuvable." },
        { status: 404 }
      );
    }

    const submission = { id: submissionSnap.id, ...submissionSnap.data() };

    if (submission.eventId !== eventId) {
      return NextResponse.json(
        { message: "Cette soumission n'appartient pas à cet événement." },
        { status: 400 }
      );
    }

    const body = await request.json();
    const decision = String(body.decision || "");
    const comment = String(body.comment || "").trim();

    if (!ALLOWED_DECISIONS.includes(decision)) {
      return NextResponse.json(
        { message: "Décision invalide." },
        { status: 400 }
      );
    }

    if (decision !== "accepted" && comment.length < 10) {
      return NextResponse.json(
        {
          message:
            "Un motif est obligatoire pour une décision de refus ou de révision (10 caractères minimum).",
        },
        { status: 400 }
      );
    }

    const evaluationsSnap = await adminDb
      .collection("evaluations")
      .where("eventId", "==", eventId)
      .get();

    const submittedEvaluations = evaluationsSnap.docs.filter(
      (doc) =>
        doc.data().submissionId === submissionId &&
        doc.data().status === "submitted"
    );

    if (submittedEvaluations.length === 0) {
      return NextResponse.json(
        {
          message:
            "Aucune évaluation soumise : impossible de prendre une décision définitive.",
        },
        { status: 409 }
      );
    }

    const decidedByName =
      access.membership?.fullName ||
      auth.decoded.name ||
      auth.decoded.email ||
      "";

    await submissionRef.update({
      decision,
      decisionComment: comment,
      decisionAt: FieldValue.serverTimestamp(),
      decidedBy: auth.decoded.uid,
      decidedByName,
      status:
        decision === "accepted"
          ? "accepted"
          : decision === "rejected"
            ? "rejected"
            : "revision",
      decisionNotificationSentAt: FieldValue.serverTimestamp(),
      updatedAt: FieldValue.serverTimestamp(),
    });

    await adminDb
      .collection("events")
      .doc(eventId)
      .collection("history")
      .add({
        type: "submission_decision",
        submissionId,
        submissionNumber: submission.submissionNumber || "",
        actorId: auth.decoded.uid,
        actorName: decidedByName,
        decision,
        message: `Décision : ${decision}.`,
        createdAt: FieldValue.serverTimestamp(),
      });

    const language = body.language === "en" ? "en" : "fr";
    const message = decisionMessage(decision, language);

    if (submission.authorId) {
      await notifyUser(adminDb, {
        userId: submission.authorId,
        type: "submission_decision",
        title:
          language === "en"
            ? "Scientific committee decision"
            : "Décision du comité scientifique",
        message: `${submission.submissionNumber || submission.title} — ${message}${
          comment ? ` ${comment}` : ""
        }`,
        link: "/auteur/mes-soumissions",
        eventId,
        metadata: { submissionId, decision },
      });
    }

    if (submission.authorEmail) {
      await queueEmail(adminDb, {
        to: submission.authorEmail,
        subject:
          language === "en"
            ? `Decision for ${submission.submissionNumber || submission.title}`
            : `Décision pour ${submission.submissionNumber || submission.title}`,
        text: `${message}\n\n${comment}`,
        type: "submission_decision",
        eventId,
      });
    }

    return NextResponse.json({
      message:
        language === "en"
          ? "Decision saved and author notified."
          : "Décision enregistrée et auteur notifié.",
      decision: {
        decision,
        comment,
        decidedByName,
        decisionAt: toISO(new Date()),
      },
    });
  } catch (error) {
    console.error("Decision API error:", error);

    return NextResponse.json(
      {
        message:
          "Impossible d'enregistrer la décision. Vérifiez la configuration Firebase Admin.",
      },
      { status: 500 }
    );
  }
}
