"use client";

import { useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import { doc, getDoc } from "firebase/firestore";

import { db } from "@/lib/firebase";
import Header from "@/components/layout/Header";
import Button from "@/components/ui/Button";
import useLanguage from "@/lib/useLanguage";

const N3_APPROVED_STATUS = "validation_final";

const copy = {
  fr: {
    loading: "Chargement de la manifestation...",
    invalidId: "Identifiant de manifestation invalide.",
    missing: "Cette manifestation n'existe pas.",
    notPublic:
      "Cette manifestation n'est pas encore disponible publiquement.",
    loadError:
      "Impossible de charger cette manifestation. Vérifiez les règles Firestore.",
    unavailableTitle: "Manifestation indisponible",
    unavailableText: "Impossible de trouver cette manifestation.",
    backHome: "Retour à l'accueil",
    backEvents: "← Retour aux événements",
    validated: "✓ Validée par le Rectorat",
    defaultType: "Manifestation scientifique",
    untitled: "Manifestation sans titre",
    noObjectives: "Aucun objectif scientifique renseigné.",
    startDate: "Date de début",
    endDate: "Date de fin",
    location: "Lieu",
    organizer: "Organisateur",
    infoTitle: "Informations sur la manifestation",
    type: "Type de manifestation",
    budget: "Budget prévisionnel",
    objectives: "Objectifs scientifiques",
    notProvided: "Non renseignés.",
    callEyebrow: "APPEL À COMMUNICATIONS",
    callTitle: "Soumettez vos travaux scientifiques",
    callText:
      "Consultez les thématiques et les conditions de participation.",
    callPublished: "Appel publié",
    callUnpublished: "Non publié",
    themesTitle: "1. Thématiques scientifiques",
    noThemes: "Aucune thématique renseignée.",
    calendarTitle: "2. Calendrier de soumission",
    opening: "Ouverture de l'appel",
    deadline: "Date limite",
    notification: "Notification des décisions",
    conditionsTitle: "3. Conditions de soumission",
    fileType: "Format accepté",
    maxSize: "Taille maximale",
    minPages: "Nombre minimum de pages",
    maxPages: "Nombre maximum de pages",
    instructionsTitle: "4. Consignes aux auteurs",
    callUnavailableTitle: "Appel à communications non disponible",
    callUnavailableText:
      "La manifestation est validée par le Rectorat. Les informations de l'appel à communications seront affichées ici après sa publication par l'organisateur.",
    rights: `© ${new Date().getFullYear()} UBMA NOVA — Tous droits réservés.`,
    notSpecified: "Non renseigné",
    locale: "fr-FR",
    sizeUnit: "Mo",
  },
  en: {
    loading: "Loading the event...",
    invalidId: "Invalid event identifier.",
    missing: "This event does not exist.",
    notPublic: "This event is not publicly available yet.",
    loadError:
      "Unable to load this event. Please check the Firestore rules.",
    unavailableTitle: "Event unavailable",
    unavailableText: "Unable to find this event.",
    backHome: "Back to home",
    backEvents: "← Back to events",
    validated: "✓ Approved by the Rectorate",
    defaultType: "Scientific event",
    untitled: "Untitled event",
    noObjectives: "No scientific objectives provided.",
    startDate: "Start date",
    endDate: "End date",
    location: "Location",
    organizer: "Organizer",
    infoTitle: "Event information",
    type: "Event type",
    budget: "Estimated budget",
    objectives: "Scientific objectives",
    notProvided: "Not provided.",
    callEyebrow: "CALL FOR PAPERS",
    callTitle: "Submit your scientific work",
    callText: "Review the topics and participation conditions.",
    callPublished: "Call published",
    callUnpublished: "Not published",
    themesTitle: "1. Scientific topics",
    noThemes: "No topics provided.",
    calendarTitle: "2. Submission timeline",
    opening: "Call opening",
    deadline: "Deadline",
    notification: "Decision notification",
    conditionsTitle: "3. Submission conditions",
    fileType: "Accepted format",
    maxSize: "Maximum size",
    minPages: "Minimum number of pages",
    maxPages: "Maximum number of pages",
    instructionsTitle: "4. Author guidelines",
    callUnavailableTitle: "Call for papers unavailable",
    callUnavailableText:
      "The event has been approved by the Rectorate. The call for papers information will be displayed here once published by the organizer.",
    rights: `© ${new Date().getFullYear()} UBMA NOVA — All rights reserved.`,
    notSpecified: "Not provided",
    locale: "en-GB",
    sizeUnit: "MB",
  },
};

export default function PublicEventDetails() {
  const router = useRouter();
  const params = useParams();
  const eventId = params.eventId;

  const { language } = useLanguage();
  const currentLanguage = language === "en" ? "en" : "fr";
  const t = copy[currentLanguage];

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
          setMessage(t.invalidId);
          return;
        }

        const eventRef = doc(db, "events", eventId);
        const eventSnapshot = await getDoc(eventRef);

        if (!eventSnapshot.exists()) {
          if (!cancelled) {
            setMessage(t.missing);
          }
          return;
        }

        const eventData = {
          id: eventSnapshot.id,
          ...eventSnapshot.data(),
        };

        // Seules les manifestations validées par le Rectorat sont publiques.
        if (eventData.status !== N3_APPROVED_STATUS) {
          if (!cancelled) {
            setMessage(t.notPublic);
          }
          return;
        }

        if (!cancelled) {
          setEvent(eventData);
        }
      } catch (error) {
        console.error("Erreur de chargement :", error);

        if (!cancelled) {
          setMessage(t.loadError);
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
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [eventId, language]);

  // Vérifier si l'appel à communications est publié.
  const isCallPublished = event?.callForPapers?.status === "published";

  const call = event?.callForPapers;

  // Chargement.
  if (loading) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-[#F7F6FC]">
        <p className="font-semibold text-[#1E1B4B]">{t.loading}</p>
      </main>
    );
  }

  // Manifestation introuvable ou non publique.
  if (!event) {
    return (
      <main className="min-h-screen bg-[#F7F6FC]">
        <Header />

        <div className="mx-auto max-w-3xl px-5 py-20 text-center">
          <div className="rounded-2xl border border-gray-100 bg-white p-10 shadow-sm">
            <div className="mb-4 text-4xl">📅</div>

            <h1 className="text-2xl font-extrabold text-[#1E1B4B]">
              {t.unavailableTitle}
            </h1>

            <p className="mt-3 text-sm text-gray-500">
              {message || t.unavailableText}
            </p>

            <div className="mt-6">
              <Button onClick={() => router.push("/")}>
                {t.backHome}
              </Button>
            </div>
          </div>
        </div>
      </main>
    );
  }

  return (
    <main className="min-h-screen bg-[#F7F6FC]">
      <Header />

      <div className="mx-auto w-full max-w-[1200px] px-5 py-10 sm:px-8">

        {/* Retour à l'accueil */}
        <button
          type="button"
          onClick={() => router.push("/")}
          className="mb-6 text-sm font-semibold text-[#4F46E5] hover:underline"
        >
          {t.backEvents}
        </button>

        {/* En-tête de la manifestation */}
        <section className="mb-8 rounded-2xl border border-gray-100 bg-white p-6 shadow-sm sm:p-8">
          <div className="mb-5 flex flex-wrap items-center gap-3">
            <span className="rounded-full bg-emerald-50 px-4 py-2 text-xs font-bold text-emerald-700">
              {t.validated}
            </span>

            <span className="rounded-full bg-blue-50 px-4 py-2 text-xs font-bold text-[#4F46E5]">
              {event.type || t.defaultType}
            </span>
          </div>

          <h1 className="text-3xl font-extrabold leading-tight text-[#1E1B4B] sm:text-4xl">
            {event.title || t.untitled}
          </h1>

          <p className="mt-4 text-sm leading-7 text-gray-500">
            {event.objectives || t.noObjectives}
          </p>

          <div className="mt-8 grid gap-4 border-t border-gray-100 pt-6 sm:grid-cols-2 lg:grid-cols-4">
            <InfoItem
              icon="📅"
              label={t.startDate}
              value={event.startDate}
              fallback={t.notSpecified}
            />

            <InfoItem
              icon="📅"
              label={t.endDate}
              value={event.endDate}
              fallback={t.notSpecified}
            />

            <InfoItem
              icon="📍"
              label={t.location}
              value={event.location}
              fallback={t.notSpecified}
            />

            <InfoItem
              icon="👤"
              label={t.organizer}
              value={event.organizer}
              fallback={t.notSpecified}
            />
          </div>
        </section>

        {/* Informations complémentaires */}
        <section className="mb-8 rounded-2xl border border-gray-100 bg-white p-6 shadow-sm sm:p-8">
          <h2 className="text-xl font-extrabold text-[#1E1B4B]">
            {t.infoTitle}
          </h2>

          <div className="mt-6 grid gap-5 sm:grid-cols-2">
            <InfoItem
              icon="🎓"
              label={t.type}
              value={event.type}
              fallback={t.notSpecified}
            />

            <InfoItem
              icon="💰"
              label={t.budget}
              value={
                event.estimatedBudget != null
                  ? `${Number(event.estimatedBudget).toLocaleString(
                      t.locale
                    )} DZD`
                  : null
              }
              fallback={t.notSpecified}
            />
          </div>

          <div className="mt-6 border-t border-gray-100 pt-6">
            <h3 className="mb-3 text-sm font-bold uppercase tracking-wide text-gray-400">
              {t.objectives}
            </h3>

            <p className="whitespace-pre-line text-sm leading-7 text-gray-600">
              {event.objectives || t.notProvided}
            </p>
          </div>
        </section>

        {/* Appel à communications public */}
        <section className="overflow-hidden rounded-2xl border border-gray-100 bg-white shadow-sm">
          <div className="border-b border-gray-100 p-6 sm:p-8">
            <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <p className="text-xs font-bold text-[#4F46E5]">
                  {t.callEyebrow}
                </p>

                <h2 className="mt-2 text-2xl font-extrabold text-[#1E1B4B]">
                  {t.callTitle}
                </h2>

                <p className="mt-2 text-sm leading-6 text-gray-500">
                  {t.callText}
                </p>
              </div>

              <span
                className={`w-fit rounded-full px-4 py-2 text-xs font-bold ${
                  isCallPublished
                    ? "bg-emerald-50 text-emerald-700"
                    : "bg-gray-100 text-gray-600"
                }`}
              >
                {isCallPublished ? t.callPublished : t.callUnpublished}
              </span>
            </div>
          </div>

          {isCallPublished ? (
            <div className="space-y-8 p-6 sm:p-8">

              {/* Thématiques */}
              <div>
                <h3 className="mb-4 text-lg font-bold text-[#1E1B4B]">
                  {t.themesTitle}
                </h3>

                {Array.isArray(call.themes) && call.themes.length > 0 ? (
                  <div className="flex flex-wrap gap-3">
                    {call.themes.map((theme, index) => (
                      <span
                        key={`${theme}-${index}`}
                        className="rounded-full bg-blue-50 px-4 py-2 text-sm font-semibold text-[#4F46E5]"
                      >
                        {theme}
                      </span>
                    ))}
                  </div>
                ) : (
                  <p className="text-sm text-gray-500">{t.noThemes}</p>
                )}
              </div>

              {/* Dates */}
              <div>
                <h3 className="mb-4 text-lg font-bold text-[#1E1B4B]">
                  {t.calendarTitle}
                </h3>

                <div className="grid gap-4 sm:grid-cols-3">
                  <InfoItem
                    icon="📂"
                    label={t.opening}
                    value={call.openingDate}
                    fallback={t.notSpecified}
                  />

                  <InfoItem
                    icon="⏳"
                    label={t.deadline}
                    value={call.submissionDeadline}
                    fallback={t.notSpecified}
                  />

                  <InfoItem
                    icon="📢"
                    label={t.notification}
                    value={call.notificationDate}
                    fallback={t.notSpecified}
                  />
                </div>
              </div>

              {/* Format */}
              <div>
                <h3 className="mb-4 text-lg font-bold text-[#1E1B4B]">
                  {t.conditionsTitle}
                </h3>

                <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                  <InfoItem
                    icon="📄"
                    label={t.fileType}
                    value={call.fileType}
                    fallback={t.notSpecified}
                  />

                  <InfoItem
                    icon="📦"
                    label={t.maxSize}
                    value={
                      call.maxFileSizeMB != null
                        ? `${call.maxFileSizeMB} ${t.sizeUnit}`
                        : null
                    }
                    fallback={t.notSpecified}
                  />

                  <InfoItem
                    icon="📑"
                    label={t.minPages}
                    value={call.minPages}
                    fallback={t.notSpecified}
                  />

                  <InfoItem
                    icon="📑"
                    label={t.maxPages}
                    value={call.maxPages}
                    fallback={t.notSpecified}
                  />
                </div>
              </div>

              {/* Instructions */}
              {call.instructions && (
                <div className="border-t border-gray-100 pt-6">
                  <h3 className="mb-3 text-lg font-bold text-[#1E1B4B]">
                    {t.instructionsTitle}
                  </h3>

                  <p className="whitespace-pre-line text-sm leading-7 text-gray-600">
                    {call.instructions}
                  </p>
                </div>
              )}

            </div>
          ) : (
            <div className="p-8 text-center sm:p-12">
              <div className="mb-4 text-4xl">📢</div>

              <h3 className="text-lg font-bold text-[#1E1B4B]">
                {t.callUnavailableTitle}
              </h3>

              <p className="mx-auto mt-2 max-w-xl text-sm leading-7 text-gray-500">
                {t.callUnavailableText}
              </p>
            </div>
          )}
        </section>

        {/* Footer */}
        <footer className="py-10 text-center text-xs text-gray-400">
          {t.rights}
        </footer>
      </div>
    </main>
  );
}

// Composant d'affichage des informations.
function InfoItem({ icon, label, value, fallback = "—" }) {
  return (
    <div className="rounded-xl bg-[#F8FAFC] p-4">
      <p className="text-xs font-semibold text-gray-400">
        <span className="mr-2">{icon}</span>
        {label}
      </p>

      <p className="mt-2 break-words text-sm font-bold text-[#1E1B4B]">
        {value !== null && value !== undefined && value !== ""
          ? value
          : fallback}
      </p>
    </div>
  );
}
