"use client";

import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { onAuthStateChanged } from "firebase/auth";

import {
  collection,
  doc,
  getDoc,
  onSnapshot,
  updateDoc,
  serverTimestamp,
} from "firebase/firestore";

import { auth, db } from "@/lib/firebase";

import Header from "@/components/layout/Header";
import Button from "@/components/ui/Button";
import useLanguage from "@/lib/useLanguage";

const copy = {
  fr: {
    loading: "Chargement de l'espace Doyen...",
    filters: {
      all: "Toutes les demandes",
      pending: "En attente N2",
      validated: "Validées N2",
      refused: "Refusées",
      revision: "Révision demandée",
    },
    loadError:
      "Impossible de charger les manifestations. Vérifiez les autorisations Firestore.",
    genericError: "Une erreur est survenue.",
    decisionMessages: {
      validation1: "La manifestation a été validée par N2.",
      refused: "La manifestation a été refusée.",
      revision: "Une révision a été demandée à l'organisateur.",
    },
    confirmationMessages: {
      validation1: "Voulez-vous valider cette manifestation ?",
      refused: "Voulez-vous vraiment refuser cette demande ?",
      revision: "Voulez-vous demander une révision ?",
    },
    decisionError:
      "Impossible de modifier le statut. Vérifiez les autorisations Firestore.",
    accessDeniedTitle: "Accès non autorisé",
    accessDeniedText: "Cette page est réservée au Doyen (N2).",
    backHome: "Retour à l'accueil",
    statuses: {
      pending_n2: "En attente N2",
      validation1: "Validée N2",
      refused: "Refusée",
      revision: "Révision demandée",
    },
    unknown: "Inconnu",
    areaLabel: "ESPACE DOYEN — N2",
    pageTitle: "Validation des manifestations",
    pageText:
      "Consultez les demandes des organisateurs et prenez une décision concernant leur validation.",
    statAll: "Toutes les demandes",
    statPending: "En attente N2",
    statValidated: "Validées N2",
    statRefused: "Refusées",
    listTitle: "Liste des manifestations",
    shown: (count) => `${count} demande(s) affichée(s)`,
    searchPlaceholder: "Rechercher une manifestation...",
    thEvent: "Manifestation",
    thOrganizer: "Organisateur",
    thDates: "Dates",
    thLocation: "Lieu",
    thStatus: "Statut",
    thActions: "Actions",
    untitled: "Sans titre",
    typeMissing: "Type non renseigné",
    notProvided: "Non renseigné",
    start: "Début :",
    end: "Fin :",
    viewDetails: "Voir les détails",
    validate: "Valider",
    requestRevision: "Demander révision",
    refuse: "Refuser",
    empty: "Aucune manifestation trouvée",
    emptyHint: "Modifiez le filtre ou la recherche.",
    detailsEyebrow: "DÉTAILS DE LA MANIFESTATION",
    generalInfo: "Informations générales",
    type: "Type",
    organizer: "Organisateur",
    email: "Email",
    location: "Lieu",
    datesBudget: "Dates et budget",
    startDate: "Date de début",
    endDate: "Date de fin",
    budget: "Budget prévisionnel",
    status: "Statut",
    objectives: "Objectifs scientifiques",
    objectivesMissing: "Non renseignés",
    close: "Fermer",
    footer: `© ${new Date().getFullYear()} UBMA NOVA — Espace Doyen N2`,
  },
  en: {
    loading: "Loading the Dean workspace...",
    filters: {
      all: "All requests",
      pending: "Pending N2",
      validated: "Approved N2",
      refused: "Rejected",
      revision: "Revision requested",
    },
    loadError:
      "Unable to load events. Please check the Firestore permissions.",
    genericError: "Something went wrong.",
    decisionMessages: {
      validation1: "The event was approved by N2.",
      refused: "The event was rejected.",
      revision: "A revision was requested from the organizer.",
    },
    confirmationMessages: {
      validation1: "Do you want to approve this event?",
      refused: "Do you really want to reject this request?",
      revision: "Do you want to request a revision?",
    },
    decisionError:
      "Unable to change the status. Please check the Firestore permissions.",
    accessDeniedTitle: "Unauthorized access",
    accessDeniedText: "This page is reserved for the Dean (N2).",
    backHome: "Back to home",
    statuses: {
      pending_n2: "Pending N2",
      validation1: "Approved N2",
      refused: "Rejected",
      revision: "Revision requested",
    },
    unknown: "Unknown",
    areaLabel: "DEAN AREA — N2",
    pageTitle: "Event validation",
    pageText:
      "Review the organizers' requests and decide on their validation.",
    statAll: "All requests",
    statPending: "Pending N2",
    statValidated: "Approved N2",
    statRefused: "Rejected",
    listTitle: "List of events",
    shown: (count) => `${count} request(s) displayed`,
    searchPlaceholder: "Search for an event...",
    thEvent: "Event",
    thOrganizer: "Organizer",
    thDates: "Dates",
    thLocation: "Location",
    thStatus: "Status",
    thActions: "Actions",
    untitled: "Untitled",
    typeMissing: "Type not provided",
    notProvided: "Not provided",
    start: "Start:",
    end: "End:",
    viewDetails: "View details",
    validate: "Approve",
    requestRevision: "Request revision",
    refuse: "Reject",
    empty: "No event found",
    emptyHint: "Change the filter or the search.",
    detailsEyebrow: "EVENT DETAILS",
    generalInfo: "General information",
    type: "Type",
    organizer: "Organizer",
    email: "Email",
    location: "Location",
    datesBudget: "Dates and budget",
    startDate: "Start date",
    endDate: "End date",
    budget: "Estimated budget",
    status: "Status",
    objectives: "Scientific objectives",
    objectivesMissing: "Not provided",
    close: "Close",
    footer: `© ${new Date().getFullYear()} UBMA NOVA — Dean area N2`,
  },
};

export default function ValidationN2() {
  const router = useRouter();
  const { language } = useLanguage();
  const t = copy[language === "en" ? "en" : "fr"];

  const [user, setUser] = useState(null);
  const [events, setEvents] = useState([]);
  const [loading, setLoading] = useState(true);
  const [updatingId, setUpdatingId] = useState(null);

  const [activeFilter, setActiveFilter] = useState("pending_n2");
  const [search, setSearch] = useState("");

  const [message, setMessage] = useState("");
  const [selectedEvent, setSelectedEvent] = useState(null);

  const [accessDenied, setAccessDenied] = useState(false);

  // Authentification et récupération des manifestations
  useEffect(() => {
    let unsubscribeEvents = null;
    let cancelled = false;

    const unsubscribeAuth = onAuthStateChanged(
      auth,
      async (currentUser) => {
        if (unsubscribeEvents) {
          unsubscribeEvents();
          unsubscribeEvents = null;
        }

        if (!currentUser) {
          router.push("/auth");
          setLoading(false);
          return;
        }

        setUser(currentUser);

        try {
          const userDoc = await getDoc(
            doc(db, "users", currentUser.uid)
          );

          if (cancelled) return;

          if (!userDoc.exists()) {
            setAccessDenied(true);
            setLoading(false);
            return;
          }

          const userData = userDoc.data();

          // MODE TEST TEMPORAIRE
          // À remplacer par la vérification réelle du profil N2.
          const isN2 = true;

          if (!isN2) {
            setAccessDenied(true);
            setLoading(false);
            return;
          }

          setAccessDenied(false);

          // Écoute des manifestations en temps réel
          unsubscribeEvents = onSnapshot(
            collection(db, "events"),
            (snapshot) => {
              if (cancelled) return;

              const eventsList = snapshot.docs.map((item) => ({
                id: item.id,
                ...item.data(),
              }));

              // Exclure les brouillons
              const submittedEvents = eventsList.filter(
                (event) => event.status !== "draft"
              );

              setEvents(submittedEvents);
              setLoading(false);
            },
            (error) => {
              console.error(
                "Erreur de chargement des manifestations :",
                error
              );

              if (!cancelled) {
                setMessage(t.loadError);
                setLoading(false);
              }
            }
          );

        } catch (error) {
          console.error("Erreur :", error);

          if (!cancelled) {
            setMessage(t.genericError);
            setLoading(false);
          }
        }
      }
    );

    return () => {
      cancelled = true;
      unsubscribeAuth();

      if (unsubscribeEvents) {
        unsubscribeEvents();
      }
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [router]);

  // Statistiques
  const statistics = useMemo(() => ({
    total: events.length,

    pending: events.filter(
      (event) => event.status === "pending_n2"
    ).length,

    validated: events.filter(
      (event) => event.status === "validation1"
    ).length,

    refused: events.filter(
      (event) => event.status === "refused"
    ).length,

    revision: events.filter(
      (event) => event.status === "revision"
    ).length,
  }), [events]);

  // Recherche et filtrage
  const filteredEvents = useMemo(() => {
    return events.filter((event) => {
      const matchesStatus =
        activeFilter === "all" ||
        event.status === activeFilter;

      const searchText = search.toLowerCase().trim();

      const matchesSearch =
        !searchText ||
        (event.title || "").toLowerCase().includes(searchText) ||
        (event.organizer || "").toLowerCase().includes(searchText) ||
        (event.type || "").toLowerCase().includes(searchText) ||
        (event.location || "").toLowerCase().includes(searchText);

      return matchesStatus && matchesSearch;
    });
  }, [events, activeFilter, search]);

  // Modifier le statut d'une manifestation
  const handleDecision = async (event, newStatus) => {
    if (!user || updatingId) return;

    if (!window.confirm(t.confirmationMessages[newStatus])) {
      return;
    }

    try {
      setUpdatingId(event.id);
      setMessage("");

      await updateDoc(doc(db, "events", event.id), {
        status: newStatus,
        n2Decision: newStatus,
        validatedByN2: user.uid,
        n2DecisionAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });

      setMessage(t.decisionMessages[newStatus]);
      setSelectedEvent(null);

    } catch (error) {
      console.error("Erreur de validation :", error);

      setMessage(t.decisionError);

    } finally {
      setUpdatingId(null);
    }
  };

  // Chargement
  if (loading) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-[#F7F6FC]">
        <p className="font-semibold text-[#1E1B4B]">{t.loading}</p>
      </main>
    );
  }

  // Accès refusé
  if (accessDenied) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-[#F7F6FC] p-6">
        <div className="w-full max-w-md rounded-2xl bg-white p-10 text-center shadow-sm">
          <h1 className="text-xl font-bold text-[#1E1B4B]">
            {t.accessDeniedTitle}
          </h1>

          <p className="mt-3 text-sm leading-6 text-gray-500">
            {t.accessDeniedText}
          </p>

          <Button
            onClick={() => router.push("/")}
            className="mt-6"
          >
            {t.backHome}
          </Button>
        </div>
      </main>
    );
  }

  // Style du statut
  const getStatusStyle = (status) => {
    const styles = {
      pending_n2: "bg-amber-50 text-amber-700",
      validation1: "bg-emerald-50 text-emerald-700",
      refused: "bg-red-50 text-red-700",
      revision: "bg-purple-50 text-purple-700",
    };

    return styles[status] || "bg-gray-100 text-gray-600";
  };

  // Nom du statut
  const getStatusLabel = (status) => {
    return t.statuses[status] || status || t.unknown;
  };

  const filterOptions = [
    { label: t.filters.all, value: "all" },
    { label: t.filters.pending, value: "pending_n2" },
    { label: t.filters.validated, value: "validation1" },
    { label: t.filters.refused, value: "refused" },
    { label: t.filters.revision, value: "revision" },
  ];

  return (
    <main className="min-h-screen w-full bg-[#F7F6FC]">

      <Header variant="dashboard" onBack={() => router.back()} />

      <div className="w-full px-5 py-10 sm:px-8 lg:px-12">

        {/* En-tête */}
        <div className="mb-9">
          <div className="mb-4 inline-flex items-center gap-2 rounded-full bg-[#EAF1FA] px-4 py-2 text-xs font-bold text-[#4F46E5]">
            <span className="h-2 w-2 rounded-full bg-[#0D9488]" />
            {t.areaLabel}
          </div>

          <h1 className="text-3xl font-extrabold text-[#1E1B4B] sm:text-4xl">
            {t.pageTitle}
          </h1>

          <p className="mt-3 text-sm leading-7 text-gray-500">
            {t.pageText}
          </p>
        </div>

        {/* Statistiques */}
        <div className="mb-8 grid grid-cols-1 gap-5 sm:grid-cols-2 xl:grid-cols-4">
          <StatCard
            title={t.statAll}
            value={statistics.total}
            color="blue"
          />

          <StatCard
            title={t.statPending}
            value={statistics.pending}
            color="orange"
          />

          <StatCard
            title={t.statValidated}
            value={statistics.validated}
            color="green"
          />

          <StatCard
            title={t.statRefused}
            value={statistics.refused}
            color="red"
          />
        </div>

        {/* Message */}
        {message && (
          <div className="mb-6 rounded-xl border border-blue-100 bg-white px-5 py-4 text-sm text-[#4F46E5]">
            {message}
          </div>
        )}

        {/* Section principale */}
        <section className="w-full overflow-hidden rounded-2xl border border-gray-100 bg-white shadow-sm">

          {/* Recherche et filtres */}
          <div className="border-b border-gray-100 p-6 lg:p-8">

            <div className="flex flex-col gap-5 xl:flex-row xl:items-center xl:justify-between">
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
                className="w-full rounded-xl border border-gray-200 bg-[#FAFBFD] px-5 py-3.5 text-sm outline-none transition focus:border-[#4F46E5] focus:ring-4 focus:ring-blue-50 xl:max-w-md"
              />
            </div>

            <div className="mt-7 flex flex-wrap gap-3">
              {filterOptions.map((filter) => (
                <button
                  key={filter.value}
                  type="button"
                  onClick={() => setActiveFilter(filter.value)}
                  className={`rounded-xl px-5 py-3 text-sm font-bold transition ${
                    activeFilter === filter.value
                      ? "bg-[#4F46E5] text-white shadow-sm"
                      : "bg-[#F7F6FC] text-gray-500 hover:bg-blue-50 hover:text-[#4F46E5]"
                  }`}
                >
                  {filter.label}
                </button>
              ))}
            </div>
          </div>

          {/* Tableau */}
          <div className="w-full overflow-x-auto">
            <table className="w-full min-w-[1100px] table-auto text-left">

              <thead className="bg-[#F8FAFC]">
                <tr>
                  <th className="w-[22%] px-7 py-5 text-xs font-bold uppercase tracking-wide text-gray-400">
                    {t.thEvent}
                  </th>

                  <th className="w-[18%] px-7 py-5 text-xs font-bold uppercase tracking-wide text-gray-400">
                    {t.thOrganizer}
                  </th>

                  <th className="w-[16%] px-7 py-5 text-xs font-bold uppercase tracking-wide text-gray-400">
                    {t.thDates}
                  </th>

                  <th className="w-[15%] px-7 py-5 text-xs font-bold uppercase tracking-wide text-gray-400">
                    {t.thLocation}
                  </th>

                  <th className="w-[14%] px-7 py-5 text-xs font-bold uppercase tracking-wide text-gray-400">
                    {t.thStatus}
                  </th>

                  <th className="w-[15%] px-7 py-5 text-xs font-bold uppercase tracking-wide text-gray-400">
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

                    <td className="px-7 py-6">
                      <p className="break-words text-sm font-bold leading-6 text-[#1E1B4B]">
                        {event.title || t.untitled}
                      </p>

                      <p className="mt-2 text-xs text-gray-400">
                        {event.type || t.typeMissing}
                      </p>
                    </td>

                    <td className="px-7 py-6">
                      <p className="break-words text-sm font-semibold text-[#1E1B4B]">
                        {event.organizer || t.notProvided}
                      </p>

                      <p className="mt-2 break-all text-xs text-gray-400">
                        {event.organizerEmail || ""}
                      </p>
                    </td>

                    <td className="px-7 py-6 text-sm leading-7 text-gray-500">
                      <p>
                        <span className="font-semibold text-[#1E1B4B]">
                          {t.start}
                        </span>{" "}
                        {event.startDate || "—"}
                      </p>

                      <p>
                        <span className="font-semibold text-[#1E1B4B]">
                          {t.end}
                        </span>{" "}
                        {event.endDate || "—"}
                      </p>
                    </td>

                    <td className="px-7 py-6">
                      <p className="break-words text-sm text-gray-500">
                        {event.location || "—"}
                      </p>
                    </td>

                    <td className="px-7 py-6">
                      <span
                        className={`inline-flex whitespace-nowrap rounded-full px-3 py-2 text-xs font-bold ${getStatusStyle(event.status)}`}
                      >
                        {getStatusLabel(event.status)}
                      </span>
                    </td>

                    <td className="px-7 py-6">
                      <div className="flex min-w-[125px] flex-col items-start gap-3">

                        <button
                          type="button"
                          onClick={() => setSelectedEvent(event)}
                          className="text-sm font-bold text-[#4F46E5] hover:underline"
                        >
                          {t.viewDetails}
                        </button>

                        {event.status === "pending_n2" && (
                          <>
                            <button
                              type="button"
                              disabled={updatingId === event.id}
                              onClick={() =>
                                handleDecision(event, "validation1")
                              }
                              className="text-sm font-bold text-emerald-600 hover:underline disabled:opacity-50"
                            >
                              {t.validate}
                            </button>

                            <button
                              type="button"
                              disabled={updatingId === event.id}
                              onClick={() =>
                                handleDecision(event, "revision")
                              }
                              className="text-sm font-bold text-purple-600 hover:underline disabled:opacity-50"
                            >
                              {t.requestRevision}
                            </button>

                            <button
                              type="button"
                              disabled={updatingId === event.id}
                              onClick={() =>
                                handleDecision(event, "refused")
                              }
                              className="text-sm font-bold text-red-600 hover:underline disabled:opacity-50"
                            >
                              {t.refuse}
                            </button>
                          </>
                        )}

                      </div>
                    </td>
                  </tr>
                ))}

                {filteredEvents.length === 0 && (
                  <tr>
                    <td colSpan={6} className="px-6 py-20 text-center">
                      <p className="text-base font-bold text-[#1E1B4B]">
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

        {/* Fenêtre des détails */}
        {selectedEvent && (
          <div className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-[#1E1B4B]/50 p-4">

            <div className="my-8 w-full max-w-3xl rounded-2xl bg-white p-6 shadow-xl sm:p-9">

              <div className="mb-8 flex items-start justify-between border-b border-gray-100 pb-6">
                <div>
                  <p className="text-xs font-bold tracking-wide text-[#4F46E5]">
                    {t.detailsEyebrow}
                  </p>

                  <h2 className="mt-3 text-2xl font-extrabold text-[#1E1B4B]">
                    {selectedEvent.title || t.untitled}
                  </h2>
                </div>

                <button
                  type="button"
                  onClick={() => setSelectedEvent(null)}
                  className="rounded-xl px-3 py-2 text-2xl text-gray-400 hover:bg-gray-100"
                >
                  ×
                </button>
              </div>

              {/* Informations générales */}
              <div className="mb-7">
                <h3 className="mb-5 text-base font-bold text-[#1E1B4B]">
                  {t.generalInfo}
                </h3>

                <div className="grid gap-6 sm:grid-cols-2">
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
                  <Detail
                    label={t.email}
                    value={selectedEvent.organizerEmail}
                    fallback={t.notProvided}
                  />
                  <Detail
                    label={t.location}
                    value={selectedEvent.location}
                    fallback={t.notProvided}
                  />
                </div>
              </div>

              <div className="my-7 border-t border-gray-100" />

              {/* Dates et budget */}
              <div className="mb-7">
                <h3 className="mb-5 text-base font-bold text-[#1E1B4B]">
                  {t.datesBudget}
                </h3>

                <div className="grid gap-6 sm:grid-cols-2">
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

                  <Detail
                    label={t.budget}
                    value={
                      selectedEvent.estimatedBudget != null
                        ? `${selectedEvent.estimatedBudget} DZD`
                        : t.notProvided
                    }
                  />

                  <Detail
                    label={t.status}
                    value={getStatusLabel(selectedEvent.status)}
                  />
                </div>
              </div>

              <div className="my-7 border-t border-gray-100" />

              {/* Objectifs scientifiques */}
              <div>
                <h3 className="mb-4 text-base font-bold text-[#1E1B4B]">
                  {t.objectives}
                </h3>

                <div className="rounded-xl bg-[#F7F6FC] p-5">
                  <p className="whitespace-pre-wrap text-sm leading-7 text-gray-600">
                    {selectedEvent.objectives || t.objectivesMissing}
                  </p>
                </div>
              </div>

              <div className="mt-8 flex justify-end">
                <Button
                  variant="outline"
                  onClick={() => setSelectedEvent(null)}
                >
                  {t.close}
                </Button>
              </div>

            </div>
          </div>
        )}

        {/* Footer */}
        <footer className="py-10 text-center text-xs text-gray-400">
          {t.footer}
        </footer>

      </div>
    </main>
  );
}

// Carte statistique
function StatCard({ title, value, color }) {
  const colors = {
    blue: "border-blue-100",
    orange: "border-amber-100",
    green: "border-emerald-100",
    red: "border-red-100",
  };

  return (
    <div
      className={`rounded-2xl border ${colors[color]} bg-white p-6 shadow-sm`}
    >
      <p className="text-sm font-medium text-gray-500">{title}</p>

      <p className="mt-3 text-3xl font-extrabold text-[#1E1B4B]">
        {value}
      </p>
    </div>
  );
}

// Affichage d'une information
function Detail({ label, value, fallback = "—" }) {
  return (
    <div className="min-w-0">
      <p className="text-xs font-semibold text-gray-400">
        {label}
      </p>

      <p className="mt-2 break-words text-sm font-semibold text-[#1E1B4B]">
        {value || fallback}
      </p>
    </div>
  );
}
