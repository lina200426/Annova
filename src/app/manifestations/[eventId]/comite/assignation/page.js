
"use client";

import { useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import { onAuthStateChanged } from "firebase/auth";
import { doc, getDoc } from "firebase/firestore";

import { auth, db } from "@/lib/firebase";
import Header from "@/components/layout/Header";

export default function AssignationPage() {
  const { eventId } = useParams();
  const router = useRouter();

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

    const unsubscribe = onAuthStateChanged(auth, async (currentUser) => {
      if (!currentUser) {
        router.replace("/auth");
        return;
      }

      setUser(currentUser);

      try {
        const eventRef = doc(db, "events", eventId);
        const eventSnap = await getDoc(eventRef);

        if (!eventSnap.exists()) {
          setError("Événement introuvable.");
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
        setError("Erreur lors du chargement de l'événement.");
      } finally {
        setLoading(false);
      }
    });

    return () => unsubscribe();
  }, [eventId, router]);

  // Lancement de l'assignation
  const handleAssignment = async () => {
    if (!user || !event || assigning) return;

    const count = Number(evaluatorCount);

    if (!Number.isInteger(count) || count < 1 || count > 10) {
      setError("Choisissez un nombre entre 1 et 10.");
      return;
    }

    const confirmed = window.confirm(
      `Confirmer l'assignation de ${count} évaluateur(s) par soumission ?`
    );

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
        throw new Error(
          data.message || "Échec de l'assignation automatique."
        );
      }

      setResult(data);
      setSuccess(data.message || "Assignation terminée.");
    } catch (err) {
      console.error("Assignment error:", err);
      setError(err.message || "Une erreur est survenue.");
    } finally {
      setAssigning(false);
    }
  };

  if (loading) {
    return (
      <>
        <Header />
        <main className="max-w-5xl mx-auto p-6">
          <p>Chargement...</p>
        </main>
      </>
    );
  }

  return (
    <>
      <Header />

      <main className="max-w-5xl mx-auto p-6">
        <div className="mb-8">
          <button
            type="button"
            onClick={() =>
              router.push(`/manifestations/${eventId}/comite`)
            }
            className="text-orange-600 hover:underline mb-4"
          >
            ← Retour au comité
          </button>

          <h1 className="text-2xl font-bold text-gray-800">
            Assignation automatique des évaluateurs
          </h1>

          <p className="text-gray-600 mt-2">
            Répartition automatique et équilibrée des soumissions
            entre les évaluateurs du comité scientifique.
          </p>
        </div>

        {event && (
          <section className="bg-white border rounded-xl p-5 mb-6">
            <h2 className="font-semibold text-lg mb-2">
              Manifestation scientifique
            </h2>

            <p className="text-gray-700">
              {event.title || event.name || "Événement"}
            </p>
          </section>
        )}

        <section className="bg-white border rounded-xl p-6">
          <h2 className="font-semibold text-lg mb-5">
            Paramètres d'assignation
          </h2>

          <label
            htmlFor="evaluatorCount"
            className="block font-medium mb-2"
          >
            Nombre d'évaluateurs par soumission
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
            className="w-full max-w-xs border border-gray-300 rounded-lg p-3
                       focus:outline-none focus:ring-2 focus:ring-orange-400"
          />

          <p className="text-sm text-gray-500 mt-2 mb-6">
            Valeur par défaut : 2 évaluateurs.
          </p>

          <div className="bg-orange-50 border border-orange-100 rounded-lg p-4 mb-6">
            <h3 className="font-medium text-orange-800 mb-2">
              Règles appliquées automatiquement
            </h3>

            <ul className="text-sm text-gray-700 space-y-2">
              <li>• Seuls les évaluateurs actifs sont sélectionnés.</li>
              <li>• Les conflits d'intérêts liés à l'affiliation sont exclus.</li>
              <li>• La charge de travail est répartie équitablement.</li>
              <li>• Les évaluateurs déjà affectés ne sont pas dupliqués.</li>
            </ul>
          </div>

          <button
            type="button"
            onClick={handleAssignment}
            disabled={assigning || !event || !user}
            className="bg-orange-500 hover:bg-orange-600 text-white
                       px-6 py-3 rounded-lg font-medium
                       disabled:opacity-50 disabled:cursor-not-allowed"
          >
            {assigning
              ? "Assignation en cours..."
              : "Lancer l'assignation automatique"}
          </button>
        </section>

        {error && (
          <div className="mt-6 p-4 rounded-lg bg-red-50 border border-red-200 text-red-700">
            {error}
          </div>
        )}

        {success && (
          <div className="mt-6 p-4 rounded-lg bg-green-50 border border-green-200 text-green-700">
            {success}
          </div>
        )}

        {result && (
          <section className="mt-6 bg-white border rounded-xl p-6">
            <h2 className="font-semibold text-lg mb-5">
              Résultat de l'assignation
            </h2>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="bg-gray-50 rounded-lg p-4">
                <p className="text-sm text-gray-500">
                  Soumissions assignées
                </p>
                <p className="text-3xl font-bold text-green-700 mt-1">
                  {result.assignedSubmissions ?? 0}
                </p>
              </div>

              <div className="bg-gray-50 rounded-lg p-4">
                <p className="text-sm text-gray-500">
                  Soumissions non assignées
                </p>
                <p className="text-3xl font-bold text-orange-600 mt-1">
                  {result.skippedSubmissions ?? 0}
                </p>
              </div>
            </div>

            {Array.isArray(result.reasons) &&
              result.reasons.length > 0 && (
                <div className="mt-6">
                  <h3 className="font-semibold mb-3">
                    Soumissions nécessitant une intervention
                  </h3>

                  <div className="space-y-3">
                    {result.reasons.map((item) => (
                      <div
                        key={item.submissionId}
                        className="border rounded-lg p-3"
                      >
                        <p className="font-medium text-sm">
                          Submission : {item.submissionId}
                        </p>

                        <p className="text-sm text-gray-600 mt-1">
                          {item.reason}
                        </p>
                      </div>
                    ))}
                  </div>
                </div>
              )}
          </section>
        )}
      </main>
    </>
  );
}
