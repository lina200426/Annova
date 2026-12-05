"use client";

import { useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import Link from "next/link";

import { onAuthStateChanged } from "firebase/auth";
import {
  collection,
  doc,
  getDoc,
  getDocs,
} from "firebase/firestore";

import { auth, db } from "@/lib/firebase";
import Header from "@/components/layout/Header";
import Button from "@/components/ui/Button";
import CallForPapersEditor from "@/components/events/CallForPapersEditor";
import CommunicationForm from "@/components/submissions/CommunicationForm";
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
    manageCommittee: "Gérer le comité scientifique →",
    ownerTools: "Outils organisateur",
    assignEvaluators: "Assigner les évaluateurs →",
    committeeTitle: "Comité scientifique",
    committeeEmpty:
      "Le comité scientifique sera publié prochainement.",
    committeeRoles: {
      president: "Président",
      evaluateur: "Évaluateur",
      rapporteur: "Rapporteur",
      membre: "Membre",
    },
    registrationKicker: "INSCRIPTION",
    registrationTitle: "Participer à cette manifestation",
    registrationText:
      "Réservez votre place, choisissez votre catégorie et réglez vos droits d'inscription en ligne.",
    registerButton: "S'inscrire à la manifestation →",
    inlineFormTitle: "Publier une communication",
    inlineFormText:
      "Le formulaire ci-dessous est directement lié à cette manifestation et à votre compte.",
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
    participateTitle: "Vous souhaitez participer ?",
    participateText:
      "Soumettez votre communication scientifique en remplissant le formulaire de participation.",
    submitPaper: "Soumettre une communication →",
    opensOn: (date) => `Les soumissions commenceront le ${date}.`,
    closed: "La période de soumission est terminée.",
    notOpen: "La période de soumission n'est pas ouverte.",
    callUnavailableTitle: "Appel à communications non disponible",
    callUnavailableText:
      "La manifestation est validée par le Rectorat. Les informations de l'appel à communications seront affichées ici après leur publication par l'organisateur.",
    rights: `© ${new Date().getFullYear()} UBMA NOVA — Tous droits réservés.`,
    notSpecified: "Non renseigné",
    locale: "fr-FR",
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
    manageCommittee: "Manage the scientific committee →",
    ownerTools: "Organizer tools",
    assignEvaluators: "Assign evaluators →",
    committeeTitle: "Scientific committee",
    committeeEmpty: "The scientific committee will be published soon.",
    committeeRoles: {
      president: "President",
      evaluateur: "Evaluator",
      rapporteur: "Rapporteur",
      membre: "Member",
    },
    registrationKicker: "REGISTRATION",
    registrationTitle: "Take part in this event",
    registrationText:
      "Book your place, choose your category and pay your registration fee online.",
    registerButton: "Register for the event →",
    inlineFormTitle: "Publish a paper",
    inlineFormText:
      "The form below is linked directly to this event and to your account.",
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
    participateTitle: "Would you like to participate?",
    participateText:
      "Submit your scientific paper by completing the participation form.",
    submitPaper: "Submit a paper →",
    opensOn: (date) => `Submissions will open on ${date}.`,
    closed: "The submission period is over.",
    notOpen: "The submission period is not open.",
    callUnavailableTitle: "Call for papers unavailable",
    callUnavailableText:
      "The event has been approved by the Rectorate. The call for papers information will be displayed here once published by the organizer.",
    rights: `© ${new Date().getFullYear()} UBMA NOVA — All rights reserved.`,
    notSpecified: "Not provided",
    locale: "en-GB",
  },
};

function getToday() {
  const now = new Date();
  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, "0");
  const day = String(now.getDate()).padStart(2, "0");

  return `${year}-${month}-${day}`;
}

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

  const { language } = useLanguage();
  const currentLanguage = language === "en" ? "en" : "fr";
  const t = copy[currentLanguage];

  const [event, setEvent] = useState(null);
  const [committee, setCommittee] = useState([]);
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const [message, setMessage] = useState("");

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (currentUser) => {
      setUser(currentUser);
    });

    return () => unsubscribe();
  }, []);

  // Récupération d'une manifestation validée publiquement.
  useEffect(() => {
    let cancelled = false;

    const loadEvent = async () => {
      try {
        setLoading(true);
        setMessage("");
        setEvent(null);
        setCommittee([]);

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

        // Seules les manifestations validées par N2 et N3 sont publiques.
        if (eventData.status !== N3_APPROVED_STATUS) {
          if (!cancelled) {
            setMessage(t.notPublic);
          }
          return;
        }

        if (!cancelled) {
          setEvent(eventData);
        }

        try {
          const committeeSnapshot = await getDocs(
            collection(db, "events", eventId, "committee")
          );

          if (!cancelled) {
            setCommittee(
              committeeSnapshot.docs
                .map((member) => ({
                  id: member.id,
                  ...member.data(),
                }))
                .filter((member) => member.status !== "inactive")
            );
          }
        } catch (committeeError) {
          console.error("Committee load error:", committeeError);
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
  const call = event?.callForPapers;

  const isCallPublished = call?.status === "published";

  // Vérifier si la période de soumission est ouverte.
  const today = getToday();

  const openingDate = getDateValue(call?.openingDate);
  const deadline = getDateValue(call?.submissionDeadline);

  const isSubmissionOpen =
    isCallPublished &&
    (!openingDate || today >= openingDate) &&
    (!deadline || today <= deadline);

  const isOwner = Boolean(
    user && event?.createdBy && user.uid === event.createdBy
  );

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

        {/* Inscription à la manifestation */}
        <section className="mb-8 overflow-hidden rounded-2xl border border-teal-100 bg-gradient-to-br from-teal-50 via-white to-indigo-50 p-6 shadow-sm sm:p-8">
          <p className="text-xs font-bold tracking-[0.18em] text-teal-700">
            {t.registrationKicker}
          </p>

          <div className="mt-3 flex flex-col gap-5 lg:flex-row lg:items-center lg:justify-between">
            <div>
              <h2 className="text-xl font-extrabold text-[#1E1B4B]">
                {t.registrationTitle}
              </h2>
              <p className="mt-2 max-w-2xl text-sm leading-6 text-gray-600">
                {t.registrationText}
              </p>
            </div>

            <Link
              href={`/participant/Registration?eventId=${encodeURIComponent(
                event.id
              )}`}
              className="inline-flex w-fit items-center justify-center rounded-xl bg-teal-700 px-6 py-3.5 text-sm font-extrabold text-white shadow-sm transition hover:bg-teal-800"
            >
              {t.registerButton}
            </Link>
          </div>
        </section>

        {/* Comité scientifique */}
        <section className="mb-8 rounded-2xl border border-gray-100 bg-white p-6 shadow-sm sm:p-8">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h2 className="text-xl font-extrabold text-[#1E1B4B]">
              {t.committeeTitle}
            </h2>

            <span className="rounded-full bg-indigo-50 px-3 py-1.5 text-xs font-bold text-indigo-700">
              {committee.length}
            </span>
          </div>

          {committee.length === 0 ? (
            <p className="mt-4 text-sm text-gray-500">{t.committeeEmpty}</p>
          ) : (
            <div className="mt-5 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {committee.map((member) => (
                <article
                  key={member.id}
                  className="rounded-xl border border-slate-100 bg-slate-50/70 p-4"
                >
                  <div className="flex items-center gap-3">
                    <span className="flex h-10 w-10 items-center justify-center rounded-full bg-indigo-600 text-sm font-extrabold text-white">
                      {member.fullName?.charAt(0)?.toUpperCase() || "M"}
                    </span>

                    <div className="min-w-0">
                      <h3 className="truncate text-sm font-extrabold text-[#1E1B4B]">
                        {member.fullName || "—"}
                      </h3>
                      <p className="truncate text-xs text-slate-500">
                        {member.affiliation || t.notSpecified}
                      </p>
                    </div>
                  </div>

                  <span className="mt-3 inline-flex rounded-full bg-white px-2.5 py-1 text-[11px] font-bold text-indigo-700 ring-1 ring-indigo-100">
                    {t.committeeRoles[member.role] || member.role || "—"}
                  </span>
                </article>
              ))}
            </div>
          )}
        </section>

        {/* Outils organisateur */}
        {isOwner && (
          <section className="mb-8 rounded-2xl border border-indigo-100 bg-white p-6 shadow-sm sm:p-8">
            <p className="text-xs font-bold tracking-[0.18em] text-indigo-600">
              {t.ownerTools}
            </p>

            <div className="mt-4 flex flex-wrap gap-3">
              <Link
                href={`/evenements/${event.id}/comite`}
                className="inline-flex items-center justify-center rounded-xl bg-indigo-600 px-5 py-3 text-sm font-bold text-white transition hover:bg-indigo-700"
              >
                {t.manageCommittee}
              </Link>

              <Link
                href={`/manifestations/${event.id}/comite/assignation`}
                className="inline-flex items-center justify-center rounded-xl border border-indigo-200 bg-indigo-50 px-5 py-3 text-sm font-bold text-indigo-700 transition hover:bg-indigo-100"
              >
                {t.assignEvaluators}
              </Link>
            </div>
          </section>
        )}

        {/* Configuration de l'appel (organisateur uniquement) */}
        {isOwner && (
          <CallForPapersEditor
            event={event}
            onSaved={(updatedEvent) => setEvent(updatedEvent)}
          />
        )}

        {/* Appel à communications public */}
        <section className="overflow-hidden rounded-2xl border border-gray-100 bg-white shadow-sm">

          {/* En-tête de l'appel */}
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
                    {call.themes.map((theme, index) => {
                      const themeName =
                        typeof theme === "string"
                          ? theme
                          : theme.title || theme.name || theme.label || "";

                      return (
                        <span
                          key={`${themeName}-${index}`}
                          className="rounded-full bg-blue-50 px-4 py-2 text-sm font-semibold text-[#4F46E5]"
                        >
                          {themeName}
                        </span>
                      );
                    })}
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
                    value={openingDate || null}
                    fallback={t.notSpecified}
                  />

                  <InfoItem
                    icon="⏳"
                    label={t.deadline}
                    value={deadline || null}
                    fallback={t.notSpecified}
                  />

                  <InfoItem
                    icon="📢"
                    label={t.notification}
                    value={getDateValue(call.notificationDate) || null}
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
                        ? `${call.maxFileSizeMB} ${
                            currentLanguage === "fr" ? "Mo" : "MB"
                          }`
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

              {/* Formulaire de communication intégré à la manifestation */}
              <div className="border-t border-gray-100 pt-8">
                {isSubmissionOpen ? (
                  <>
                    <div className="mb-5 rounded-2xl bg-blue-50 p-6">
                      <h3 className="text-lg font-extrabold text-[#1E1B4B]">
                        {t.participateTitle}
                      </h3>

                      <p className="mt-2 text-sm leading-6 text-gray-600">
                        {t.participateText}
                      </p>
                    </div>

                    <CommunicationForm event={event} />
                  </>
                ) : (
                  <div className="rounded-xl bg-gray-50 p-5 text-center">
                    <p className="text-sm font-semibold text-gray-600">
                      {openingDate && today < openingDate
                        ? t.opensOn(openingDate)
                        : deadline && today > deadline
                          ? t.closed
                          : t.notOpen}
                    </p>
                  </div>
                )}
              </div>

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
