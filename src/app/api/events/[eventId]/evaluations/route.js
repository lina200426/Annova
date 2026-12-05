import { NextResponse } from "next/server";

import { getAdminDb } from "@/lib/firebase-admin";
import {
  getEventAccess,
  requireUser,
  toISO,
} from "@/lib/server/evaluationAccess";

export const runtime = "nodejs";

export async function GET(request, { params }) {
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
            "Seul l'organisateur ou le président du comité peut consulter ce tableau de bord.",
        },
        { status: 403 }
      );
    }

    const [submissionsSnap, evaluationsSnap] = await Promise.all([
      adminDb.collection("submissions").where("eventId", "==", eventId).get(),
      adminDb.collection("evaluations").where("eventId", "==", eventId).get(),
    ]);

    const allEvaluations = evaluationsSnap.docs.map((doc) => ({
      id: doc.id,
      ...doc.data(),
    }));

    const submissions = submissionsSnap.docs
      .map((doc) => {
        const submission = { id: doc.id, ...doc.data() };
        const assignedIds = Array.isArray(submission.assignedEvaluators)
          ? submission.assignedEvaluators
          : [];

        const evaluations = allEvaluations
          .filter((evaluation) => evaluation.submissionId === doc.id)
          .map((evaluation) => {
            const member = access.members.find(
              (item) => item.id === evaluation.evaluatorMemberId
            );

            return {
              id: evaluation.id,
              evaluatorName:
                evaluation.evaluatorName || member?.fullName || "Évaluateur",
              evaluatorRole: member?.role || "evaluateur",
              weightedScore:
                typeof evaluation.weightedScore === "number"
                  ? evaluation.weightedScore
                  : null,
              recommendation: evaluation.recommendation || "",
              status: evaluation.status || "draft",
              scores: evaluation.scores || {},
              commentsToAuthors: evaluation.commentsToAuthors || "",
              confidentialComments: evaluation.confidentialComments || "",
              submittedAt: toISO(evaluation.submittedAt),
              updatedAt: toISO(evaluation.updatedAt),
            };
          });

        const submitted = evaluations.filter(
          (evaluation) => evaluation.status === "submitted"
        );
        const average =
          submitted.length > 0
            ? Math.round(
                (submitted.reduce(
                  (sum, evaluation) => sum + (evaluation.weightedScore || 0),
                  0
                ) /
                  submitted.length) *
                  100
              ) / 100
            : null;

        return {
          id: doc.id,
          submissionNumber: submission.submissionNumber || "",
          title: submission.title || "",
          theme: submission.theme || "",
          abstract: submission.abstract || "",
          keywords: Array.isArray(submission.keywords)
            ? submission.keywords
            : [],
          authors: Array.isArray(submission.authors)
            ? submission.authors
            : [],
          status: submission.status || "submitted",
          evaluationStatus: submission.evaluationStatus || "pending_assignment",
          decision: submission.decision || null,
          decisionComment: submission.decisionComment || "",
          decisionAt: toISO(submission.decisionAt),
          submittedAt: toISO(submission.submittedAt),
          assignedCount: assignedIds.length,
          submittedCount: submitted.length,
          averageScore: average,
          evaluations,
        };
      })
      .sort((a, b) =>
        String(b.submittedAt || "").localeCompare(String(a.submittedAt || ""))
      );

    const committee = access.members
      .filter((member) => member.role === "evaluateur" || member.role === "president")
      .map((member) => {
        const assigned = submissions.filter((submission) => {
          const ids = Array.isArray(submission.assignedEvaluators)
            ? submission.assignedEvaluators
            : [];

          return ids.includes(member.id);
        }).length;

        const completed = allEvaluations.filter(
          (evaluation) =>
            evaluation.evaluatorMemberId === member.id &&
            evaluation.status === "submitted"
        ).length;

        return {
          id: member.id,
          fullName: member.fullName || "",
          email: member.email || "",
          affiliation: member.affiliation || "",
          role: member.role || "evaluateur",
          status: member.status || "active",
          assigned,
          completed,
        };
      });

    const stats = {
      totalSubmissions: submissions.length,
      assignedSubmissions: submissions.filter(
        (submission) => submission.assignedCount > 0
      ).length,
      completedSubmissions: submissions.filter(
        (submission) =>
          submission.assignedCount > 0 &&
          submission.submittedCount >= submission.assignedCount
      ).length,
      pendingSubmissions: submissions.filter(
        (submission) => submission.submittedCount < submission.assignedCount
      ).length,
      decided: submissions.filter((submission) => submission.decision).length,
      accepted: submissions.filter(
        (submission) => submission.decision === "accepted"
      ).length,
      rejected: submissions.filter(
        (submission) => submission.decision === "rejected"
      ).length,
      revision: submissions.filter(
        (submission) => submission.decision === "revision"
      ).length,
    };

    return NextResponse.json({
      event: {
        id: access.event.id,
        title: access.event.title || "",
        status: access.event.status || "",
      },
      submissions,
      committee,
      stats,
    });
  } catch (error) {
    console.error("Event evaluations API error:", error);

    return NextResponse.json(
      {
        message:
          "Impossible de charger les évaluations de l'événement. Vérifiez la configuration Firebase Admin.",
      },
      { status: 500 }
    );
  }
}
