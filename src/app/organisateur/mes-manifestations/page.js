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

const initialForm = {
  type: "",
  title: "",
  startDate: "",
  endDate: "",
  location: "",
  objectives: "",
  estimatedBudget: "",
};

const copy = {
  fr: {
    loading: "Chargement des manifestations...",
    loadError:
      "Impossible de charger les manifestations. Vérifiez les règles Firestore.",
    statuses: {
      draft: "Brouillon",
      pending_n2: "En attente N2",
      validation1: "Validée N2",
      refused: "Refusée",
      revision: "Révision demandée",
    },
    filters: {
      all: "Toutes",
      draft: "Brouillons",
      validation1: "Validées",
      revision: "Révision demandée",
      refused: "Refusées",
    },
    required: "Veuillez remplir tous les champs obligatoires.",
    titleShort: "Le titre doit contenir au moins 5 caractères.",
    dateOrder: "La date de fin doit être après la date de début.",
    invalidBudget: "Veuillez saisir un budget valide.",
    resubmitted:
      "Modifications enregistrées. Votre manifestation a été renvoyée au Doyen (N2).",
    saved: "Votre brouillon a été modifié avec succès.",
    saveError:
      "Impossible d'enregistrer les modifications. Vérifiez les règles Firestore.",
    organizer: "ESPACE ORGANISATEUR",
    pageTitle: "Mes manifestations",
    pageText:
      "Consultez vos manifestations, suivez leur statut et modifiez celles pour lesquelles une révision a été demandée.",
    newEvent: "+ Nouvelle manifestation",
    statTotal: "Toutes mes manifestations",
    statPending: "En attente N2",
    statValidated: "Validées N2",
    statRevision: "Révision demandée",
    listTitle: "Liste de mes manifestations",
    shown: (count) => `${count} manifestation(s) affichée(s)`,
    searchPlaceholder: "Rechercher une manifestation...",
    thEvent: "Manifestation",
    thDates: "Dates",
    thLocation: "Lieu",
    thStatus: "Statut",
    thActions: "Actions",
    untitled: "Sans titre",
    typeMissing: "Type non renseigné",
    start: "Début :",
    end: "Fin :",
    viewEdit: "Voir / Modifier",
    revisionRequested: "Modification demandée",
    readOnly: "Consultation uniquement",
    validating: "En cours de validation",
    empty: "Aucune manifestation trouvée",
    emptyHint:
      "Essayez un autre filtre ou créez une nouvelle manifestation.",
    editEvent: "Modifier la manifestation",
    eventDetails: "Détails de la manifestation",
    status: "Statut :",
    revisionByDean: "Révision demandée par le Doyen (N2)",
    revisionText:
      "Vous pouvez modifier les informations de votre manifestation puis renvoyer la demande pour une nouvelle validation.",
    draftText:
      "Vous pouvez continuer à compléter votre brouillon.",
    eventType: "Type de manifestation",
    chooseType: "Choisir un type",
    types: {
      national: "Conférence nationale",
      international: "Conférence internationale",
      studyDay: "Journée d'étude",
      workshop: "Workshop",
      seminar: "Séminaire",
    },
    eventTitle: "Titre de la manifestation",
    startDate: "Date de début",
    endDate: "Date de fin",
    location: "Lieu",
    budget: "Budget prévisionnel (DZD)",
    objectives: "Objectifs scientifiques",
    close: "Fermer",
    saving: "Enregistrement...",
    saveResend: "Enregistrer et renvoyer à N2",
    saveDraft: "Enregistrer le brouillon",
    footer: `© ${new Date().getFullYear()} UBMA NOVA — Espace Organisateur`,
  },
  en: {
    loading: "Loading events...",
    loadError:
      "Unable to load events. Please check the Firestore rules.",
    statuses: {
      draft: "Draft",
      pending_n2: "Pending N2",
      validation1: "Approved N2",
      refused: "Rejected",
      revision: "Revision requested",
    },
    filters: {
      all: "All",
      draft: "Drafts",
      validation1: "Approved",
      revision: "Revision requested",
      refused: "Rejected",
    },
    required: "Please fill in all required fields.",
    titleShort: "The title must contain at least 5 characters.",
    dateOrder: "The end date must be after the start date.",
    invalidBudget: "Please enter a valid budget.",
    resubmitted:
      "Changes saved. Your event has been sent back to the Dean (N2).",
    saved: "Your draft was updated successfully.",
    saveError:
      "Unable to save your changes. Please check the Firestore rules.",
    organizer: "ORGANIZER AREA",
    pageTitle: "My events",
    pageText:
      "Review your events, track their status and edit the ones for which a revision was requested.",
    newEvent: "+ New event",
    statTotal: "All my events",
    statPending: "Pending N2",
    statValidated: "Approved N2",
    statRevision: "Revision requested",
    listTitle: "List of my events",
    shown: (count) => `${count} event(s) displayed`,
    searchPlaceholder: "Search for an event...",
    thEvent: "Event",
    thDates: "Dates",
    thLocation: "Location",
    thStatus: "Status",
    thActions: "Actions",
    untitled: "Untitled",
    typeMissing: "Type not provided",
    start: "Start:",
    end: "End:",
    viewEdit: "View / Edit",
    revisionRequested: "Changes requested",
    readOnly: "Read only",
    validating: "Under review",
    empty: "No event found",
    emptyHint: "Try another filter or create a new event.",
    editEvent: "Edit event",
    eventDetails: "Event details",
    status: "Status:",
    revisionByDean: "Revision requested by the Dean (N2)",
    revisionText:
      "You can edit your event information and resubmit the request for a new validation.",
    draftText: "You can continue completing your draft.",
    eventType: "Event type",
    chooseType: "Choose a type",
    types: {
      national: "National conference",
      international: "International conference",
      studyDay: "Study day",
      workshop: "Workshop",
      seminar: "Seminar",
    },
    eventTitle: "Event title",
    startDate: "Start date",
    endDate: "End date",
    location: "Location",
    budget: "Estimated budget (DZD)",
    objectives: "Scientific objectives",
    close: "Close",
    saving: "Saving...",
    saveResend: "Save and resend to N2",
    saveDraft: "Save draft",
    footer: `© ${new Date().getFullYear()} UBMA NOVA — Organizer area`,
  },
};

const statusStyles = {
  draft: "bg-gray-100 text-gray-600",
  pending_n2: "bg-amber-50 text-amber-700",
  validation1: "bg-emerald-50 text-emerald-700",
  refused: "bg-red-50 text-red-700",
  revision: "bg-purple-50 text-purple-700",
};

export default function MesManifestations() {
  const router = useRouter();
  const { language } = useLanguage();
  const t = copy[language === "en" ? "en" : "fr"];

  const [user, setUser] = useState(null);
  const [events, setEvents] = useState([]);
  const [loading, setLoading] = useState(true);
  const [message, setMessage] = useState("");

  const [search, setSearch] = useState("");
  const [activeFilter, setActiveFilter] = useState("all");

  const [selectedEvent, setSelectedEvent] = useState(null);
  const [form, setForm] = useState(initialForm);
  const [saving, setSaving] = useState(false);

  // MODE TEST : accès temporaire sans authentification obligatoire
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

      // Si utilisateur connecté : afficher ses manifestations.
      // Sinon : afficher toutes les manifestations pour le test.
      const eventsQuery = currentUser
        ? query(
            collection(db, "events"),
            where("createdBy", "==", currentUser.uid)
          )
        : collection(db, "events");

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

  // Statistiques
  const statistics = useMemo(
    () => ({
      total: events.length,
      drafts: events.filter((e) => e.status === "draft").length,
      pending: events.filter((e) => e.status === "pending_n2").length,
      validated: events.filter((e) => e.status === "validation1").length,
      revision: events.filter((e) => e.status === "revision").length,
      refused: events.filter((e) => e.status === "refused").length,
    }),
    [events]
  );

  // Recherche et filtres
  const filteredEvents = useMemo(() => {
    return events.filter((event) => {
      const matchesStatus =
        activeFilter === "all" || event.status === activeFilter;

      const searchText = search.toLowerCase().trim();

      const matchesSearch =
        !searchText ||
        (event.title || "").toLowerCase().includes(searchText) ||
        (event.type || "").toLowerCase().includes(searchText) ||
        (event.location || "").toLowerCase().includes(searchText);

      return matchesStatus && matchesSearch;
    });
  }, [events, activeFilter, search]);

  const filterOptions = [
    { label: t.filters.all, value: "all" },
    { label: t.filters.draft, value: "draft" },
    { label: t.filters.validation1, value: "validation1" },
    { label: t.filters.revision, value: "revision" },
    { label: t.filters.refused, value: "refused" },
  ];

  // Ouvrir le formulaire
  const handleEdit = (event) => {
    setSelectedEvent(event);

    setForm({
      type: event.type || "",
      title: event.title || "",
      startDate: event.startDate || "",
      endDate: event.endDate || "",
      location: event.location || "",
      objectives: event.objectives || "",
      estimatedBudget:
        event.estimatedBudget != null
          ? String(event.estimatedBudget)
          : "",
    });

    setMessage("");
  };

  // Modifier les champs
  const handleChange = (e) => {
    const { name, value } = e.target;

    setForm((previous) => ({
      ...previous,
      [name]: value,
    }));
  };

  // Enregistrer les modifications
  const handleSave = async (e) => {
    e.preventDefault();

    // Pas de vérification obligatoire de user en mode test.
    if (!selectedEvent || saving) return;

    if (
      !form.type ||
      !form.title.trim() ||
      !form.startDate ||
      !form.endDate ||
      !form.location.trim() ||
      !form.objectives.trim()
    ) {
      setMessage(t.required);
      return;
    }

    if (form.title.trim().length < 5) {
      setMessage(t.titleShort);
      return;
    }

    if (form.endDate < form.startDate) {
      setMessage(t.dateOrder);
      return;
    }

    const budget =
      form.estimatedBudget.trim() === ""
        ? null
        : Number(form.estimatedBudget);

    if (
      budget !== null &&
      (!Number.isFinite(budget) || budget < 0)
    ) {
      setMessage(t.invalidBudget);
      return;
    }

    try {
      setSaving(true);
      setMessage("");

      // Une révision renvoyée à N2 après modification.
      const isRevision = selectedEvent.status === "revision";

      const newStatus = isRevision
        ? "pending_n2"
        : selectedEvent.status;

      await updateDoc(doc(db, "events", selectedEvent.id), {
        type: form.type,
        title: form.title.trim(),
        startDate: form.startDate,
        endDate: form.endDate,
        location: form.location.trim(),
        objectives: form.objectives.trim(),
        estimatedBudget: budget,
        status: newStatus,
        updatedAt: serverTimestamp(),

        ...(isRevision
          ? { resubmittedAt: serverTimestamp() }
          : {}),
      });

      setSelectedEvent(null);
      setForm(initialForm);

      setMessage(isRevision ? t.resubmitted : t.saved);
    } catch (error) {
      console.error("Erreur de modification :", error);

      setMessage(t.saveError);
    } finally {
      setSaving(false);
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

  return (
    <main className="min-h-screen bg-[#F7F6FC]">
      <Header variant="dashboard" onBack={() => router.back()} />

      <div className="mx-auto w-full max-w-[1400px] px-5 py-10 sm:px-8 lg:px-12">

        {/* En-tête */}
        <div className="mb-9">
          <div className="mb-4 inline-flex items-center gap-2 rounded-full bg-[#EAF1FA] px-4 py-2 text-xs font-bold text-[#4F46E5]">
            <span className="h-2 w-2 rounded-full bg-[#0D9488]" />
            {t.organizer}
          </div>

          <h1 className="text-3xl font-extrabold text-[#1E1B4B] sm:text-4xl">
            {t.pageTitle}
          </h1>

          <p className="mt-3 max-w-2xl text-sm leading-7 text-gray-500">
            {t.pageText}
          </p>

          <div className="mt-6">
            <Button onClick={() => router.push("/organisateur/creation")}>
              {t.newEvent}
            </Button>
          </div>
        </div>

        {/* Statistiques */}
        <div className="mb-8 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <StatCard title={t.statTotal} value={statistics.total} />
          <StatCard title={t.statPending} value={statistics.pending} />
          <StatCard title={t.statValidated} value={statistics.validated} />
          <StatCard title={t.statRevision} value={statistics.revision} />
        </div>

        {/* Message */}
        {message && (
          <div className="mb-6 rounded-xl border border-blue-100 bg-white px-5 py-4 text-sm text-[#4F46E5]">
            {message}
          </div>
        )}

        {/* Liste */}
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

            {/* Filtres */}
            <div className="mt-7 flex flex-wrap gap-2">
              {filterOptions.map((filter) => (
                <button
                  key={filter.value}
                  type="button"
                  onClick={() => setActiveFilter(filter.value)}
                  className={`rounded-xl px-4 py-3 text-xs font-bold transition ${
                    activeFilter === filter.value
                      ? "bg-[#4F46E5] text-white"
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
            <table className="w-full min-w-[900px] text-left">
              <thead className="bg-[#F8FAFC]">
                <tr>
                  <th className="px-6 py-5 text-xs font-bold uppercase text-gray-400">
                    {t.thEvent}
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
                        {t.statuses[event.status] || event.status}
                      </span>
                    </td>

                    <td className="px-6 py-6">
                      <div className="flex flex-col items-start gap-3">
                        <button
                          type="button"
                          onClick={() => handleEdit(event)}
                          className="text-sm font-bold text-[#4F46E5] hover:underline"
                        >
                          {t.viewEdit}
                        </button>

                        {event.status === "revision" && (
                          <span className="text-xs font-semibold text-purple-600">
                            {t.revisionRequested}
                          </span>
                        )}

                        {(event.status === "validation1" ||
                          event.status === "refused") && (
                          <span className="text-xs text-gray-400">
                            {t.readOnly}
                          </span>
                        )}

                        {event.status === "pending_n2" && (
                          <span className="text-xs text-amber-600">
                            {t.validating}
                          </span>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}

                {filteredEvents.length === 0 && (
                  <tr>
                    <td colSpan={5} className="px-6 py-16 text-center">
                      <p className="font-bold text-[#1E1B4B]">{t.empty}</p>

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

        {/* Fenêtre de détails et modification */}
        {selectedEvent && (
          <div className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-[#1E1B4B]/50 p-4">

            <div className="my-8 w-full max-w-3xl rounded-2xl bg-white p-6 shadow-xl sm:p-9">

              <div className="mb-7 flex items-start justify-between border-b border-gray-100 pb-6">
                <div>
                  <p className="text-xs font-bold text-[#4F46E5]">
                    {t.organizer}
                  </p>

                  <h2 className="mt-2 text-2xl font-extrabold text-[#1E1B4B]">
                    {["revision", "draft"].includes(selectedEvent.status)
                      ? t.editEvent
                      : t.eventDetails}
                  </h2>

                  <p className="mt-2 text-sm text-gray-500">
                    {t.status} {t.statuses[selectedEvent.status]}
                  </p>
                </div>

                <button
                  type="button"
                  onClick={() => setSelectedEvent(null)}
                  className="rounded-xl px-3 py-2 text-2xl text-gray-400 hover:bg-gray-100"
                >
                  ×
                </button>
              </div>

              {selectedEvent.status === "revision" && (
                <div className="mb-6 rounded-xl border border-purple-100 bg-purple-50 p-4">
                  <p className="text-sm font-bold text-purple-700">
                    {t.revisionByDean}
                  </p>

                  <p className="mt-1 text-xs leading-6 text-purple-600">
                    {t.revisionText}
                  </p>
                </div>
              )}

              {selectedEvent.status === "draft" && (
                <div className="mb-6 rounded-xl bg-gray-50 p-4 text-sm text-gray-600">
                  {t.draftText}
                </div>
              )}

              <form onSubmit={handleSave} className="space-y-5">

                <div>
                  <label className="mb-2 block text-sm font-semibold text-[#1E1B4B]">
                    {t.eventType}
                  </label>

                  <select
                    name="type"
                    value={form.type}
                    onChange={handleChange}
                    disabled={!["revision", "draft"].includes(selectedEvent.status)}
                    className="w-full rounded-xl border border-gray-200 bg-white px-4 py-3 text-sm outline-none focus:border-[#4F46E5] disabled:bg-gray-100"
                  >
                    <option value="">{t.chooseType}</option>
                    <option value="Conférence nationale">
                      {t.types.national}
                    </option>
                    <option value="Conférence internationale">
                      {t.types.international}
                    </option>
                    <option value="Journée d'étude">
                      {t.types.studyDay}
                    </option>
                    <option value="Workshop">{t.types.workshop}</option>
                    <option value="Séminaire">{t.types.seminar}</option>
                  </select>
                </div>

                <div>
                  <label className="mb-2 block text-sm font-semibold text-[#1E1B4B]">
                    {t.eventTitle}
                  </label>

                  <input
                    name="title"
                    value={form.title}
                    onChange={handleChange}
                    disabled={!["revision", "draft"].includes(selectedEvent.status)}
                    className="w-full rounded-xl border border-gray-200 px-4 py-3 text-sm outline-none focus:border-[#4F46E5] disabled:bg-gray-100"
                  />
                </div>

                <div className="grid gap-5 sm:grid-cols-2">
                  <div>
                    <label className="mb-2 block text-sm font-semibold text-[#1E1B4B]">
                      {t.startDate}
                    </label>

                    <input
                      type="date"
                      name="startDate"
                      value={form.startDate}
                      onChange={handleChange}
                      disabled={!["revision", "draft"].includes(selectedEvent.status)}
                      className="w-full rounded-xl border border-gray-200 px-4 py-3 text-sm outline-none focus:border-[#4F46E5] disabled:bg-gray-100"
                    />
                  </div>

                  <div>
                    <label className="mb-2 block text-sm font-semibold text-[#1E1B4B]">
                      {t.endDate}
                    </label>

                    <input
                      type="date"
                      name="endDate"
                      value={form.endDate}
                      onChange={handleChange}
                      disabled={!["revision", "draft"].includes(selectedEvent.status)}
                      className="w-full rounded-xl border border-gray-200 px-4 py-3 text-sm outline-none focus:border-[#4F46E5] disabled:bg-gray-100"
                    />
                  </div>
                </div>

                <div>
                  <label className="mb-2 block text-sm font-semibold text-[#1E1B4B]">
                    {t.location}
                  </label>

                  <input
                    name="location"
                    value={form.location}
                    onChange={handleChange}
                    disabled={!["revision", "draft"].includes(selectedEvent.status)}
                    className="w-full rounded-xl border border-gray-200 px-4 py-3 text-sm outline-none focus:border-[#4F46E5] disabled:bg-gray-100"
                  />
                </div>

                <div>
                  <label className="mb-2 block text-sm font-semibold text-[#1E1B4B]">
                    {t.budget}
                  </label>

                  <input
                    type="number"
                    min="0"
                    name="estimatedBudget"
                    value={form.estimatedBudget}
                    onChange={handleChange}
                    disabled={!["revision", "draft"].includes(selectedEvent.status)}
                    className="w-full rounded-xl border border-gray-200 px-4 py-3 text-sm outline-none focus:border-[#4F46E5] disabled:bg-gray-100"
                  />
                </div>

                <div>
                  <label className="mb-2 block text-sm font-semibold text-[#1E1B4B]">
                    {t.objectives}
                  </label>

                  <textarea
                    name="objectives"
                    rows={5}
                    value={form.objectives}
                    onChange={handleChange}
                    disabled={!["revision", "draft"].includes(selectedEvent.status)}
                    className="w-full resize-y rounded-xl border border-gray-200 px-4 py-3 text-sm leading-6 outline-none focus:border-[#4F46E5] disabled:bg-gray-100"
                  />
                </div>

                <div className="flex flex-wrap justify-end gap-3 border-t border-gray-100 pt-6">
                  <Button
                    type="button"
                    variant="outline"
                    onClick={() => setSelectedEvent(null)}
                  >
                    {t.close}
                  </Button>

                  {["revision", "draft"].includes(selectedEvent.status) && (
                    <Button type="submit" disabled={saving}>
                      {saving
                        ? t.saving
                        : selectedEvent.status === "revision"
                          ? t.saveResend
                          : t.saveDraft}
                    </Button>
                  )}
                </div>
              </form>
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
