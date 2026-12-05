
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

const filters = [
  { label: "Toutes les demandes", value: "all" },
  { label: "En attente N4", value: "pending_n4" },
  { label: "Validées N4", value: "validation1" },
  { label: "Refusées", value: "refused" },
  { label: "Révision demandée", value: "revision" },
];

const entityLabels = {
  laboratoire: "Laboratoire",
  departement: "Département",
  faculte: "Faculté",
  rectorat: "Rectorat",
};

const statusLabels = {
  draft: "Brouillon",
  pending_n1: "En attente N1",
  pending_n2: "En attente N2",
  pending_n3: "En attente N3",
  pending_n4: "En attente N4",
  validation1: "Validée N4",
  validation_final: "Validée définitivement",
  refused: "Refusée",
  revision: "Révision demandée",
};

const nextLevelStatus = {
  N1: "pending_n1",
  N2: "pending_n2",
  N3: "pending_n3",
  N4: "pending_n4",
};

export default function ValidationN4() {
  const router = useRouter();

  const [user, setUser] = useState(null);
  const [events, setEvents] = useState([]);
  const [loading, setLoading] = useState(true);
  const [updatingId, setUpdatingId] = useState(null);

  const [activeFilter, setActiveFilter] = useState("pending_n4");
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

          // Vérification du profil N4
          const isN4 =
            userData.selectedProfile === "N4" ||
            userData.globalRoles?.includes("N4");

          if (!isN4) {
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

              const n4Events = eventsList.filter(
                (event) =>
                  event.currentValidationLevel === "N4" &&
                  event.status !== "draft"
              );

              setEvents(n4Events);
              setLoading(false);
            },
            (error) => {
              console.error("Erreur de chargement :", error);

              if (!cancelled) {
                setMessage(
                  "Impossible de charger les manifestations. Vérifiez les autorisations Firestore."
                );
                setLoading(false);
              }
            }
          );
        } catch (error) {
          console.error("Erreur :", error);

          if (!cancelled) {
            setMessage("Une erreur est survenue.");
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
  }, [router]);

  // Statistiques
  const statistics = useMemo(
    () => ({
      total: events.length,

      pending: events.filter(
        (event) => event.status === "pending_n4"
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
    }),
    [events]
  );

  // Récupérer le circuit de validation
  const getValidationCircuit = (event) => {
    if (!Array.isArray(event.validationCircuit)) return [];

    return event.validationCircuit
      .map((item) => {
        if (typeof item === "string") return item;

        return item.level || item.role || "";
      })
      .filter(Boolean);
  };

  // Déterminer le prochain niveau
  const getNextValidationLevel = (event) => {
    const circuit = getValidationCircuit(event);
    const currentIndex = circuit.indexOf("N4");

    if (currentIndex === -1) return null;

    return circuit[currentIndex + 1] || null;
  };

  // Recherche et filtres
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
        (event.location || "").toLowerCase().includes(searchText) ||
        (event.organizerEntity || "").toLowerCase().includes(searchText);

      return matchesStatus && matchesSearch;
    });
  }, [events, activeFilter, search]);

  // Décision N4
  const handleDecision = async (event, newDecision) => {
    if (!user || updatingId) return;

    const confirmationMessages = {
      validation1: "Voulez-vous valider cette manifestation ?",
      refused: "Voulez-vous vraiment refuser cette demande ?",
      revision: "Voulez-vous demander une révision à l'organisateur ?",
    };

    if (!window.confirm(confirmationMessages[newDecision])) {
      return;
    }

    try {
      setUpdatingId(event.id);
      setMessage("");

      let updateData = {
        n4Decision: newDecision,
        decidedByN4: user.uid,
        n4DecisionAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      };

      if (newDecision === "validation1") {
        const nextLevel = getNextValidationLevel(event);

        if (nextLevel) {
          // N4 n'est pas le dernier niveau :
          // transmettre au niveau suivant.
          updateData.currentValidationLevel = nextLevel;
          updateData.status =
            nextLevelStatus[nextLevel] ||
            `pending_${nextLevel.toLowerCase()}`;
        } else {
          // N4 est le dernier niveau :
          // validation définitive.
          updateData.currentValidationLevel = "completed";
          updateData.status = "validation_final";
        }
      }

      if (newDecision === "refused") {
        updateData.status = "refused";
        updateData.currentValidationLevel = "N4";
      }

      if (newDecision === "revision") {
        updateData.status = "revision";
        updateData.currentValidationLevel = "N4";
      }

      await updateDoc(
        doc(db, "events", event.id),
        updateData
      );

      if (newDecision === "validation1") {
        const nextLevel = getNextValidationLevel(event);

        setMessage(
          nextLevel
            ? `Manifestation validée par N4. Elle est transmise au niveau ${nextLevel}.`
            : "Manifestation validée définitivement. Le circuit de validation est terminé."
        );
      } else if (newDecision === "refused") {
        setMessage("La manifestation a été refusée.");
      } else {
        setMessage("Une révision a été demandée à l'organisateur.");
      }

      setSelectedEvent(null);
    } catch (error) {
      console.error("Erreur de validation :", error);

      setMessage(
        "Impossible de modifier le statut. Vérifiez les autorisations Firestore."
      );
    } finally {
      setUpdatingId(null);
    }
  };

  // Style des statuts
  const getStatusStyle = (status) => {
    const styles = {
      pending_n4: "bg-amber-50 text-amber-700",
      validation1: "bg-emerald-50 text-emerald-700",
      refused: "bg-red-50 text-red-700",
      revision: "bg-purple-50 text-purple-700",
      validation_final: "bg-emerald-50 text-emerald-700",
    };

    return styles[status] || "bg-gray-100 text-gray-600";
  };

  const getStatusLabel = (status) => {
    return statusLabels[status] || status || "Inconnu";
  };

  // Calcul du budget
  const getBudgetTotal = (event) => {
    if (Array.isArray(event.budgetItems)) {
      return event.budgetItems.reduce(
        (total, item) => total + Number(item.amount || 0),
        0
      );
    }

    return Number(event.estimatedBudget || 0);
  };

  // Chargement
  if (loading) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-[#F5F7FA]">
        <p className="font-semibold text-[#142B4A]">
          Chargement de l'espace Directeur de laboratoire...
        </p>
      </main>
    );
  }

  // Accès refusé
  if (accessDenied) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-[#F5F7FA] p-6">
        <div className="w-full max-w-md rounded-2xl bg-white p-10 text-center shadow-sm">
          <h1 className="text-xl font-bold text-[#142B4A]">
            Accès non autorisé
          </h1>

          <p className="mt-3 text-sm leading-6 text-gray-500">
            Cette page est réservée au Directeur de laboratoire (N4).
          </p>

          <Button
            onClick={() => router.push("/")}
            className="mt-6"
          >
            Retour à l'accueil
          </Button>
        </div>
      </main>
    );
  }

  return (
    <main className="min-h-screen w-full bg-[#F5F7FA]">
      <Header onBack={() => router.back()} />

      <div className="w-full px-5 py-10 sm:px-8 lg:px-12">

        {/* En-tête */}
        <div className="mb-9">
          <div className="mb-4 inline-flex items-center gap-2 rounded-full bg-[#EAF1FA] px-4 py-2 text-xs font-bold text-[#2864A6]">
            <span className="h-2 w-2 rounded-full bg-[#18A999]" />
            ESPACE DIRECTEUR DE LABORATOIRE — N4
          </div>

          <h1 className="text-3xl font-extrabold text-[#142B4A] sm:text-4xl">
            Validation des manifestations
          </h1>

          <p className="mt-3 text-sm leading-7 text-gray-500">
            Consultez les demandes des organisateurs et prenez une décision concernant leur validation.
          </p>
        </div>

        {/* Statistiques */}
        <div className="mb-8 grid grid-cols-1 gap-5 sm:grid-cols-2 xl:grid-cols-4">
          <StatCard
            title="Toutes les demandes"
            value={statistics.total}
            color="blue"
          />

          <StatCard
            title="En attente N4"
            value={statistics.pending}
            color="orange"
          />

          <StatCard
            title="Validées N4"
            value={statistics.validated}
            color="green"
          />

          <StatCard
            title="Refusées"
            value={statistics.refused}
            color="red"
          />
        </div>

        {/* Message */}
        {message && (
          <div className="mb-6 rounded-xl border border-blue-100 bg-white px-5 py-4 text-sm text-[#2864A6]">
            {message}
          </div>
        )}

        {/* Liste des manifestations */}
        <section className="w-full overflow-hidden rounded-2xl border border-gray-100 bg-white shadow-sm">

          {/* Recherche et filtres */}
          <div className="border-b border-gray-100 p-6 lg:p-8">
            <div className="flex flex-col gap-5 xl:flex-row xl:items-center xl:justify-between">
              <div>
                <h2 className="text-xl font-bold text-[#142B4A]">
                  Liste des manifestations
                </h2>

                <p className="mt-2 text-sm text-gray-500">
                  {filteredEvents.length} demande(s) affichée(s)
                </p>
              </div>

              <input
                type="search"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Rechercher une manifestation..."
                className="w-full rounded-xl border border-gray-200 bg-[#FAFBFD] px-5 py-3.5 text-sm outline-none transition focus:border-[#2864A6] focus:ring-4 focus:ring-blue-50 xl:max-w-md"
              />
            </div>

            <div className="mt-7 flex flex-wrap gap-3">
              {filters.map((filter) => (
                <button
                  key={filter.value}
                  type="button"
                  onClick={() => setActiveFilter(filter.value)}
                  className={`rounded-xl px-5 py-3 text-sm font-bold transition ${
                    activeFilter === filter.value
                      ? "bg-[#2864A6] text-white shadow-sm"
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
            <table className="w-full min-w-[1100px] table-auto text-left">
              <thead className="bg-[#F8FAFC]">
                <tr>
                  <th className="w-[22%] px-7 py-5 text-xs font-bold uppercase tracking-wide text-gray-400">
                    Manifestation
                  </th>

                  <th className="w-[18%] px-7 py-5 text-xs font-bold uppercase tracking-wide text-gray-400">
                    Organisateur
                  </th>

                  <th className="w-[16%] px-7 py-5 text-xs font-bold uppercase tracking-wide text-gray-400">
                    Dates
                  </th>

                  <th className="w-[15%] px-7 py-5 text-xs font-bold uppercase tracking-wide text-gray-400">
                    Lieu
                  </th>

                  <th className="w-[14%] px-7 py-5 text-xs font-bold uppercase tracking-wide text-gray-400">
                    Statut
                  </th>

                  <th className="w-[15%] px-7 py-5 text-xs font-bold uppercase tracking-wide text-gray-400">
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
                    <td className="px-7 py-6">
                      <p className="break-words text-sm font-bold leading-6 text-[#142B4A]">
                        {event.title || "Sans titre"}
                      </p>

                      <p className="mt-2 text-xs text-gray-400">
                        {event.type || "Type non renseigné"}
                      </p>
                    </td>

                    <td className="px-7 py-6">
                      <p className="break-words text-sm font-semibold text-[#142B4A]">
                        {event.organizer || "Non renseigné"}
                      </p>

                      <p className="mt-2 break-all text-xs text-gray-400">
                        {event.organizerEmail || ""}
                      </p>
                    </td>

                    <td className="px-7 py-6 text-sm leading-7 text-gray-500">
                      <p>
                        <span className="font-semibold text-[#142B4A]">
                          Début :
                        </span>{" "}
                        {event.startDate || "—"}
                      </p>

                      <p>
                        <span className="font-semibold text-[#142B4A]">
                          Fin :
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
                          className="text-sm font-bold text-[#2864A6] hover:underline"
                        >
                          Voir les détails
                        </button>

                        {event.status === "pending_n4" && (
                          <>
                            <button
                              type="button"
                              disabled={updatingId === event.id}
                              onClick={() =>
                                handleDecision(event, "validation1")
                              }
                              className="text-sm font-bold text-emerald-600 hover:underline disabled:opacity-50"
                            >
                              Valider
                            </button>

                            <button
                              type="button"
                              disabled={updatingId === event.id}
                              onClick={() =>
                                handleDecision(event, "revision")
                              }
                              className="text-sm font-bold text-purple-600 hover:underline disabled:opacity-50"
                            >
                              Demander révision
                            </button>

                            <button
                              type="button"
                              disabled={updatingId === event.id}
                              onClick={() =>
                                handleDecision(event, "refused")
                              }
                              className="text-sm font-bold text-red-600 hover:underline disabled:opacity-50"
                            >
                              Refuser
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
                      <p className="text-base font-bold text-[#142B4A]">
                        Aucune manifestation trouvée
                      </p>

                      <p className="mt-2 text-sm text-gray-400">
                        Modifiez le filtre ou la recherche.
                      </p>
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </section>

        {/* Modal des détails */}
        {selectedEvent && (
          <div className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-[#142B4A]/50 p-4">
            <div className="my-8 w-full max-w-3xl rounded-2xl bg-white p-6 shadow-xl sm:p-9">

              <div className="mb-8 flex items-start justify-between border-b border-gray-100 pb-6">
                <div className="min-w-0">
                  <p className="text-xs font-bold tracking-wide text-[#2864A6]">
                    DÉTAILS DE LA MANIFESTATION
                  </p>

                  <h2 className="mt-3 break-words text-2xl font-extrabold text-[#142B4A]">
                    {selectedEvent.title || "Sans titre"}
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
              <DetailSection title="Informations générales">
                <Detail label="Type" value={selectedEvent.type} />
                <Detail label="Organisateur" value={selectedEvent.organizer} />
                <Detail label="Email" value={selectedEvent.organizerEmail} />
                <Detail label="Lieu" value={selectedEvent.location} />
                <Detail label="Format" value={selectedEvent.format} />
                <Detail label="Portée" value={selectedEvent.scope} />
              </DetailSection>

              <div className="my-7 border-t border-gray-100" />

              {/* Entité organisatrice */}
              <DetailSection title="Entité organisatrice">
                <Detail
                  label="Type d'entité"
                  value={
                    entityLabels[selectedEvent.organizerEntityType] ||
                    selectedEvent.organizerEntityType
                  }
                />

                <Detail
                  label="Nom de l'entité"
                  value={selectedEvent.organizerEntity}
                />
              </DetailSection>

              <div className="my-7 border-t border-gray-100" />

              {/* Dates et budget */}
              <DetailSection title="Dates et budget">
                <Detail
                  label="Date de début"
                  value={selectedEvent.startDate}
                />

                <Detail
                  label="Date de fin"
                  value={selectedEvent.endDate}
                />

                <Detail
                  label="Budget total"
                  value={`${getBudgetTotal(selectedEvent).toLocaleString("fr-FR")} DA`}
                />

                <Detail
                  label="Statut"
                  value={getStatusLabel(selectedEvent.status)}
                />
              </DetailSection>

              <div className="my-7 border-t border-gray-100" />

              {/* Détail du budget */}
              <div className="mb-7">
                <h3 className="mb-5 text-base font-bold text-[#142B4A]">
                  Détail du budget
                </h3>

                {Array.isArray(selectedEvent.budgetItems) &&
                selectedEvent.budgetItems.length > 0 ? (
                  <div className="overflow-hidden rounded-xl border border-gray-100">
                    <table className="w-full text-left">
                      <thead className="bg-[#F8FAFC]">
                        <tr>
                          <th className="px-5 py-4 text-xs font-bold text-gray-500">
                            Désignation
                          </th>

                          <th className="px-5 py-4 text-right text-xs font-bold text-gray-500">
                            Montant
                          </th>
                        </tr>
                      </thead>

                      <tbody className="divide-y divide-gray-100">
                        {selectedEvent.budgetItems.map((item, index) => (
                          <tr key={index}>
                            <td className="px-5 py-4 text-sm text-[#142B4A]">
                              {item.label || "Non renseigné"}
                            </td>

                            <td className="px-5 py-4 text-right text-sm font-semibold text-[#142B4A]">
                              {Number(item.amount || 0).toLocaleString("fr-FR")} DA
                            </td>
                          </tr>
                        ))}
                      </tbody>

                      <tfoot className="bg-[#F8FAFC]">
                        <tr>
                          <td className="px-5 py-4 text-sm font-bold text-[#142B4A]">
                            Total
                          </td>

                          <td className="px-5 py-4 text-right text-sm font-extrabold text-[#2864A6]">
                            {getBudgetTotal(selectedEvent).toLocaleString("fr-FR")} DA
                          </td>
                        </tr>
                      </tfoot>
                    </table>
                  </div>
                ) : (
                  <p className="rounded-xl bg-[#F5F7FA] p-5 text-sm text-gray-500">
                    Aucun détail budgétaire renseigné.
                  </p>
                )}
              </div>

              <div className="my-7 border-t border-gray-100" />

              {/* Circuit de validation */}
              <div className="mb-7">
                <h3 className="mb-5 text-base font-bold text-[#142B4A]">
                  Circuit de validation
                </h3>

                {getValidationCircuit(selectedEvent).length > 0 ? (
                  <div className="flex flex-wrap items-center gap-3 rounded-xl bg-[#F5F7FA] p-5">
                    {getValidationCircuit(selectedEvent).map((level, index) => (
                      <span
                        key={index}
                        className="flex items-center gap-3"
                      >
                        <span
                          className={`rounded-lg px-4 py-2 text-sm font-bold ${
                            level === selectedEvent.currentValidationLevel
                              ? "bg-[#2864A6] text-white"
                              : "bg-[#EAF1FA] text-[#2864A6]"
                          }`}
                        >
                          {level}
                        </span>

                        {index <
                          getValidationCircuit(selectedEvent).length - 1 && (
                          <span className="font-bold text-gray-400">
                            →
                          </span>
                        )}
                      </span>
                    ))}
                  </div>
                ) : (
                  <p className="rounded-xl bg-[#F5F7FA] p-5 text-sm text-gray-500">
                    Aucun circuit de validation renseigné.
                  </p>
                )}

                <p className="mt-3 text-xs text-gray-500">
                  Niveau actuel :{" "}
                  <span className="font-bold text-[#2864A6]">
                    {selectedEvent.currentValidationLevel || "Non renseigné"}
                  </span>
                </p>

                <p className="mt-2 text-xs text-gray-500">
                  Niveau suivant :{" "}
                  <span className="font-bold text-[#2864A6]">
                    {getNextValidationLevel(selectedEvent) || "Validation finale"}
                  </span>
                </p>
              </div>

              <div className="my-7 border-t border-gray-100" />

              {/* Objectifs scientifiques */}
              <div>
                <h3 className="mb-4 text-base font-bold text-[#142B4A]">
                  Objectifs scientifiques
                </h3>

                <div className="rounded-xl bg-[#F5F7FA] p-5">
                  <p className="whitespace-pre-wrap text-sm leading-7 text-gray-600">
                    {selectedEvent.objectives || "Non renseignés"}
                  </p>
                </div>
              </div>

              <div className="mt-8 flex justify-end">
                <Button
                  variant="outline"
                  onClick={() => setSelectedEvent(null)}
                >
                  Fermer
                </Button>
              </div>
            </div>
          </div>
        )}

        {/* Footer */}
        <footer className="py-10 text-center text-xs text-gray-400">
          © {new Date().getFullYear()} UBMA NOVA — Espace Directeur de laboratoire N4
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
      <p className="text-sm font-medium text-gray-500">
        {title}
      </p>

      <p className="mt-3 text-3xl font-extrabold text-[#142B4A]">
        {value}
      </p>
    </div>
  );
}

// Section de détails
function DetailSection({ title, children }) {
  return (
    <div className="mb-7">
      <h3 className="mb-5 text-base font-bold text-[#142B4A]">
        {title}
      </h3>

      <div className="grid gap-6 sm:grid-cols-2">
        {children}
      </div>
    </div>
  );
}

// Affichage d'une information
function Detail({ label, value }) {
  return (
    <div className="min-w-0">
      <p className="text-xs font-semibold text-gray-400">
        {label}
      </p>

      <p className="mt-2 break-words text-sm font-semibold text-[#142B4A]">
        {value || "Non renseigné"}
      </p>
    </div>
  );
}
