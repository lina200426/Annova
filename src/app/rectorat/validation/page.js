
"use client";

import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { onAuthStateChanged } from "firebase/auth";

import {
  collection,
  query,
  where,
  onSnapshot,
  doc,
  updateDoc,
  serverTimestamp,
} from "firebase/firestore";

import { auth, db } from "@/lib/firebase";
import Header from "@/components/layout/Header";
import Button from "@/components/ui/Button";

const statusLabels = {
  validation1: "Validée par le Doyen (N2)",
  validation_final: "Validation finale",
  refused: "Refusée par le Rectorat",
  revision: "Révision demandée",
};

const statusStyles = {
  validation1: "bg-amber-50 text-amber-700",
  validation_final: "bg-emerald-50 text-emerald-700",
  refused: "bg-red-50 text-red-700",
  revision: "bg-purple-50 text-purple-700",
};

export default function ValidationRectorat() {
  const router = useRouter();

  const [user, setUser] = useState(null);
  const [events, setEvents] = useState([]);
  const [loading, setLoading] = useState(true);
  const [message, setMessage] = useState("");

  const [search, setSearch] = useState("");
  const [selectedEvent, setSelectedEvent] = useState(null);
  const [processingId, setProcessingId] = useState(null);

  // Charger uniquement les manifestations validées par N2.
  useEffect(() => {
    let unsubscribeEvents = null;

    const unsubscribeAuth = onAuthStateChanged(auth, (currentUser) => {
      setUser(currentUser);
      setLoading(true);
      setMessage("");

      if (unsubscribeEvents) {
        unsubscribeEvents();
        unsubscribeEvents = null;
      }

      const eventsQuery = query(
        collection(db, "events"),
        where("status", "==", "validation1")
      );

      unsubscribeEvents = onSnapshot(
        eventsQuery,
        (snapshot) => {
          const eventsList = snapshot.docs.map((item) => ({
            id: item.id,
            ...item.data(),
          }));

          eventsList.sort((a, b) => {
            const dateA = a.createdAt?.seconds || 0;
            const dateB = b.createdAt?.seconds || 0;

            return dateB - dateA;
          });

          setEvents(eventsList);
          setLoading(false);
        },
        (error) => {
          console.error("Erreur de chargement :", error);

          setMessage(
            "Impossible de charger les manifestations. Vérifiez les règles Firestore."
          );

          setLoading(false);
        }
      );
    });

    return () => {
      unsubscribeAuth();

      if (unsubscribeEvents) {
        unsubscribeEvents();
      }
    };
  }, []);

  // Recherche.
  const filteredEvents = useMemo(() => {
    const searchText = search.toLowerCase().trim();

    return events.filter((event) => {
      return (
        !searchText ||
        (event.title || "").toLowerCase().includes(searchText) ||
        (event.type || "").toLowerCase().includes(searchText) ||
        (event.location || "").toLowerCase().includes(searchText) ||
        (event.organizer || "").toLowerCase().includes(searchText)
      );
    });
  }, [events, search]);

  // Décision finale du Rectorat (N3).
  const handleDecision = async (event, decision) => {
    if (!event || processingId) return;

    // La consultation peut fonctionner en mode test,
    // mais l'enregistrement d'une décision exige un utilisateur connecté.
    if (!user) {
      setMessage(
        "Vous devez être connecté pour enregistrer une décision du Rectorat."
      );
      return;
    }

    const decisionMessages = {
      validation_final:
        "Voulez-vous confirmer la validation finale de cette manifestation ?",

      refused:
        "Voulez-vous vraiment refuser cette manifestation ?",

      revision:
        "Voulez-vous demander une révision de cette manifestation ?",
    };

    const confirmed = window.confirm(decisionMessages[decision]);

    if (!confirmed) return;

    try {
      setProcessingId(event.id);
      setMessage("");

      await updateDoc(doc(db, "events", event.id), {
        status: decision,
        n3Decision: decision,
        decidedByN3: user.uid,
        n3DecisionAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });

      setSelectedEvent(null);

      const successMessages = {
        validation_final:
          "Validation finale effectuée avec succès.",

        refused:
          "La manifestation a été refusée par le Rectorat.",

        revision:
          "Une demande de révision a été envoyée à l'organisateur.",
      };

      setMessage(successMessages[decision]);
    } catch (error) {
      console.error("Erreur de décision :", error);

      setMessage(
        "Impossible d'enregistrer la décision. Vérifiez les règles Firestore et vos autorisations."
      );
    } finally {
      setProcessingId(null);
    }
  };

  if (loading) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-[#F5F7FA]">
        <p className="font-semibold text-[#142B4A]">
          Chargement des manifestations...
        </p>
      </main>
    );
  }

  return (
    <main className="min-h-screen bg-[#F5F7FA]">
      <Header onBack={() => router.back()} />

      <div className="mx-auto w-full max-w-[1500px] px-5 py-10 sm:px-8 lg:px-12">

        {/* En-tête */}
        <div className="mb-9">
          <div className="mb-4 inline-flex items-center gap-2 rounded-full bg-[#EAF1FA] px-4 py-2 text-xs font-bold text-[#2864A6]">
            <span className="h-2 w-2 rounded-full bg-[#18A999]" />
            ESPACE RECTORAT — N3
          </div>

          <h1 className="text-3xl font-extrabold text-[#142B4A] sm:text-4xl">
            Validation finale des manifestations
          </h1>

          <p className="mt-3 max-w-3xl text-sm leading-7 text-gray-500">
            Consultez les manifestations validées par le Doyen (N2)
            et prenez une décision finale concernant leur approbation.
          </p>
        </div>

        {/* Statistiques */}
        <div className="mb-8 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          <StatCard
            title="Manifestations à traiter"
            value={events.length}
          />

          <StatCard
            title="Résultats affichés"
            value={filteredEvents.length}
          />

          <StatCard
            title="En attente de validation finale"
            value={events.length}
          />
        </div>

        {/* Message */}
        {message && (
          <div className="mb-6 rounded-xl border border-blue-100 bg-white px-5 py-4 text-sm text-[#2864A6]">
            {message}
          </div>
        )}

        {/* Tableau */}
        <section className="overflow-hidden rounded-2xl border border-gray-100 bg-white shadow-sm">

          <div className="border-b border-gray-100 p-6 sm:p-8">
            <div className="flex flex-col gap-5 lg:flex-row lg:items-center lg:justify-between">
              <div>
                <h2 className="text-xl font-bold text-[#142B4A]">
                  Manifestations validées par N2
                </h2>

                <p className="mt-2 text-sm text-gray-500">
                  {filteredEvents.length} manifestation(s) à examiner
                </p>
              </div>

              <input
                type="search"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Rechercher une manifestation..."
                className="w-full rounded-xl border border-gray-200 bg-[#FAFBFD] px-5 py-3.5 text-sm outline-none transition focus:border-[#2864A6] focus:ring-4 focus:ring-blue-50 lg:max-w-sm"
              />
            </div>
          </div>

          <div className="w-full overflow-x-auto">
            <table className="w-full min-w-[1000px] text-left">
              <thead className="bg-[#F8FAFC]">
                <tr>
                  <th className="px-6 py-5 text-xs font-bold uppercase text-gray-400">
                    Manifestation
                  </th>

                  <th className="px-6 py-5 text-xs font-bold uppercase text-gray-400">
                    Organisateur
                  </th>

                  <th className="px-6 py-5 text-xs font-bold uppercase text-gray-400">
                    Dates
                  </th>

                  <th className="px-6 py-5 text-xs font-bold uppercase text-gray-400">
                    Lieu
                  </th>

                  <th className="px-6 py-5 text-xs font-bold uppercase text-gray-400">
                    Statut
                  </th>

                  <th className="px-6 py-5 text-xs font-bold uppercase text-gray-400">
                    Actions
                  </th>
                </tr>
              </thead>

              <tbody className="divide-y divide-gray-100">
                {filteredEvents.map((event) => (
                  <tr
                    key={event.id}
                    className="transition hover:bg-[#FAFBFD]"
                  >
                    <td className="px-6 py-6">
                      <p className="max-w-[250px] break-words text-sm font-bold text-[#142B4A]">
                        {event.title || "Sans titre"}
                      </p>

                      <p className="mt-2 text-xs text-gray-400">
                        {event.type || "Type non renseigné"}
                      </p>
                    </td>

                    <td className="px-6 py-6 text-sm text-gray-500">
                      {event.organizer || "—"}
                    </td>

                    <td className="px-6 py-6 text-sm leading-7 text-gray-500">
                      <p>Début : {event.startDate || "—"}</p>
                      <p>Fin : {event.endDate || "—"}</p>
                    </td>

                    <td className="px-6 py-6 text-sm text-gray-500">
                      {event.location || "—"}
                    </td>

                    <td className="px-6 py-6">
                      <span
                        className={`inline-flex whitespace-nowrap rounded-full px-3 py-2 text-xs font-bold ${
                          statusStyles[event.status] ||
                          "bg-gray-100 text-gray-600"
                        }`}
                      >
                        {statusLabels[event.status] || event.status}
                      </span>
                    </td>

                    <td className="px-6 py-6">
                      <button
                        type="button"
                        onClick={() => setSelectedEvent(event)}
                        className="text-sm font-bold text-[#2864A6] hover:underline"
                      >
                        Examiner / Décider
                      </button>
                    </td>
                  </tr>
                ))}

                {filteredEvents.length === 0 && (
                  <tr>
                    <td colSpan={6} className="px-6 py-16 text-center">
                      <p className="font-bold text-[#142B4A]">
                        Aucune manifestation à traiter
                      </p>

                      <p className="mt-2 text-sm text-gray-400">
                        Les manifestations apparaîtront ici après leur validation
                        par le Doyen (N2).
                      </p>
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </section>

        {/* Fenêtre de décision N3 */}
        {selectedEvent && (
          <div className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-[#142B4A]/50 p-4">

            <div className="my-8 w-full max-w-3xl rounded-2xl bg-white p-6 shadow-xl sm:p-9">

              <div className="mb-7 flex items-start justify-between border-b border-gray-100 pb-6">
                <div>
                  <p className="text-xs font-bold text-[#2864A6]">
                    ESPACE RECTORAT — N3
                  </p>

                  <h2 className="mt-2 text-2xl font-extrabold text-[#142B4A]">
                    Examiner la manifestation
                  </h2>

                  <p className="mt-2 text-sm text-gray-500">
                    Statut : {statusLabels[selectedEvent.status]}
                  </p>
                </div>

                <button
                  type="button"
                  onClick={() => setSelectedEvent(null)}
                  disabled={!!processingId}
                  aria-label="Fermer"
                  className="rounded-xl px-3 py-2 text-2xl text-gray-400 hover:bg-gray-100"
                >
                  ×
                </button>
              </div>

              <div className="space-y-5">

                <Detail
                  label="Titre"
                  value={selectedEvent.title}
                />

                <Detail
                  label="Type de manifestation"
                  value={selectedEvent.type}
                />

                <Detail
                  label="Organisateur"
                  value={selectedEvent.organizer}
                />

                <div className="grid gap-5 sm:grid-cols-2">
                  <Detail
                    label="Date de début"
                    value={selectedEvent.startDate}
                  />

                  <Detail
                    label="Date de fin"
                    value={selectedEvent.endDate}
                  />
                </div>

                <Detail
                  label="Lieu"
                  value={selectedEvent.location}
                />

                <Detail
                  label="Budget prévisionnel"
                  value={
                    selectedEvent.estimatedBudget != null
                      ? `${selectedEvent.estimatedBudget} DZD`
                      : "Non renseigné"
                  }
                />

                <Detail
                  label="Objectifs scientifiques"
                  value={selectedEvent.objectives}
                />

                <div className="rounded-xl border border-amber-100 bg-amber-50 p-4">
                  <p className="text-sm font-bold text-amber-700">
                    Validation précédente
                  </p>

                  <p className="mt-1 text-sm text-amber-700">
                    Cette manifestation a été validée par le Doyen (N2).
                    Elle attend maintenant la décision finale du Rectorat.
                  </p>
                </div>

                {/* Actions N3 */}
                <div className="border-t border-gray-100 pt-6">
                  <p className="mb-4 text-sm font-bold text-[#142B4A]">
                    Décision du Rectorat
                  </p>

                  <div className="flex flex-wrap justify-end gap-3">
                    <Button
                      type="button"
                      variant="outline"
                      onClick={() => setSelectedEvent(null)}
                      disabled={!!processingId}
                    >
                      Fermer
                    </Button>

                    <Button
                      type="button"
                      variant="outline"
                      disabled={!!processingId}
                      onClick={() =>
                        handleDecision(selectedEvent, "revision")
                      }
                      className="border-purple-200 text-purple-700 hover:bg-purple-50"
                    >
                      Demander une révision
                    </Button>

                    <Button
                      type="button"
                      variant="outline"
                      disabled={!!processingId}
                      onClick={() =>
                        handleDecision(selectedEvent, "refused")
                      }
                      className="border-red-200 text-red-600 hover:bg-red-50"
                    >
                      Refuser
                    </Button>

                    <Button
                      type="button"
                      disabled={!!processingId}
                      onClick={() =>
                        handleDecision(selectedEvent, "validation_final")
                      }
                    >
                      {processingId === selectedEvent.id
                        ? "Traitement..."
                        : "Validation finale"}
                    </Button>
                  </div>
                </div>
              </div>
            </div>
          </div>
        )}

        <footer className="py-10 text-center text-xs text-gray-400">
          © {new Date().getFullYear()} ANNOVA — Espace Rectorat
        </footer>
      </div>
    </main>
  );
}

// Carte statistique
function StatCard({ title, value }) {
  return (
    <div className="rounded-2xl border border-gray-100 bg-white p-6 shadow-sm">
      <p className="text-sm font-medium text-gray-500">
        {title}
      </p>

      <p className="mt-3 text-3xl font-extrabold text-[#142B4A]">
        {value}
      </p>
    </div>
  );
}

// Détail d'une information
function Detail({ label, value }) {
  return (
    <div>
      <p className="mb-2 text-xs font-bold uppercase tracking-wide text-gray-400">
        {label}
      </p>

      <div className="whitespace-pre-line break-words rounded-xl border border-gray-100 bg-[#FAFBFD] px-4 py-3 text-sm leading-6 text-[#142B4A]">
        {value || "Non renseigné"}
      </div>
    </div>
  );
}
