"use client";

import { useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import { onAuthStateChanged } from "firebase/auth";
import { doc, getDoc } from "firebase/firestore";

import { auth, db } from "@/lib/firebase";
import Header from "@/components/layout/Header";
import Sidebar from "@/components/layout/Sidebar";
import useLanguage from "@/lib/useLanguage";

const copy = {
  fr: {
    loading: "Chargement...",
    eventNotFound: "Événement introuvable.",
    eventLoadError:
      "Erreur lors du chargement de l'événement.",
    invalidCount: "Choisissez un nombre entre 1 et 10.",
    confirm: (count) =>
      `Confirmer l'assignation de ${count} évaluateur(s) par soumission ?`,
    assignmentFailed: "Échec de l'assignation automatique.",
    done: "Assignation terminée.",
    genericError: "Une erreur est survenue.",
    backCommittee: "← Retour au comité",
    pageTitle: "Assignation automatique des évaluateurs",
    pageText:
      "Répartition automatique et équilibrée des soumissions entre les évaluateurs du comité scientifique.",
    eventTitle: "Manifestation scientifique",
    eventFallback: "Événement",
    parameters: "Paramètres d'assignation",
    countLabel: "Nombre d'évaluateurs par soumission",
    countHint: "Valeur par défaut : 2 évaluateurs.",
    rulesTitle: "Règles appliquées automatiquement",
    rules: [
      "Seuls les évaluateurs actifs sont sélectionnés.",
      "Les conflits d'intérêts liés à l'affiliation sont exclus.",
      "La charge de travail est répartie équitablement.",
      "Les évaluateurs déjà affectés ne sont pas dupliqués.",
    ],
    assigning: "Assignation en cours...",
    assign: "Lancer l'assignation automatique",
    resultTitle: "Résultat de l'assignation",
    assigned: "Soumissions assignées",
    skipped: "Soumissions non assignées",
    needsAction:
      "Soumissions nécessitant une intervention",
    submission: "Soumission",
  },
  en: {
    loading: "Loading...",
    eventNotFound: "Event not found.",
    eventLoadError: "Error while loading the event.",
    invalidCount: "Choose a number between 1 and 10.",
    confirm: (count) =>
      `Confirm the assignment of ${count} evaluator(s) per submission?`,
    assignmentFailed: "Automatic assignment failed.",
    done: "Assignment completed.",
    genericError: "Something went wrong.",
    backCommittee: "← Back to the committee",
    pageTitle: "Automatic evaluator assignment",
    pageText:
      "Automatic and balanced distribution of submissions among the scientific committee evaluators.",
    eventTitle: "Scientific event",
    eventFallback: "Event",
    parameters: "Assignment settings",
    countLabel: "Number of evaluators per submission",
    countHint: "Default value: 2 evaluators.",
    rulesTitle: "Automatically applied rules",
    rules: [
      "Only active evaluators are selected.",
      "Conflicts of interest related to affiliation are excluded.",
      "Workload is distributed fairly.",
      "Already assigned evaluators are not duplicated.",
    ],
    assigning: "Assigning...",
    assign: "Start automatic assignment",
    resultTitle: "Assignment result",
    assigned: "Assigned submissions",
    skipped: "Unassigned submissions",
    needsAction: "Submissions requiring action",
    submission: "Submission",
  },
};

export default function AssignationPage() {
  const { eventId } = useParams();
  const router = useRouter();
  const { language } = useLanguage();
  const t = copy[language === "en" ? "en" : "fr"];

  const [user, setUser] = useState(null);
  const [event, setEvent] = useState(null);

  const [evaluatorCount, setEvaluatorCount] = useState("2");

  const [loading, setLoading] = useState(true);
  const [assigning, setAssigning] = useState(false);

  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [result, setResult] = useState(null);

  // Vérification de l'authentification
  useEffect(() => {
    if (!eventId) return;

    const unsubscribe = onAuthStateChanged(
      auth,
      async (currentUser) => {
        if (!currentUser) {
          router.replace("/auth");
          return;
        }

        setUser(currentUser);

        try {
          const eventRef = doc(db, "events", eventId);
          const eventSnap = await getDoc(eventRef);

          if (!eventSnap.exists()) {
            setError(t.eventNotFound);
            setLoading(false);
            return;
          }

          const eventData = eventSnap.data();

          if (eventData.createdBy !== currentUser.uid) {
            router.replace("/unauthorized");
            return;
          }

          setEvent({
            id: eventSnap.id,
            ...eventData,
          });
        } catch (err) {
          console.error("Event loading error:", err);
          setError(t.eventLoadError);
        } finally {
          setLoading(false);
        }
      }
    );

    return () => unsubscribe();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [eventId, router]);

  // Lancement de l'assignation
  const handleAssignment = async () => {
    if (!user || !event || assigning) return;

    const count = Number(evaluatorCount);

    if (!Number.isInteger(count) || count < 1 || count > 10) {
      setError(t.invalidCount);
      return;
    }

    const confirmed = window.confirm(t.confirm(count));

    if (!confirmed) return;

    setAssigning(true);
    setError("");
    setSuccess("");
    setResult(null);

    try {
      const token = await user.getIdToken();

      const response = await fetch(
        `/api/events/${eventId}/assign-evaluators`,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${token}`,
          },
          body: JSON.stringify({
            evaluatorCount: count,
          }),
        }
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || t.assignmentFailed);
      }

      setResult(data);
      setSuccess(data.message || t.done);
    } catch (err) {
      console.error("Assignment error:", err);
      setError(err.message || t.genericError);
    } finally {
      setAssigning(false);
    }
  };

  if (loading) {
    return (
      <>
        <Header variant="dashboard" onBack={() => router.back()} />
        <Sidebar />
        <main className="flex min-h-[60vh] items-center justify-center bg-[#F7F6FC]">
          <p className="font-semibold text-[#1E1B4B]">{t.loading}</p>
        </main>
      </>
    );
  }

  return (
    <>
      <Header variant="dashboard" onBack={() => router.back()} />
      <Sidebar />

      <main className="min-h-screen bg-[#F7F6FC] px-5 py-10 sm:px-8 lg:px-12">
        <div className="mx-auto w-full max-w-3xl">

          <div className="mb-8">
            <button
              type="button"
              onClick={() =>
                router.push(`/evenements/${eventId}/comite`)
              }
              className="mb-4 text-sm font-semibold text-[#4F46E5] hover:underline"
            >
              {t.backCommittee}
            </button>

            <h1 className="text-2xl font-extrabold text-[#1E1B4B] sm:text-3xl">
              {t.pageTitle}
            </h1>

            <p className="mt-3 text-sm leading-7 text-gray-500">
              {t.pageText}
            </p>
          </div>

          {event && (
            <section className="mb-6 rounded-2xl border border-gray-100 bg-white p-6 shadow-sm">
              <h2 className="mb-2 text-lg font-bold text-[#1E1B4B]">
                {t.eventTitle}
              </h2>

              <p className="text-gray-600">
                {event.title || event.name || t.eventFallback}
              </p>
            </section>
          )}

          <section className="rounded-2xl border border-gray-100 bg-white p-6 shadow-sm sm:p-8">
            <h2 className="mb-5 text-lg font-bold text-[#1E1B4B]">
              {t.parameters}
            </h2>

            <label
              htmlFor="evaluatorCount"
              className="mb-2 block text-sm font-semibold text-[#1E1B4B]"
            >
              {t.countLabel}
            </label>

            <input
              id="evaluatorCount"
              type="number"
              min="1"
              max="10"
              step="1"
              value={evaluatorCount}
              onChange={(e) => setEvaluatorCount(e.target.value)}
              disabled={assigning}
              className="w-full max-w-xs rounded-xl border border-gray-200 bg-[#FAFBFD] px-4 py-3 text-sm text-[#1E1B4B] outline-none transition focus:border-[#4F46E5] focus:bg-white focus:ring-4 focus:ring-blue-50 disabled:opacity-60"
            />

            <p className="mb-6 mt-2 text-sm text-gray-500">
              {t.countHint}
            </p>

            <div className="mb-6 rounded-xl border border-indigo-100 bg-indigo-50/70 p-4">
              <h3 className="mb-2 text-sm font-bold text-indigo-800">
                {t.rulesTitle}
              </h3>

              <ul className="space-y-2 text-sm text-gray-700">
                {t.rules.map((rule) => (
                  <li key={rule}>• {rule}</li>
                ))}
              </ul>
            </div>

            <button
              type="button"
              onClick={handleAssignment}
              disabled={assigning || !event || !user}
              className="rounded-xl bg-[#4F46E5] px-6 py-3 text-sm font-bold text-white transition hover:bg-[#4338CA] disabled:cursor-not-allowed disabled:opacity-50"
            >
              {assigning ? t.assigning : t.assign}
            </button>
          </section>

          {error && (
            <div className="mt-6 rounded-xl border border-red-200 bg-red-50 p-4 text-sm font-medium text-red-700">
              {error}
            </div>
          )}

          {success && (
            <div className="mt-6 rounded-xl border border-emerald-200 bg-emerald-50 p-4 text-sm font-medium text-emerald-700">
              {success}
            </div>
          )}

          {result && (
            <section className="mt-6 rounded-2xl border border-gray-100 bg-white p-6 shadow-sm">
              <h2 className="mb-5 text-lg font-bold text-[#1E1B4B]">
                {t.resultTitle}
              </h2>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div className="rounded-xl bg-[#F7F6FC] p-4">
                  <p className="text-sm text-gray-500">{t.assigned}</p>
                  <p className="mt-1 text-3xl font-extrabold text-emerald-700">
                    {result.assignedSubmissions ?? 0}
                  </p>
                </div>

                <div className="rounded-xl bg-[#F7F6FC] p-4">
                  <p className="text-sm text-gray-500">{t.skipped}</p>
                  <p className="mt-1 text-3xl font-extrabold text-amber-600">
                    {result.skippedSubmissions ?? 0}
                  </p>
                </div>
              </div>

              {Array.isArray(result.reasons) &&
                result.reasons.length > 0 && (
                  <div className="mt-6">
                    <h3 className="mb-3 font-bold text-[#1E1B4B]">
                      {t.needsAction}
                    </h3>

                    <div className="space-y-3">
                      {result.reasons.map((item) => (
                        <div
                          key={item.submissionId}
                          className="rounded-xl border border-gray-100 p-3"
                        >
                          <p className="text-sm font-semibold text-[#1E1B4B]">
                            {t.submission} : {item.submissionId}
                          </p>

                          <p className="mt-1 text-sm text-gray-600">
                            {item.reason}
                          </p>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
            </section>
          )}
        </div>
      </main>
    </>
  );
}
