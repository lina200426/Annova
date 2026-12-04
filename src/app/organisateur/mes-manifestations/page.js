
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

const initialForm = {
  type: "",
  title: "",
  startDate: "",
  endDate: "",
  location: "",
  objectives: "",
  estimatedBudget: "",
};

const statusLabels = {
  draft: "Brouillon",
  pending_n2: "En attente N2",
  validation1: "Validée N2",
  refused: "Refusée",
  revision: "Révision demandée",
};

const statusStyles = {
  draft: "bg-gray-100 text-gray-600",
  pending_n2: "bg-amber-50 text-amber-700",
  validation1: "bg-emerald-50 text-emerald-700",
  refused: "bg-red-50 text-red-700",
  revision: "bg-purple-50 text-purple-700",
};

const filters = [
  { label: "Toutes", value: "all" },
  { label: "Brouillons", value: "draft" },
  { label: "En attente N2", value: "pending_n2" },
  { label: "Validées", value: "validation1" },
  { label: "Révision demandée", value: "revision" },
  { label: "Refusées", value: "refused" },
];

export default function MesManifestations() {
  const router = useRouter();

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
      setMessage("Veuillez remplir tous les champs obligatoires.");
      return;
    }

    if (form.title.trim().length < 5) {
      setMessage("Le titre doit contenir au moins 5 caractères.");
      return;
    }

    if (form.endDate < form.startDate) {
      setMessage("La date de fin doit être après la date de début.");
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
      setMessage("Veuillez saisir un budget valide.");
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

      setMessage(
        isRevision
          ? "Modifications enregistrées. Votre manifestation a été renvoyée au Doyen (N2)."
          : "Votre brouillon a été modifié avec succès."
      );
    } catch (error) {
      console.error("Erreur de modification :", error);

      setMessage(
        "Impossible d'enregistrer les modifications. Vérifiez les règles Firestore."
      );
    } finally {
      setSaving(false);
    }
  };

  // Chargement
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

      <div className="mx-auto w-full max-w-[1400px] px-5 py-10 sm:px-8 lg:px-12">

        {/* En-tête */}
        <div className="mb-9">
          <div className="mb-4 inline-flex items-center gap-2 rounded-full bg-[#EAF1FA] px-4 py-2 text-xs font-bold text-[#2864A6]">
            <span className="h-2 w-2 rounded-full bg-[#18A999]" />
            ESPACE ORGANISATEUR
          </div>

          <h1 className="text-3xl font-extrabold text-[#142B4A] sm:text-4xl">
            Mes manifestations
          </h1>

          <p className="mt-3 max-w-2xl text-sm leading-7 text-gray-500">
            Consultez vos manifestations, suivez leur statut et
            modifiez celles pour lesquelles une révision a été demandée.
          </p>

          <div className="mt-6">
            <Button onClick={() => router.push("/organisateur/creation")}>
              + Nouvelle manifestation
            </Button>
          </div>
        </div>

        {/* Statistiques */}
        <div className="mb-8 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <StatCard
            title="Toutes mes manifestations"
            value={statistics.total}
          />
          <StatCard
            title="En attente N2"
            value={statistics.pending}
          />
          <StatCard
            title="Validées N2"
            value={statistics.validated}
          />
          <StatCard
            title="Révision demandée"
            value={statistics.revision}
          />
        </div>

        {/* Message */}
        {message && (
          <div className="mb-6 rounded-xl border border-blue-100 bg-white px-5 py-4 text-sm text-[#2864A6]">
            {message}
          </div>
        )}

        {/* Liste */}
        <section className="overflow-hidden rounded-2xl border border-gray-100 bg-white shadow-sm">

          <div className="border-b border-gray-100 p-6 sm:p-8">
            <div className="flex flex-col gap-5 lg:flex-row lg:items-center lg:justify-between">
              <div>
                <h2 className="text-xl font-bold text-[#142B4A]">
                  Liste de mes manifestations
                </h2>

                <p className="mt-2 text-sm text-gray-500">
                  {filteredEvents.length} manifestation(s) affichée(s)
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

            {/* Filtres */}
            <div className="mt-7 flex flex-wrap gap-2">
              {filters.map((filter) => (
                <button
                  key={filter.value}
                  type="button"
                  onClick={() => setActiveFilter(filter.value)}
                  className={`rounded-xl px-4 py-3 text-xs font-bold transition ${
                    activeFilter === filter.value
                      ? "bg-[#2864A6] text-white"
                      : "bg-[#F5F7FA] text-gray-500 hover:bg-blue-50 hover:text-[#2864A6]"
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
                    Manifestation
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
                      <div className="flex flex-col items-start gap-3">
                        <button
                          type="button"
                          onClick={() => handleEdit(event)}
                          className="text-sm font-bold text-[#2864A6] hover:underline"
                        >
                          Voir / Modifier
                        </button>

                        {event.status === "revision" && (
                          <span className="text-xs font-semibold text-purple-600">
                            Modification demandée
                          </span>
                        )}

                        {(event.status === "validation1" ||
                          event.status === "refused") && (
                          <span className="text-xs text-gray-400">
                            Consultation uniquement
                          </span>
                        )}

                        {event.status === "pending_n2" && (
                          <span className="text-xs text-amber-600">
                            En cours de validation
                          </span>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}

                {filteredEvents.length === 0 && (
                  <tr>
                    <td colSpan={5} className="px-6 py-16 text-center">
                      <p className="font-bold text-[#142B4A]">
                        Aucune manifestation trouvée
                      </p>

                      <p className="mt-2 text-sm text-gray-400">
                        Essayez un autre filtre ou créez une nouvelle manifestation.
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
          <div className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-[#142B4A]/50 p-4">

            <div className="my-8 w-full max-w-3xl rounded-2xl bg-white p-6 shadow-xl sm:p-9">

              <div className="mb-7 flex items-start justify-between border-b border-gray-100 pb-6">
                <div>
                  <p className="text-xs font-bold text-[#2864A6]">
                    ESPACE ORGANISATEUR
                  </p>

                  <h2 className="mt-2 text-2xl font-extrabold text-[#142B4A]">
                    {["revision", "draft"].includes(selectedEvent.status)
                      ? "Modifier la manifestation"
                      : "Détails de la manifestation"}
                  </h2>

                  <p className="mt-2 text-sm text-gray-500">
                    Statut : {statusLabels[selectedEvent.status]}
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
                    Révision demandée par le Doyen (N2)
                  </p>

                  <p className="mt-1 text-xs leading-6 text-purple-600">
                    Vous pouvez modifier les informations de votre manifestation
                    puis renvoyer la demande pour une nouvelle validation.
                  </p>
                </div>
              )}

              {selectedEvent.status === "draft" && (
                <div className="mb-6 rounded-xl bg-gray-50 p-4 text-sm text-gray-600">
                  Vous pouvez continuer à compléter votre brouillon.
                </div>
              )}

              <form onSubmit={handleSave} className="space-y-5">

                <div>
                  <label className="mb-2 block text-sm font-semibold text-[#142B4A]">
                    Type de manifestation
                  </label>

                  <select
                    name="type"
                    value={form.type}
                    onChange={handleChange}
                    disabled={!["revision", "draft"].includes(selectedEvent.status)}
                    className="w-full rounded-xl border border-gray-200 bg-white px-4 py-3 text-sm outline-none focus:border-[#2864A6] disabled:bg-gray-100"
                  >
                    <option value="">Choisir un type</option>
                    <option value="Conférence nationale">
                      Conférence nationale
                    </option>
                    <option value="Conférence internationale">
                      Conférence internationale
                    </option>
                    <option value="Journée d'étude">
                      Journée d'étude
                    </option>
                    <option value="Workshop">Workshop</option>
                    <option value="Séminaire">Séminaire</option>
                  </select>
                </div>

                <div>
                  <label className="mb-2 block text-sm font-semibold text-[#142B4A]">
                    Titre de la manifestation
                  </label>

                  <input
                    name="title"
                    value={form.title}
                    onChange={handleChange}
                    disabled={!["revision", "draft"].includes(selectedEvent.status)}
                    className="w-full rounded-xl border border-gray-200 px-4 py-3 text-sm outline-none focus:border-[#2864A6] disabled:bg-gray-100"
                  />
                </div>

                <div className="grid gap-5 sm:grid-cols-2">
                  <div>
                    <label className="mb-2 block text-sm font-semibold text-[#142B4A]">
                      Date de début
                    </label>

                    <input
                      type="date"
                      name="startDate"
                      value={form.startDate}
                      onChange={handleChange}
                      disabled={!["revision", "draft"].includes(selectedEvent.status)}
                      className="w-full rounded-xl border border-gray-200 px-4 py-3 text-sm outline-none focus:border-[#2864A6] disabled:bg-gray-100"
                    />
                  </div>

                  <div>
                    <label className="mb-2 block text-sm font-semibold text-[#142B4A]">
                      Date de fin
                    </label>

                    <input
                      type="date"
                      name="endDate"
                      value={form.endDate}
                      onChange={handleChange}
                      disabled={!["revision", "draft"].includes(selectedEvent.status)}
                      className="w-full rounded-xl border border-gray-200 px-4 py-3 text-sm outline-none focus:border-[#2864A6] disabled:bg-gray-100"
                    />
                  </div>
                </div>

                <div>
                  <label className="mb-2 block text-sm font-semibold text-[#142B4A]">
                    Lieu
                  </label>

                  <input
                    name="location"
                    value={form.location}
                    onChange={handleChange}
                    disabled={!["revision", "draft"].includes(selectedEvent.status)}
                    className="w-full rounded-xl border border-gray-200 px-4 py-3 text-sm outline-none focus:border-[#2864A6] disabled:bg-gray-100"
                  />
                </div>

                <div>
                  <label className="mb-2 block text-sm font-semibold text-[#142B4A]">
                    Budget prévisionnel (DZD)
                  </label>

                  <input
                    type="number"
                    min="0"
                    name="estimatedBudget"
                    value={form.estimatedBudget}
                    onChange={handleChange}
                    disabled={!["revision", "draft"].includes(selectedEvent.status)}
                    className="w-full rounded-xl border border-gray-200 px-4 py-3 text-sm outline-none focus:border-[#2864A6] disabled:bg-gray-100"
                  />
                </div>

                <div>
                  <label className="mb-2 block text-sm font-semibold text-[#142B4A]">
                    Objectifs scientifiques
                  </label>

                  <textarea
                    name="objectives"
                    rows={5}
                    value={form.objectives}
                    onChange={handleChange}
                    disabled={!["revision", "draft"].includes(selectedEvent.status)}
                    className="w-full resize-y rounded-xl border border-gray-200 px-4 py-3 text-sm leading-6 outline-none focus:border-[#2864A6] disabled:bg-gray-100"
                  />
                </div>

                <div className="flex flex-wrap justify-end gap-3 border-t border-gray-100 pt-6">
                  <Button
                    type="button"
                    variant="outline"
                    onClick={() => setSelectedEvent(null)}
                  >
                    Fermer
                  </Button>

                  {["revision", "draft"].includes(selectedEvent.status) && (
                    <Button type="submit" disabled={saving}>
                      {saving
                        ? "Enregistrement..."
                        : selectedEvent.status === "revision"
                          ? "Enregistrer et renvoyer à N2"
                          : "Enregistrer le brouillon"}
                    </Button>
                  )}
                </div>
              </form>
            </div>
          </div>
        )}

        <footer className="py-10 text-center text-xs text-gray-400">
          © {new Date().getFullYear()} UBMA NOVA — Espace Organisateur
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
