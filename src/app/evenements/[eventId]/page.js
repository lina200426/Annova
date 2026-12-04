
"use client";

import { useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import Link from "next/link";

import { doc, getDoc } from "firebase/firestore";

import { db } from "@/lib/firebase";
import Header from "@/components/layout/Header";
import Button from "@/components/ui/Button";

const N3_APPROVED_STATUS = "validation_final";

// الحصول على تاريخ اليوم بصيغة YYYY-MM-DD
function getToday() {
  const now = new Date();
  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, "0");
  const day = String(now.getDate()).padStart(2, "0");

  return `${year}-${month}-${day}`;
}

// تحويل التاريخ إلى صيغة YYYY-MM-DD
function getDateValue(value) {
  if (!value) return "";

  if (typeof value === "string") {
    return value.slice(0, 10);
  }

  if (value?.toDate) {
    const date = value.toDate();

    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, "0");
    const day = String(date.getDate()).padStart(2, "0");

    return `${year}-${month}-${day}`;
  }

  return "";
}

export default function PublicEventDetails() {
  const router = useRouter();
  const params = useParams();
  const eventId = params.eventId;

  const [event, setEvent] = useState(null);
  const [loading, setLoading] = useState(true);
  const [message, setMessage] = useState("");

  // Récupération d'une manifestation validée publiquement.
  useEffect(() => {
    let cancelled = false;

    const loadEvent = async () => {
      try {
        setLoading(true);
        setMessage("");
        setEvent(null);

        if (!eventId) {
          setMessage("Identifiant de manifestation invalide.");
          return;
        }

        const eventRef = doc(db, "events", eventId);
        const eventSnapshot = await getDoc(eventRef);

        if (!eventSnapshot.exists()) {
          if (!cancelled) {
            setMessage("Cette manifestation n'existe pas.");
          }
          return;
        }

        const eventData = {
          id: eventSnapshot.id,
          ...eventSnapshot.data(),
        };

        // Seules les manifestations validées par N2 et N3 sont publiques.
        if (eventData.status !== N3_APPROVED_STATUS) {
          if (!cancelled) {
            setMessage(
              "Cette manifestation n'est pas encore disponible publiquement."
            );
          }
          return;
        }

        if (!cancelled) {
          setEvent(eventData);
        }
      } catch (error) {
        console.error("Erreur de chargement :", error);

        if (!cancelled) {
          setMessage(
            "Impossible de charger cette manifestation. Vérifiez les règles Firestore."
          );
        }
      } finally {
        if (!cancelled) {
          setLoading(false);
        }
      }
    };

    loadEvent();

    return () => {
      cancelled = true;
    };
  }, [eventId]);

  // Vérifier si l'appel à communications est publié.
  const call = event?.callForPapers;

  const isCallPublished =
    call?.status === "published";

  // Vérifier si la période de soumission est ouverte.
  const today = getToday();

  const openingDate = getDateValue(call?.openingDate);
  const deadline = getDateValue(call?.submissionDeadline);

  const isSubmissionOpen =
    isCallPublished &&
    (!openingDate || today >= openingDate) &&
    (!deadline || today <= deadline);

  // Chargement.
  if (loading) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-[#F5F7FA]">
        <p className="font-semibold text-[#142B4A]">
          Chargement de la manifestation...
        </p>
      </main>
    );
  }

  // Manifestation introuvable ou non publique.
  if (!event) {
    return (
      <main className="min-h-screen bg-[#F5F7FA]">
        <Header />

        <div className="mx-auto max-w-3xl px-5 py-20 text-center">
          <div className="rounded-2xl border border-gray-100 bg-white p-10 shadow-sm">
            <div className="mb-4 text-4xl">📅</div>

            <h1 className="text-2xl font-extrabold text-[#142B4A]">
              Manifestation indisponible
            </h1>

            <p className="mt-3 text-sm text-gray-500">
              {message || "Impossible de trouver cette manifestation."}
            </p>

            <div className="mt-6">
              <Button onClick={() => router.push("/")}>
                Retour à l'accueil
              </Button>
            </div>
          </div>
        </div>
      </main>
    );
  }

  return (
    <main className="min-h-screen bg-[#F5F7FA]">
      <Header />

      <div className="mx-auto w-full max-w-[1200px] px-5 py-10 sm:px-8">

        {/* Retour à l'accueil */}
        <button
          type="button"
          onClick={() => router.push("/")}
          className="mb-6 text-sm font-semibold text-[#2864A6] hover:underline"
        >
          ← Retour aux événements
        </button>

        {/* En-tête de la manifestation */}
        <section className="mb-8 rounded-2xl border border-gray-100 bg-white p-6 shadow-sm sm:p-8">
          <div className="mb-5 flex flex-wrap items-center gap-3">
            <span className="rounded-full bg-emerald-50 px-4 py-2 text-xs font-bold text-emerald-700">
              ✓ Validée par le Rectorat
            </span>

            <span className="rounded-full bg-blue-50 px-4 py-2 text-xs font-bold text-[#2864A6]">
              {event.type || "Manifestation scientifique"}
            </span>
          </div>

          <h1 className="text-3xl font-extrabold leading-tight text-[#142B4A] sm:text-4xl">
            {event.title || "Manifestation sans titre"}
          </h1>

          <p className="mt-4 text-sm leading-7 text-gray-500">
            {event.objectives ||
              "Aucun objectif scientifique renseigné."}
          </p>

          <div className="mt-8 grid gap-4 border-t border-gray-100 pt-6 sm:grid-cols-2 lg:grid-cols-4">
            <InfoItem icon="📅" label="Date de début" value={event.startDate} />
            <InfoItem icon="📅" label="Date de fin" value={event.endDate} />
            <InfoItem icon="📍" label="Lieu" value={event.location} />
            <InfoItem icon="👤" label="Organisateur" value={event.organizer} />
          </div>
        </section>

        {/* Informations complémentaires */}
        <section className="mb-8 rounded-2xl border border-gray-100 bg-white p-6 shadow-sm sm:p-8">
          <h2 className="text-xl font-extrabold text-[#142B4A]">
            Informations sur la manifestation
          </h2>

          <div className="mt-6 grid gap-5 sm:grid-cols-2">
            <InfoItem
              icon="🎓"
              label="Type de manifestation"
              value={event.type}
            />

            <InfoItem
              icon="💰"
              label="Budget prévisionnel"
              value={
                event.estimatedBudget != null
                  ? `${Number(event.estimatedBudget).toLocaleString("fr-FR")} DZD`
                  : null
              }
            />
          </div>

          <div className="mt-6 border-t border-gray-100 pt-6">
            <h3 className="mb-3 text-sm font-bold uppercase tracking-wide text-gray-400">
              Objectifs scientifiques
            </h3>

            <p className="whitespace-pre-line text-sm leading-7 text-gray-600">
              {event.objectives || "Non renseignés."}
            </p>
          </div>
        </section>

        {/* Bouton de gestion du comité scientifique */}
        <div className="mb-8 flex justify-end">
          <Link
            href={`/organisateur/manifestations/${event.id}/comite`}
            className="inline-flex items-center justify-center rounded-xl bg-[#2864A6] px-6 py-3.5 text-sm font-bold text-white shadow-sm transition hover:bg-[#1D4F87]"
          >
            👥 Gérer le comité scientifique →
          </Link>
        </div>

        {/* Appel à communications public */}
        <section className="overflow-hidden rounded-2xl border border-gray-100 bg-white shadow-sm">

          {/* En-tête de l'appel */}
          <div className="border-b border-gray-100 p-6 sm:p-8">
            <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <p className="text-xs font-bold text-[#2864A6]">
                  APPEL À COMMUNICATIONS
                </p>

                <h2 className="mt-2 text-2xl font-extrabold text-[#142B4A]">
                  Soumettez vos travaux scientifiques
                </h2>

                <p className="mt-2 text-sm leading-6 text-gray-500">
                  Consultez les thématiques et les conditions de participation.
                </p>
              </div>

              <span
                className={`w-fit rounded-full px-4 py-2 text-xs font-bold ${
                  isCallPublished
                    ? "bg-emerald-50 text-emerald-700"
                    : "bg-gray-100 text-gray-600"
                }`}
              >
                {isCallPublished ? "Appel publié" : "Non publié"}
              </span>
            </div>
          </div>

          {isCallPublished ? (
            <div className="space-y-8 p-6 sm:p-8">

              {/* Thématiques */}
              <div>
                <h3 className="mb-4 text-lg font-bold text-[#142B4A]">
                  1. Thématiques scientifiques
                </h3>

                {Array.isArray(call.themes) && call.themes.length > 0 ? (
                  <div className="flex flex-wrap gap-3">
                    {call.themes.map((theme, index) => {
                      const themeName =
                        typeof theme === "string"
                          ? theme
                          : theme.title || theme.name || theme.label || "";

                      return (
                        <span
                          key={`${themeName}-${index}`}
                          className="rounded-full bg-blue-50 px-4 py-2 text-sm font-semibold text-[#2864A6]"
                        >
                          {themeName}
                        </span>
                      );
                    })}
                  </div>
                ) : (
                  <p className="text-sm text-gray-500">
                    Aucune thématique renseignée.
                  </p>
                )}
              </div>

              {/* Dates */}
              <div>
                <h3 className="mb-4 text-lg font-bold text-[#142B4A]">
                  2. Calendrier de soumission
                </h3>

                <div className="grid gap-4 sm:grid-cols-3">
                  <InfoItem
                    icon="📂"
                    label="Ouverture de l'appel"
                    value={openingDate || null}
                  />

                  <InfoItem
                    icon="⏳"
                    label="Date limite"
                    value={deadline || null}
                  />

                  <InfoItem
                    icon="📢"
                    label="Notification des décisions"
                    value={getDateValue(call.notificationDate) || null}
                  />
                </div>
              </div>

              {/* Format */}
              <div>
                <h3 className="mb-4 text-lg font-bold text-[#142B4A]">
                  3. Conditions de soumission
                </h3>

                <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                  <InfoItem
                    icon="📄"
                    label="Format accepté"
                    value={call.fileType}
                  />

                  <InfoItem
                    icon="📦"
                    label="Taille maximale"
                    value={
                      call.maxFileSizeMB != null
                        ? `${call.maxFileSizeMB} Mo`
                        : null
                    }
                  />

                  <InfoItem
                    icon="📑"
                    label="Nombre minimum de pages"
                    value={call.minPages}
                  />

                  <InfoItem
                    icon="📑"
                    label="Nombre maximum de pages"
                    value={call.maxPages}
                  />
                </div>
              </div>

              {/* Instructions */}
              {call.instructions && (
                <div className="border-t border-gray-100 pt-6">
                  <h3 className="mb-3 text-lg font-bold text-[#142B4A]">
                    4. Consignes aux auteurs
                  </h3>

                  <p className="whitespace-pre-line text-sm leading-7 text-gray-600">
                    {call.instructions}
                  </p>
                </div>
              )}

              {/* Bouton de soumission */}
              <div className="border-t border-gray-100 pt-8">
                {isSubmissionOpen ? (
                  <div className="rounded-2xl bg-blue-50 p-6 text-center">
                    <h3 className="text-lg font-extrabold text-[#142B4A]">
                      Vous souhaitez participer ?
                    </h3>

                    <p className="mt-2 text-sm leading-6 text-gray-600">
                      Soumettez votre communication scientifique
                      en remplissant le formulaire de participation.
                    </p>

                    <Link
                      href={`/auteur/soumission/${event.id}`}
                      className="mt-5 inline-flex items-center justify-center rounded-xl bg-[#2864A6] px-7 py-3.5 text-sm font-bold text-white shadow-sm transition hover:bg-[#1D4F87]"
                    >
                      Soumettre une communication →
                    </Link>
                  </div>
                ) : (
                  <div className="rounded-xl bg-gray-50 p-5 text-center">
                    <p className="text-sm font-semibold text-gray-600">
                      {openingDate && today < openingDate
                        ? `Les soumissions commenceront le ${openingDate}.`
                        : deadline && today > deadline
                          ? "La période de soumission est terminée."
                          : "La période de soumission n'est pas ouverte."}
                    </p>
                  </div>
                )}
              </div>

            </div>
          ) : (
            <div className="p-8 text-center sm:p-12">
              <div className="mb-4 text-4xl">📢</div>

              <h3 className="text-lg font-bold text-[#142B4A]">
                Appel à communications non disponible
              </h3>

              <p className="mx-auto mt-2 max-w-xl text-sm leading-7 text-gray-500">
                La manifestation est validée par le Rectorat.
                Les informations de l'appel à communications seront
                affichées ici après leur publication par l'organisateur.
              </p>
            </div>
          )}
        </section>

        {/* Footer */}
        <footer className="py-10 text-center text-xs text-gray-400">
          © {new Date().getFullYear()} ANNOVA — Tous droits réservés.
        </footer>

      </div>
    </main>
  );
}

// Composant d'affichage des informations.
function InfoItem({ icon, label, value }) {
  return (
    <div className="rounded-xl bg-[#F8FAFC] p-4">
      <p className="text-xs font-semibold text-gray-400">
        <span className="mr-2">{icon}</span>
        {label}
      </p>

      <p className="mt-2 break-words text-sm font-bold text-[#142B4A]">
        {value !== null && value !== undefined && value !== ""
          ? value
          : "Non renseigné"}
      </p>
    </div>
  );
}
