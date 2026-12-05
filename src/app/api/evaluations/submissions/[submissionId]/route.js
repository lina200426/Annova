import { NextResponse } from "next/server";

import { FieldValue } from "firebase-admin/firestore";

import { getAdminBucket, getAdminDb } from "@/lib/firebase-admin";
import {
  getEventAccess,
  normalizeEmail,
  requireUser,
  toISO,
} from "@/lib/server/evaluationAccess";
import {
  computeWeightedScore,
  getCriteriaForEvent,
} from "@/lib/evaluationCriteria";
import { notifyUser, queueEmail } from "@/lib/server/notify";

export const runtime = "nodejs";

async function resolveAssignment(adminDb, submissionId, decoded) {
  const submissionSnap = await adminDb
    .collection("submissions")
    .doc(submissionId)
    .get();

  if (!submissionSnap.exists) {
    return { error: NextResponse.json({ message: "Soumission introuvable." }, { status: 404 }) };
  }

  const submission = { id: submissionSnap.id, ...submissionSnap.data() };

  if (!submission.eventId) {
    return { error: NextResponse.json({ message: "Soumission invalide." }, { status: 400 }) };
  }

  const access = await getEventAccess(submission.eventId, decoded, adminDb);

  if (access.error) return access;

  if (!access.membership) {
    return {
      error: NextResponse.json(
        { message: "Vous n'êtes pas membre du comité de cet événement." },
        { status: 403 }
      ),
    };
  }

  const email = normalizeEmail(decoded.email);
  const assignedIds = Array.isArray(submission.assignedEvaluators)
    ? submission.assignedEvaluators
    : [];
  const assignedEmails = Array.isArray(submission.assignedEvaluatorEmails)
    ? submission.assignedEvaluatorEmails.map(normalizeEmail)
    : [];

  const isAssigned =
    assignedIds.includes(access.membership.id) ||
    (email && assignedEmails.includes(email));

  if (!isAssigned) {
    return {
      error: NextResponse.json(
        { message: "Cette soumission ne vous est pas assignée." },
        { status: 403 }
      ),
    };
  }

  return {
    submission,
    submissionRef: submissionSnap.ref,
    event: access.event,
    membership: access.membership,
    access,
  };
}

function buildEvaluationPayload(evaluation) {
  if (!evaluation) return null;

  return {
    scores: evaluation.scores || {},
    weightedScore: evaluation.weightedScore ?? null,
    commentsToAuthors: evaluation.commentsToAuthors || "",
    confidentialComments: evaluation.confidentialComments || "",
    recommendation: evaluation.recommendation || "",
    status: evaluation.status || "draft",
    submittedAt: toISO(evaluation.submittedAt),
    updatedAt: toISO(evaluation.updatedAt),
  };
}

export async function GET(request, { params }) {
  const auth = await requireUser(request);

  if (auth.error) return auth.error;

  try {
    const adminDb = getAdminDb();
    const { submissionId } = await params;
    const resolved = await resolveAssignment(adminDb, submissionId, auth.decoded);

    if (resolved.error) return resolved.error;

    const { submission, event, membership } = resolved;
    const criteria = getCriteriaForEvent(event);

    let signedFileUrl = null;

    if (submission.file?.storage === "cloudinary" && submission.file.url) {
      signedFileUrl = submission.file.url;
    } else if (submission.file?.path) {
      try {
        const [url] = await getAdminBucket()
          .file(submission.file.path)
          .getSignedUrl({
            action: "read",
            expires: Date.now() + 60 * 60 * 1000,
          });

        signedFileUrl = url;
      } catch (error) {
        console.error("Signed URL error:", error);
        signedFileUrl = submission.file.url || null;
      }
    } else {
      signedFileUrl = submission.file?.url || null;
    }

    const evaluationSnap = await adminDb
      .collection("evaluations")
      .doc(`${submissionId}__${membership.id}`)
      .get();

    const evaluation = evaluationSnap.exists ? evaluationSnap.data() : null;

    return NextResponse.json({
      submission: {
        id: submission.id,
        submissionNumber: submission.submissionNumber || "",
        eventId: submission.eventId,
        eventTitle: event.title || "",
        theme: submission.theme || "",
        title: submission.title || "",
        abstract: submission.abstract || "",
        keywords: Array.isArray(submission.keywords)
          ? submission.keywords
          : [],
        status: submission.status || "submitted",
        version: submission.version || 1,
        submittedAt: toISO(submission.submittedAt),
        file: submission.file
          ? {
              name: submission.file.name || "paper.pdf",
              size: submission.file.size || null,
              contentType: submission.file.contentType || "application/pdf",
              url: signedFileUrl,
            }
          : null,
      },
      call: {
        instructions: event.callForPapers?.instructions || "",
        submissionDeadline: event.callForPapers?.submissionDeadline || null,
        notificationDate: event.callForPapers?.notificationDate || null,
        maxFileSizeMB: event.callForPapers?.maxFileSizeMB || 10,
      },
      criteria,
      evaluation: buildEvaluationPayload(evaluation),
      evaluator: {
        id: membership.id,
        fullName: membership.fullName || "",
        role: membership.role || "evaluateur",
      },
    });
  } catch (error) {
    console.error("Evaluation detail API error:", error);

    return NextResponse.json(
      {
        message:
          "Impossible de charger la soumission. Vérifiez la configuration Firebase Admin.",
      },
      { status: 500 }
    );
  }
}

export async function POST(request, { params }) {
  const auth = await requireUser(request);

  if (auth.error) return auth.error;

  try {
    const adminDb = getAdminDb();
    const { submissionId } = await params;
    const resolved = await resolveAssignment(adminDb, submissionId, auth.decoded);

    if (resolved.error) return resolved.error;

    const { submission, submissionRef, event, membership } = resolved;
    const criteria = getCriteriaForEvent(event);
    const body = await request.json();

    const action = body.action === "submit" ? "submit" : "draft";
    const scores = {};

    for (const criterion of criteria) {
      const raw = body.scores?.[criterion.id];

      if (raw === "" || raw === null || raw === undefined) {
        if (action === "submit") {
          return NextResponse.json(
            { message: "Toutes les notes sont obligatoires." },
            { status: 400 }
          );
        }

        continue;
      }

      const score = Number(raw);

      if (!Number.isFinite(score) || score < 0 || score > 20) {
        return NextResponse.json(
          { message: "Chaque note doit être comprise entre 0 et 20." },
          { status: 400 }
        );
      }

      scores[criterion.id] = Math.round(score * 100) / 100;
    }

    const recommendation = String(body.recommendation || "");
    const commentsToAuthors = String(body.commentsToAuthors || "").trim();
    const confidentialComments = String(body.confidentialComments || "").trim();

    if (action === "submit") {
      if (!recommendation) {
        return NextResponse.json(
          { message: "La recommandation est obligatoire." },
          { status: 400 }
        );
      }

      if (commentsToAuthors.length < 10) {
        return NextResponse.json(
          {
            message:
              "Le commentaire destiné aux auteurs est obligatoire (10 caractères minimum).",
          },
          { status: 400 }
        );
      }
    }

    const evaluationRef = adminDb
      .collection("evaluations")
      .doc(`${submissionId}__${membership.id}`);
    const existingSnap = await evaluationRef.get();

    if (existingSnap.exists && existingSnap.data().status === "submitted") {
      return NextResponse.json(
        {
          message:
            "Cette évaluation a déjà été soumise et ne peut plus être modifiée.",
        },
        { status: 409 }
      );
    }

    const weightedScore = computeWeightedScore(scores, criteria);

    await evaluationRef.set(
      {
        submissionId,
        submissionNumber: submission.submissionNumber || "",
        eventId: submission.eventId,
        evaluatorMemberId: membership.id,
        evaluatorUid: auth.decoded.uid,
        evaluatorEmail: normalizeEmail(auth.decoded.email),
        evaluatorName: membership.fullName || "",
        criteria: criteria.map((criterion) => criterion.id),
        scores,
        weightedScore,
        commentsToAuthors,
        confidentialComments,
        recommendation,
        status: action === "submit" ? "submitted" : "draft",
        submittedAt:
          action === "submit" ? FieldValue.serverTimestamp() : null,
        updatedAt: FieldValue.serverTimestamp(),
        createdAt: existingSnap.exists
          ? existingSnap.data().createdAt || FieldValue.serverTimestamp()
          : FieldValue.serverTimestamp(),
      },
      { merge: true }
    );

    if (action === "submit") {
      const evaluationsSnap = await adminDb
        .collection("evaluations")
        .where("eventId", "==", submission.eventId)
        .get();

      const submittedCount = evaluationsSnap.docs.filter(
        (doc) =>
          doc.data().submissionId === submissionId &&
          doc.data().status === "submitted"
      ).length;

      const assignedCount = Array.isArray(submission.assignedEvaluators)
        ? submission.assignedEvaluators.length
        : 0;

      const evaluationStatus =
        assignedCount > 0 && submittedCount >= assignedCount
          ? "completed"
          : "in_progress";

      await submissionRef.update({
        evaluationStatus,
        evaluationsCompleted: submittedCount,
        updatedAt: FieldValue.serverTimestamp(),
      });

      await adminDb
        .collection("events")
        .doc(submission.eventId)
        .collection("history")
        .add({
          type: "evaluation_submitted",
          submissionId,
          submissionNumber: submission.submissionNumber || "",
          actorId: auth.decoded.uid,
          actorName: membership.fullName || "",
          message: `Évaluation soumise (note ${weightedScore}/20).`,
          createdAt: FieldValue.serverTimestamp(),
        });

      // Notify the event owner and any president who can make the decision.
      const access = resolved.access;
      const recipients = new Set();

      if (event.createdBy) recipients.add(event.createdBy);

      for (const member of access.members) {
        if (member.role === "president" && member.uid) {
          recipients.add(member.uid);
        }
      }

      for (const userId of recipients) {
        if (userId === auth.decoded.uid) continue;

        await notifyUser(adminDb, {
          userId,
          type: "evaluation_submitted",
          title: "Nouvelle évaluation reçue",
          message: `${membership.fullName || "Un évaluateur"} a soumis son évaluation pour ${submission.submissionNumber || submission.title}.`,
          link: `/Evaluation/president?eventId=${encodeURIComponent(
            submission.eventId
          )}`,
          eventId: submission.eventId,
          metadata: { submissionId },
        });
      }
    }

    return NextResponse.json({
      message:
        action === "submit"
          ? "Évaluation soumise avec succès."
          : "Brouillon enregistré.",
      evaluation: buildEvaluationPayload({
        scores,
        weightedScore,
        commentsToAuthors,
        confidentialComments,
        recommendation,
        status: action === "submit" ? "submitted" : "draft",
        submittedAt: action === "submit" ? new Date() : null,
      }),
    });
  } catch (error) {
    console.error("Evaluation save API error:", error);

    return NextResponse.json(
      {
        message:
          "Impossible d'enregistrer l'évaluation. Vérifiez la configuration Firebase Admin.",
      },
      { status: 500 }
    );
  }
}
