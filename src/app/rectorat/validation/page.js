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
import useLanguage from "@/lib/useLanguage";

const copy = {
  fr: {
    statusLabels: {
      validation1: "Validée par le Doyen (N2)",
      validation_final: "Validation finale",
      refused: "Refusée par le Rectorat",
      revision: "Révision demandée",
    },
    loading: "Chargement des manifestations...",
    loadError:
      "Impossible de charger les manifestations. Vérifiez les règles Firestore.",
    mustLogin:
      "Vous devez être connecté pour enregistrer une décision du Rectorat.",
    decisionMessages: {
      validation_final:
        "Voulez-vous confirmer la validation finale de cette manifestation ?",
      refused: "Voulez-vous vraiment refuser cette manifestation ?",
      revision: "Voulez-vous demander une révision de cette manifestation ?",
    },
    successMessages: {
      validation_final: "Validation finale effectuée avec succès.",
      refused: "La manifestation a été refusée par le Rectorat.",
      revision:
        "Une demande de révision a été envoyée à l'organisateur.",
    },
    decisionError:
      "Impossible d'enregistrer la décision. Vérifiez les règles Firestore et vos autorisations.",
    areaLabel: "ESPACE RECTORAT — N3",
    pageTitle: "Validation finale des manifestations",
    pageText:
      "Consultez les manifestations validées par le Doyen (N2) et prenez une décision finale concernant leur approbation.",
    statToProcess: "Manifestations à traiter",
    statResults: "Résultats affichés",
    statPending: "En attente de validation finale",
    listTitle: "Manifestations validées par N2",
    shown: (count) => `${count} manifestation(s) à examiner`,
    searchPlaceholder: "Rechercher une manifestation...",
    thEvent: "Manifestation",
    thOrganizer: "Organisateur",
    thDates: "Dates",
    thLocation: "Lieu",
    thStatus: "Statut",
    thActions: "Actions",
    untitled: "Sans titre",
    typeMissing: "Type non renseigné",
    start: "Début :",
    end: "Fin :",
    examine: "Examiner / Décider",
    empty: "Aucune manifestation à traiter",
    emptyHint:
      "Les manifestations apparaîtront ici après leur validation par le Doyen (N2).",
    examineTitle: "Examiner la manifestation",
    status: "Statut :",
    close: "Fermer",
    title: "Titre",
    type: "Type de manifestation",
    organizer: "Organisateur",
    startDate: "Date de début",
    endDate: "Date de fin",
    location: "Lieu",
    budget: "Budget prévisionnel",
    objectives: "Objectifs scientifiques",
    notProvided: "Non renseigné",
    previousValidation: "Validation précédente",
    previousValidationText:
      "Cette manifestation a été validée par le Doyen (N2). Elle attend maintenant la décision finale du Rectorat.",
    decisionTitle: "Décision du Rectorat",
    requestRevision: "Demander une révision",
    refuse: "Refuser",
    processing: "Traitement...",
    finalValidation: "Validation finale",
    footer: `© ${new Date().getFullYear()} UBMA NOVA — Espace Rectorat`,
  },
  en: {
    statusLabels: {
      validation1: "Approved by the Dean (N2)",
      validation_final: "Final validation",
      refused: "Rejected by the Rectorate",
      revision: "Revision requested",
    },
    loading: "Loading events...",
    loadError:
      "Unable to load events. Please check the Firestore rules.",
    mustLogin:
      "You must be signed in to record a Rectorate decision.",
    decisionMessages: {
      validation_final:
        "Do you want to confirm the final validation of this event?",
      refused: "Do you really want to reject this event?",
      revision: "Do you want to request a revision of this event?",
    },
    successMessages: {
      validation_final: "Final validation completed successfully.",
      refused: "The event was rejected by the Rectorate.",
      revision: "A revision request was sent to the organizer.",
    },
    decisionError:
      "Unable to save the decision. Please check the Firestore rules and your permissions.",
    areaLabel: "RECTORATE AREA — N3",
    pageTitle: "Final event validation",
    pageText:
      "Review the events approved by the Dean (N2) and make a final decision on their approval.",
    statToProcess: "Events to process",
    statResults: "Displayed results",
    statPending: "Awaiting final validation",
    listTitle: "Events approved by N2",
    shown: (count) => `${count} event(s) to review`,
    searchPlaceholder: "Search for an event...",
    thEvent: "Event",
    thOrganizer: "Organizer",
    thDates: "Dates",
    thLocation: "Location",
    thStatus: "Status",
    thActions: "Actions",
    untitled: "Untitled",
    typeMissing: "Type not provided",
    start: "Start:",
    end: "End:",
    examine: "Review / Decide",
    empty: "No event to process",
    emptyHint:
      "Events will appear here after their validation by the Dean (N2).",
    examineTitle: "Review the event",
    status: "Status:",
    close: "Close",
    title: "Title",
    type: "Event type",
    organizer: "Organizer",
    startDate: "Start date",
    endDate: "End date",
    location: "Location",
    budget: "Estimated budget",
    objectives: "Scientific objectives",
    notProvided: "Not provided",
    previousValidation: "Previous validation",
    previousValidationText:
      "This event was approved by the Dean (N2). It is now awaiting the final decision of the Rectorate.",
    decisionTitle: "Rectorate decision",
    requestRevision: "Request a revision",
    refuse: "Reject",
    processing: "Processing...",
    finalValidation: "Final validation",
    footer: `© ${new Date().getFullYear()} UBMA NOVA — Rectorate area`,
  },
};

const statusStyles = {
  validation1: "bg-amber-50 text-amber-700",
  validation_final: "bg-emerald-50 text-emerald-700",
  refused: "bg-red-50 text-red-700",
  revision: "bg-purple-50 text-purple-700",
};

export default function ValidationRectorat() {
  const router = useRouter();
  const { language } = useLanguage();
  const t = copy[language === "en" ? "en" : "fr"];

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

          setMessage(t.loadError);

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
    // eslint-disable-next-line react-hooks/exhaustive-deps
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
      setMessage(t.mustLogin);
      return;
    }

    const confirmed = window.confirm(t.decisionMessages[decision]);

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

      setMessage(t.successMessages[decision]);
    } catch (error) {
      console.error("Erreur de décision :", error);

      setMessage(t.decisionError);
    } finally {
      setProcessingId(null);
    }
  };

  if (loading) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-[#F7F6FC]">
        <p className="font-semibold text-[#1E1B4B]">{t.loading}</p>
      </main>
    );
  }

  return (
    <main className="min-h-screen bg-[#F7F6FC]">
      <Header variant="dashboard" onBack={() => router.back()} />

      <div className="mx-auto w-full max-w-[1500px] px-5 py-10 sm:px-8 lg:px-12">

        {/* En-tête */}
        <div className="mb-9">
          <div className="mb-4 inline-flex items-center gap-2 rounded-full bg-[#EAF1FA] px-4 py-2 text-xs font-bold text-[#4F46E5]">
            <span className="h-2 w-2 rounded-full bg-[#0D9488]" />
            {t.areaLabel}
          </div>

          <h1 className="text-3xl font-extrabold text-[#1E1B4B] sm:text-4xl">
            {t.pageTitle}
          </h1>

          <p className="mt-3 max-w-3xl text-sm leading-7 text-gray-500">
            {t.pageText}
          </p>
        </div>

        {/* Statistiques */}
        <div className="mb-8 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          <StatCard title={t.statToProcess} value={events.length} />

          <StatCard title={t.statResults} value={filteredEvents.length} />

          <StatCard title={t.statPending} value={events.length} />
        </div>

        {/* Message */}
        {message && (
          <div className="mb-6 rounded-xl border border-blue-100 bg-white px-5 py-4 text-sm text-[#4F46E5]">
            {message}
          </div>
        )}

        {/* Tableau */}
        <section className="overflow-hidden rounded-2xl border border-gray-100 bg-white shadow-sm">

          <div className="border-b border-gray-100 p-6 sm:p-8">
            <div className="flex flex-col gap-5 lg:flex-row lg:items-center lg:justify-between">
              <div>
                <h2 className="text-xl font-bold text-[#1E1B4B]">
                  {t.listTitle}
                </h2>

                <p className="mt-2 text-sm text-gray-500">
                  {t.shown(filteredEvents.length)}
                </p>
              </div>

              <input
                type="search"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder={t.searchPlaceholder}
                className="w-full rounded-xl border border-gray-200 bg-[#FAFBFD] px-5 py-3.5 text-sm outline-none transition focus:border-[#4F46E5] focus:ring-4 focus:ring-blue-50 lg:max-w-sm"
              />
            </div>
          </div>

          <div className="w-full overflow-x-auto">
            <table className="w-full min-w-[1000px] text-left">
              <thead className="bg-[#F8FAFC]">
                <tr>
                  <th className="px-6 py-5 text-xs font-bold uppercase text-gray-400">
                    {t.thEvent}
                  </th>

                  <th className="px-6 py-5 text-xs font-bold uppercase text-gray-400">
                    {t.thOrganizer}
                  </th>

                  <th className="px-6 py-5 text-xs font-bold uppercase text-gray-400">
                    {t.thDates}
                  </th>

                  <th className="px-6 py-5 text-xs font-bold uppercase text-gray-400">
                    {t.thLocation}
                  </th>

                  <th className="px-6 py-5 text-xs font-bold uppercase text-gray-400">
                    {t.thStatus}
                  </th>

                  <th className="px-6 py-5 text-xs font-bold uppercase text-gray-400">
                    {t.thActions}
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
                      <p className="max-w-[250px] break-words text-sm font-bold text-[#1E1B4B]">
                        {event.title || t.untitled}
                      </p>

                      <p className="mt-2 text-xs text-gray-400">
                        {event.type || t.typeMissing}
                      </p>
                    </td>

                    <td className="px-6 py-6 text-sm text-gray-500">
                      {event.organizer || "—"}
                    </td>

                    <td className="px-6 py-6 text-sm leading-7 text-gray-500">
                      <p>
                        {t.start} {event.startDate || "—"}
                      </p>
                      <p>
                        {t.end} {event.endDate || "—"}
                      </p>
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
                        {t.statusLabels[event.status] || event.status}
                      </span>
                    </td>

                    <td className="px-6 py-6">
                      <button
                        type="button"
                        onClick={() => setSelectedEvent(event)}
                        className="text-sm font-bold text-[#4F46E5] hover:underline"
                      >
                        {t.examine}
                      </button>
                    </td>
                  </tr>
                ))}

                {filteredEvents.length === 0 && (
                  <tr>
                    <td colSpan={6} className="px-6 py-16 text-center">
                      <p className="font-bold text-[#1E1B4B]">
                        {t.empty}
                      </p>

                      <p className="mt-2 text-sm text-gray-400">
                        {t.emptyHint}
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
          <div className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-[#1E1B4B]/50 p-4">

            <div className="my-8 w-full max-w-3xl rounded-2xl bg-white p-6 shadow-xl sm:p-9">

              <div className="mb-7 flex items-start justify-between border-b border-gray-100 pb-6">
                <div>
                  <p className="text-xs font-bold text-[#4F46E5]">
                    {t.areaLabel}
                  </p>

                  <h2 className="mt-2 text-2xl font-extrabold text-[#1E1B4B]">
                    {t.examineTitle}
                  </h2>

                  <p className="mt-2 text-sm text-gray-500">
                    {t.status} {t.statusLabels[selectedEvent.status]}
                  </p>
                </div>

                <button
                  type="button"
                  onClick={() => setSelectedEvent(null)}
                  disabled={!!processingId}
                  aria-label={t.close}
                  className="rounded-xl px-3 py-2 text-2xl text-gray-400 hover:bg-gray-100"
                >
                  ×
                </button>
              </div>

              <div className="space-y-5">

                <Detail label={t.title} value={selectedEvent.title} fallback={t.notProvided} />

                <Detail
                  label={t.type}
                  value={selectedEvent.type}
                  fallback={t.notProvided}
                />

                <Detail
                  label={t.organizer}
                  value={selectedEvent.organizer}
                  fallback={t.notProvided}
                />

                <div className="grid gap-5 sm:grid-cols-2">
                  <Detail
                    label={t.startDate}
                    value={selectedEvent.startDate}
                    fallback={t.notProvided}
                  />

                  <Detail
                    label={t.endDate}
                    value={selectedEvent.endDate}
                    fallback={t.notProvided}
                  />
                </div>

                <Detail
                  label={t.location}
                  value={selectedEvent.location}
                  fallback={t.notProvided}
                />

                <Detail
                  label={t.budget}
                  value={
                    selectedEvent.estimatedBudget != null
                      ? `${selectedEvent.estimatedBudget} DZD`
                      : t.notProvided
                  }
                />

                <Detail
                  label={t.objectives}
                  value={selectedEvent.objectives}
                  fallback={t.notProvided}
                />

                <div className="rounded-xl border border-amber-100 bg-amber-50 p-4">
                  <p className="text-sm font-bold text-amber-700">
                    {t.previousValidation}
                  </p>

                  <p className="mt-1 text-sm text-amber-700">
                    {t.previousValidationText}
                  </p>
                </div>

                {/* Actions N3 */}
                <div className="border-t border-gray-100 pt-6">
                  <p className="mb-4 text-sm font-bold text-[#1E1B4B]">
                    {t.decisionTitle}
                  </p>

                  <div className="flex flex-wrap justify-end gap-3">
                    <Button
                      type="button"
                      variant="outline"
                      onClick={() => setSelectedEvent(null)}
                      disabled={!!processingId}
                    >
                      {t.close}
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
                      {t.requestRevision}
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
                      {t.refuse}
                    </Button>

                    <Button
                      type="button"
                      disabled={!!processingId}
                      onClick={() =>
                        handleDecision(selectedEvent, "validation_final")
                      }
                    >
                      {processingId === selectedEvent.id
                        ? t.processing
                        : t.finalValidation}
                    </Button>
                  </div>
                </div>
              </div>
            </div>
          </div>
        )}

        <footer className="py-10 text-center text-xs text-gray-400">
          {t.footer}
        </footer>
      </div>
    </main>
  );
}

// Carte statistique
function StatCard({ title, value }) {
  return (
    <div className="rounded-2xl border border-gray-100 bg-white p-6 shadow-sm">
      <p className="text-sm font-medium text-gray-500">{title}</p>

      <p className="mt-3 text-3xl font-extrabold text-[#1E1B4B]">
        {value}
      </p>
    </div>
  );
}

// Détail d'une information
function Detail({ label, value, fallback = "—" }) {
  return (
    <div>
      <p className="mb-2 text-xs font-bold uppercase tracking-wide text-gray-400">
        {label}
      </p>

      <div className="whitespace-pre-line break-words rounded-xl border border-gray-100 bg-[#FAFBFD] px-4 py-3 text-sm leading-6 text-[#1E1B4B]">
        {value || fallback}
      </div>
    </div>
  );
}
