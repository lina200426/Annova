
import { NextResponse } from "next/server";
import { FieldValue } from "firebase-admin/firestore";
import { getAdminAuth, getAdminDb } from "@/lib/firebase-admin";
import { notifyUser, queueEmail } from "@/lib/server/notify";

export const runtime = "nodejs";

function normalizeAffiliation(value) {
  return String(value || "")
    .trim()
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/\s+/g, " ");
}

export async function POST(request, { params }) {
  let lockRef = null;
  let lockToken = null;
  let adminDb = null;

  try {
    adminDb = getAdminDb();

    const { eventId } = await params;

    // 1. Vérification du token Firebase
    const authorization = request.headers.get("authorization");

    if (!authorization?.startsWith("Bearer ")) {
      return NextResponse.json(
        { message: "Authentification requise." },
        { status: 401 }
      );
    }

    const token = authorization.slice(7);
    const decodedToken = await getAdminAuth().verifyIdToken(token);
    const userId = decodedToken.uid;

    // 2. Validation du nombre d'évaluateurs
    const body = await request.json();
    const evaluatorCount = Number(body.evaluatorCount);

    if (
      !Number.isInteger(evaluatorCount) ||
      evaluatorCount < 1 ||
      evaluatorCount > 10
    ) {
      return NextResponse.json(
        { message: "Le nombre doit être compris entre 1 et 10." },
        { status: 400 }
      );
    }

    // 3. Vérification de l'événement
    const eventRef = adminDb.collection("events").doc(eventId);
    const eventSnap = await eventRef.get();

    if (!eventSnap.exists) {
      return NextResponse.json(
        { message: "Événement introuvable." },
        { status: 404 }
      );
    }

    const eventData = eventSnap.data();

    if (eventData.createdBy !== userId) {
      return NextResponse.json(
        { message: "Vous n'êtes pas autorisé à effectuer cette opération." },
        { status: 403 }
      );
    }

    // 4. Verrou pour éviter deux assignations simultanées
    lockRef = eventRef.collection("system").doc("assignmentLock");
    lockToken = `${userId}-${Date.now()}-${Math.random()}`;

    const lockAcquired = await adminDb.runTransaction(async (transaction) => {
      const lockSnap = await transaction.get(lockRef);
      const lockData = lockSnap.exists ? lockSnap.data() : null;

      if (lockData?.locked && lockData.expiresAt > Date.now()) {
        return false;
      }

      transaction.set(lockRef, {
        locked: true,
        token: lockToken,
        expiresAt: Date.now() + 5 * 60 * 1000,
      });

      return true;
    });

    if (!lockAcquired) {
      return NextResponse.json(
        { message: "Une assignation est déjà en cours pour cet événement." },
        { status: 409 }
      );
    }

    // 5. Récupération du comité
    const committeeSnap = await eventRef.collection("committee").get();

    const evaluators = committeeSnap.docs
      .map((memberDoc) => ({
        id: memberDoc.id,
        ...memberDoc.data(),
      }))
      .filter(
        (member) =>
          member.role === "evaluateur" &&
          member.status === "active" &&
          normalizeAffiliation(member.affiliation)
      );

    if (evaluators.length === 0) {
      return NextResponse.json(
        { message: "Aucun évaluateur actif avec une affiliation renseignée." },
        { status: 400 }
      );
    }

    // 6. Récupération des soumissions de l'événement
    const submissionsSnap = await adminDb
      .collection("submissions")
      .where("eventId", "==", eventId)
      .get();

    const submissions = submissionsSnap.docs.filter(
      (submissionDoc) =>
        submissionDoc.data().status === "submitted"
    );

    if (submissions.length === 0) {
      return NextResponse.json({
        message: "Aucune soumission en attente d'évaluation.",
        assignedSubmissions: 0,
        skippedSubmissions: 0,
        reasons: [],
      });
    }

    // 7. Calcul de la charge de travail existante
    const evaluatorIds = new Set(evaluators.map((e) => e.id));
    const workload = {};

    for (const evaluator of evaluators) {
      workload[evaluator.id] = 0;
    }

    for (const submissionDoc of submissionsSnap.docs) {
      const assigned = submissionDoc.data().assignedEvaluators;

      if (Array.isArray(assigned)) {
        for (const evaluatorId of assigned) {
          if (evaluatorIds.has(evaluatorId)) {
            workload[evaluatorId]++;
          }
        }
      }
    }

    let assignedSubmissions = 0;
    let skippedSubmissions = 0;
    const reasons = [];

    // 8. Assignation automatique
    for (const submissionDoc of submissions) {
      const submission = submissionDoc.data();

      const authors = Array.isArray(submission.authors)
        ? submission.authors
        : [];

      const authorAffiliations = authors.map((author) =>
        normalizeAffiliation(author.affiliation)
      );

      // On ne peut pas garantir l'absence de conflit
      // si une affiliation manque.
      if (
        authors.length === 0 ||
        authorAffiliations.some((affiliation) => !affiliation)
      ) {
        skippedSubmissions++;

        reasons.push({
          submissionId: submissionDoc.id,
          reason: "Affiliation manquante pour un ou plusieurs auteurs.",
        });

        continue;
      }

      const authorInstitutions = new Set(authorAffiliations);

      // Exclusion des évaluateurs ayant un conflit d'intérêt
      const eligibleEvaluators = evaluators.filter((evaluator) => {
        const institution = normalizeAffiliation(
          evaluator.affiliation
        );

        return !authorInstitutions.has(institution);
      });

      // Assignations déjà existantes et encore éligibles
      const previousAssignments = Array.isArray(
        submission.assignedEvaluators
      )
        ? submission.assignedEvaluators
        : [];

      const selectedIds = [
        ...new Set(
          previousAssignments.filter((id) =>
            eligibleEvaluators.some((e) => e.id === id)
          )
        ),
      ];

      if (eligibleEvaluators.length < evaluatorCount) {
        skippedSubmissions++;

        reasons.push({
          submissionId: submissionDoc.id,
          reason: "Nombre insuffisant d'évaluateurs sans conflit d'intérêt.",
        });

        continue;
      }

      // Tri selon la charge de travail la plus faible
      const candidates = eligibleEvaluators
        .filter((e) => !selectedIds.includes(e.id))
        .sort((a, b) => {
          const difference = workload[a.id] - workload[b.id];

          return difference || a.id.localeCompare(b.id);
        });

      while (
        selectedIds.length < evaluatorCount &&
        candidates.length > 0
      ) {
        const chosen = candidates.shift();

        selectedIds.push(chosen.id);
        workload[chosen.id]++;
      }

      if (selectedIds.length < evaluatorCount) {
        skippedSubmissions++;

        reasons.push({
          submissionId: submissionDoc.id,
          reason: "Impossible de compléter l'assignation.",
        });

        continue;
      }

      // 9. Enregistrement dans Firestore
      const selectedEvaluators = selectedIds
        .map((id) => evaluators.find((evaluator) => evaluator.id === id))
        .filter(Boolean);

      await submissionDoc.ref.update({
        assignedEvaluators: selectedIds,
        assignedEvaluatorEmails: selectedEvaluators
          .map((evaluator) =>
            String(evaluator.email || "").trim().toLowerCase()
          )
          .filter(Boolean),
        assignmentCount: selectedIds.length,
        assignmentStatus: "assigned",
        evaluationStatus:
          submission.evaluationStatus === "completed"
            ? "completed"
            : "pending_evaluation",
        assignedAt: FieldValue.serverTimestamp(),
        updatedAt: FieldValue.serverTimestamp(),
      });

      // 10. Notifier les évaluateurs assignés (in-app ou boîte mail simulée).
      for (const evaluator of selectedEvaluators) {
        const title = "Nouvelle soumission assignée";
        const message = `La soumission ${
          submission.submissionNumber || submission.title
        } vous a été assignée pour évaluation.`;

        if (evaluator.uid) {
          await notifyUser(adminDb, {
            userId: evaluator.uid,
            type: "evaluation_assigned",
            title,
            message,
            link: `/Evaluation/evaluationScientifique?submissionId=${submissionDoc.id}`,
            eventId,
            metadata: { submissionId: submissionDoc.id },
          });
        }

        if (evaluator.email) {
          await queueEmail(adminDb, {
            to: evaluator.email,
            subject: title,
            text: message,
            type: "evaluation_assigned",
            eventId,
          });
        }
      }

      assignedSubmissions++;
    }

    if (assignedSubmissions > 0) {
      await eventRef.collection("history").add({
        type: "evaluators_assigned",
        actorId: userId,
        message: `${assignedSubmissions} soumission(s) assignée(s) à ${evaluatorCount} évaluateur(s).`,
        createdAt: FieldValue.serverTimestamp(),
      });
    }

    return NextResponse.json({
      message: "Assignation automatique terminée.",
      assignedSubmissions,
      skippedSubmissions,
      reasons,
    });
  } catch (error) {
    console.error("Assignment error:", error);

    if (error.code?.startsWith("auth/")) {
      return NextResponse.json(
        { message: "Session invalide ou expirée." },
        { status: 401 }
      );
    }

    return NextResponse.json(
      { message: "Erreur serveur lors de l'assignation." },
      { status: 500 }
    );
  } finally {
    // Libération du verrou uniquement si ce traitement le possède
    if (lockRef && lockToken && adminDb) {
      try {
        await adminDb.runTransaction(async (transaction) => {
          const lockSnap = await transaction.get(lockRef);

          if (
            lockSnap.exists &&
            lockSnap.data().token === lockToken
          ) {
            transaction.delete(lockRef);
          }
        });
      } catch (lockError) {
        console.error("Lock release error:", lockError);
      }
    }
  }
}
