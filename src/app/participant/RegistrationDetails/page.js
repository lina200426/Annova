
"use client";

import { Suspense, useEffect, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";

import {
  FileText,
  GraduationCap,
  UserRound,
  CreditCard,
  CalendarDays,
  MapPin,
  Mail,
  Building2,
  BookOpen,
  ArrowLeft,
  ArrowRight,
  Info,
  CheckCircle2,
  Clock,
  Monitor,
  Users,
  Percent,
  ShieldCheck,
} from "lucide-react";

import Header from "@/components/layout/Header";
import Button from "@/components/ui/Button";
import useLanguage from "../../../lib/useLanguage";

import { auth, db } from "@/lib/firebase";
import { doc, getDoc } from "firebase/firestore";

const REGISTRATION_ID_KEY = "annova-registration-id";

const translations = {
  fr: {
    title: "Détails de l'inscription",
    subtitle:
      "Vérifiez les informations de votre inscription avant de procéder au paiement.",
    
    eventInfo: "Informations de l'événement",
    participantInfo: "Informations du participant",
    paymentInfo: "Résumé du paiement",
    event: "Événement",
    date: "Date",
    location: "Lieu",
    name: "Nom complet",
    email: "Adresse e-mail",
    university: "Institution",
    department: "Département",
    level: "Niveau académique",
    category: "Catégorie de participation",
    participationMode: "Mode de participation",
    amount: "Montant à payer",
    originalPrice: "Prix initial",
    discount: "Réduction",
    discountAmount: "Montant de la réduction",
    finalPrice: "Prix final",
    consent: "Consentement à l'utilisation des données personnelles",
    accepted: "Accepté",
    notAccepted: "Non accepté",
    onsite: "Présentiel",
    online: "En ligne",
    status: "Statut de l'inscription",
    paymentStatus: "Statut du paiement",
    pending: "En attente de paiement",
    notPaid: "Non payé",
    paid: "Payé",
    confirmed: "Confirmée",
    cancelled: "Annulée",
    continue: "Procéder au paiement",
    edit: "Retour à l'inscription",
    notice:
      "Veuillez vérifier attentivement vos informations. Vous pourrez continuer vers le paiement si tout est correct.",
    missing: "Inscription introuvable",
    missingText:
      "Impossible de retrouver les détails de votre inscription. Veuillez recommencer votre inscription.",
    dashboard: "Retour au tableau de bord",
    loading: "Chargement...",
    notSpecified: "Non spécifié",
    presenter: "Présentateur",
    attendee: "Auditeur",
    student: "Étudiant",
    licence: "Licence",
    master: "Master",
    doctorate: "Doctorat",
    teacher: "Enseignant",
    other: "Autre",
    footer:
      "UBMA NOVA — Plateforme de gestion des événements scientifiques",
    eventDefault: "Événement scientifique",
    registrationError:
      "Une erreur est survenue lors du chargement de votre inscription.",
    guest: "Visiteur",
    registered: "Utilisateur inscrit",
    percent: "%",
  },

  en: {
    title: "Registration Details",
    subtitle:
      "Review your registration information before proceeding to payment.",
  
    eventInfo: "Event Information",
    participantInfo: "Participant Information",
    paymentInfo: "Payment Summary",
    event: "Event",
    date: "Date",
    location: "Location",
    name: "Full Name",
    email: "Email Address",
    university: "Institution",
    department: "Department",
    level: "Academic Level",
    category: "Participation Category",
    participationMode: "Participation Mode",
    amount: "Amount to Pay",
    originalPrice: "Original Price",
    discount: "Discount",
    discountAmount: "Discount Amount",
    finalPrice: "Final Price",
    consent: "Consent to the use of personal data",
    accepted: "Accepted",
    notAccepted: "Not accepted",
    onsite: "In Person",
    online: "Online",
    status: "Registration Status",
    paymentStatus: "Payment Status",
    pending: "Pending Payment",
    notPaid: "Not Paid",
    paid: "Paid",
    confirmed: "Confirmed",
    cancelled: "Cancelled",
    continue: "Proceed to Payment",
    edit: "Back to Registration",
    notice:
      "Please carefully review your information. You can proceed to payment if everything is correct.",
    missing: "Registration Not Found",
    missingText:
      "We could not find your registration details. Please start your registration again.",
    dashboard: "Back to Dashboard",
    loading: "Loading...",
    notSpecified: "Not specified",
    presenter: "Presenter",
    attendee: "Auditor",
    student: "Student",
    licence: "Bachelor's Degree",
    master: "Master's Degree",
    doctorate: "Doctorate",
    teacher: "Teacher",
    other: "Other",
    footer: "UBMA NOVA — Scientific Events Management Platform",
    eventDefault: "Scientific Event",
    registrationError:
      "An error occurred while loading your registration.",
    guest: "Guest",
    registered: "Registered User",
    percent: "%",
  },
};

function formatAmount(amount, language) {
  return new Intl.NumberFormat(
    language === "en" ? "en-US" : "fr-FR"
  ).format(amount);
}

function RegistrationDetailsContent() {
  const { language } = useLanguage();

  const currentLanguage = language === "en" ? "en" : "fr";
  const t = translations[currentLanguage];

  const searchParams = useSearchParams();

  const [registration, setRegistration] = useState(null);
  const [pageLoading, setPageLoading] = useState(true);
  const [notFound, setNotFound] = useState(false);
  const [error, setError] = useState(false);

  // Retrieve registration from Firestore.
  useEffect(() => {
    let isMounted = true;

    const loadRegistration = async () => {
      try {
        const queryId = searchParams.get("id");
        const savedId = localStorage.getItem(REGISTRATION_ID_KEY);
        const registrationId = queryId || savedId;

        if (!registrationId) {
          if (isMounted) {
            setNotFound(true);
            setPageLoading(false);
          }
          return;
        }

        const registrationRef = doc(
          db,
          "registrations",
          registrationId
        );

        const registrationSnapshot = await getDoc(registrationRef);

        if (!registrationSnapshot.exists()) {
          if (isMounted) {
            setNotFound(true);
            setPageLoading(false);
          }
          return;
        }

        const registrationData = {
          id: registrationSnapshot.id,
          ...registrationSnapshot.data(),
        };

        // A user may only open their own registration.
        const currentUser = auth.currentUser;

        if (
          !currentUser ||
          registrationData.participantId !== currentUser.uid
        ) {
          if (isMounted) {
            setNotFound(true);
            setPageLoading(false);
          }
          return;
        }

        if (isMounted) {
          setRegistration(registrationData);
          setNotFound(false);
          setPageLoading(false);
        }
      } catch (err) {
        console.error("Error loading registration:", err);

        if (isMounted) {
          setError(true);
          setPageLoading(false);
        }
      }
    };

    loadRegistration();

    return () => {
      isMounted = false;
    };
  }, [searchParams]);

  // Loading state.
  if (pageLoading) {
    return (
      <div className="details-page annova-details-page">
        <Header variant="participant" />

        <div className="details-loading">
          <Clock size={25} />
          <p>{t.loading}</p>
        </div>
      </div>
    );
  }

  // Registration not found or Firestore error.
  if (notFound || error || !registration) {
    return (
      <div
        className="details-page annova-details-page"
        lang={currentLanguage}
        dir="ltr"
      >
        <Header variant="participant" />

        <div className="details-missing">
          <div className="details-missing-icon">
            <FileText size={42} />
          </div>

          <h1>{t.missing}</h1>

          <p>
            {error ? t.registrationError : t.missingText}
          </p>

          <Button href="/profile">
            {t.dashboard}
          </Button>
        </div>
      </div>
    );
  }

  // Registration data.
  const participant = registration.participant || {};
  const event = registration.event || {};
  const pricing = registration.pricing || {};

  // Support both the new and old registration fields.
  const fullName =
    participant.firstName || participant.lastName
      ? `${participant.firstName || ""} ${participant.lastName || ""}`.trim()
      : participant.fullName || "—";

  const institution =
    participant.institution || participant.university || "—";

  // Category translations.
  const categoryLabels = {
    presenter: t.presenter,
    attendee: t.attendee,
    student: t.student,
  };

  // Academic level translations.
  const levelLabels = {
    Licence: t.licence,
    Master: t.master,
    Doctorat: t.doctorate,
    Doctorate: t.doctorate,
    Teacher: t.teacher,
    Other: t.other,
  };

  // Participation mode translations.
  const participationModeLabels = {
    onsite: t.onsite,
    online: t.online,
    "Présentiel": t.onsite,
    "En ligne": t.online,
    "In Person": t.onsite,
    Online: t.online,
  };

  // Registration status translations.
  const registrationStatusLabels = {
    "Pending Payment": t.pending,
    Pending: t.pending,
    Confirmed: t.confirmed,
    Cancelled: t.cancelled,
  };

  // Payment status translations.
  const paymentStatusLabels = {
    Pending: t.notPaid,
    Paid: t.paid,
    Simulated: t.paid,
  };

  // Pricing values.
  const finalPriceValue = Number(
    pricing.finalPrice ?? registration.fee
  );

  const originalPriceValue = Number(
    pricing.basePrice ?? finalPriceValue
  );

  const discountAmountValue = Number(
    pricing.discountAmount ?? 0
  );

  const discountPercentValue = Number(
    pricing.discountPercent ?? 0
  );

  const validAmount =
    Number.isFinite(finalPriceValue) && finalPriceValue >= 0;

  const validOriginalPrice =
    Number.isFinite(originalPriceValue) &&
    originalPriceValue >= 0;

  const validDiscountAmount =
    Number.isFinite(discountAmountValue) &&
    discountAmountValue >= 0;

  const isPaid =
    registration.paymentStatus === "Paid" ||
    registration.paymentStatus === "Simulated";

  const participationMode =
    registration.participationMode ||
    registration.mode ||
    "";

  const consentAccepted =
    registration.consent ??
    participant.consent ??
    participant.dataConsent;

  return (
    <div
      className="details-page annova-details-page"
      lang={currentLanguage}
      dir="ltr"
    >
      <Header variant="participant" />

      <main className="details-container annova-details-container">

        {/* Back navigation */}
        <Link
          href="/profile"
          className="details-back"
        >
          <ArrowLeft size={18} />
          {t.back}
        </Link>

        {/* Page heading */}
        <div className="details-heading annova-details-heading">
          <h1 className="details-title">{t.title}</h1>

          <p className="details-subtitle">{t.subtitle}</p>
        </div>

        {/* Information notice */}
        <div className="details-notice annova-details-notice">
          <Info size={19} />
          <span>{t.notice}</span>
        </div>

        <div className="details-grid annova-details-grid">
          <div>

            {/* Event information */}
            <section className="details-card annova-details-card">
              <h2>
                <GraduationCap size={22} />
                {t.eventInfo}
              </h2>

              <div className="details-info-row">
                <span>
                  <BookOpen size={17} />
                  {t.event}
                </span>

                <strong>
                  {event.name || t.eventDefault}
                </strong>
              </div>

              <div className="details-info-row">
                <span>
                  <CalendarDays size={17} />
                  {t.date}
                </span>

                <strong>
                  {event.date || t.notSpecified}
                </strong>
              </div>

              <div className="details-info-row">
                <span>
                  <MapPin size={17} />
                  {t.location}
                </span>

                <strong>
                  {event.location || t.notSpecified}
                </strong>
              </div>
            </section>

            {/* Participant information */}
            <section className="details-card annova-details-card">
              <h2>
                <UserRound size={22} />
                {t.participantInfo}
              </h2>

              <div className="details-info-row">
                <span>
                  <UserRound size={17} />
                  {t.name}
                </span>

                <strong>{fullName}</strong>
              </div>

              <div className="details-info-row">
                <span>
                  <Mail size={17} />
                  {t.email}
                </span>

                <strong>
                  {participant.email || "—"}
                </strong>
              </div>

              <div className="details-info-row">
                <span>
                  <Building2 size={17} />
                  {t.university}
                </span>

                <strong>{institution}</strong>
              </div>

              <div className="details-info-row">
                <span>
                  <Building2 size={17} />
                  {t.department}
                </span>

                <strong>
                  {participant.department || "—"}
                </strong>
              </div>

              {/* Academic level */}
              {participant.academicLevel && (
                <div className="details-info-row">
                  <span>
                    <BookOpen size={17} />
                    {t.level}
                  </span>

                  <strong>
                    {levelLabels[participant.academicLevel] ||
                      participant.academicLevel}
                  </strong>
                </div>
              )}

              {/* Participation mode */}
              <div className="details-info-row">
                <span>
                  {participationMode === "online" ||
                  participationMode === "En ligne" ? (
                    <Monitor size={17} />
                  ) : (
                    <Users size={17} />
                  )}
                  {t.participationMode}
                </span>

                <strong>
                  {participationModeLabels[participationMode] ||
                    participationMode ||
                    t.notSpecified}
                </strong>
              </div>

              {/* Participant type */}
              <div className="details-info-row">
                <span>
                  <UserRound size={17} />
                  {currentLanguage === "fr"
                    ? "Type de participant"
                    : "Participant Type"}
                </span>

                <strong>
                  {registration.participantType === "guest"
                    ? t.guest
                    : t.registered}
                </strong>
              </div>

              {/* Personal data consent */}
              {consentAccepted !== undefined && (
                <div className="details-info-row">
                  <span>
                    <ShieldCheck size={17} />
                    {t.consent}
                  </span>

                  <strong>
                    {consentAccepted === true
                      ? t.accepted
                      : t.notAccepted}
                  </strong>
                </div>
              )}
            </section>
          </div>

          {/* Payment summary */}
          <aside>
            <section className="details-card annova-details-card">
              <h2>
                <CreditCard size={22} />
                {t.paymentInfo}
              </h2>

              {/* Category */}
              <div className="details-info-row">
                <span>{t.category}</span>

                <strong>
                  {categoryLabels[registration.category] ||
                    registration.category ||
                    "—"}
                </strong>
              </div>

              {/* Registration status */}
              <div className="details-info-row">
                <span>{t.status}</span>

                <strong className="details-status">
                  {registrationStatusLabels[
                    registration.registrationStatus
                  ] ||
                    registration.registrationStatus ||
                    t.pending}
                </strong>
              </div>

              {/* Payment status */}
              <div className="details-info-row">
                <span>{t.paymentStatus}</span>

                <strong>
                  {paymentStatusLabels[
                    registration.paymentStatus
                  ] ||
                    registration.paymentStatus ||
                    t.notPaid}
                </strong>
              </div>

              {/* Price details */}
              {validOriginalPrice && (
                <div className="details-info-row">
                  <span>{t.originalPrice}</span>

                  <strong>
                    {formatAmount(
                      originalPriceValue,
                      currentLanguage
                    )}{" "}
                    {pricing.currency || registration.currency || "DZD"}
                  </strong>
                </div>
              )}

              {/* Discount percentage */}
              {discountPercentValue > 0 && (
                <div className="details-info-row">
                  <span>
                    <Percent size={16} />
                    {t.discount}
                  </span>

                  <strong>
                    {formatAmount(
                      discountPercentValue,
                      currentLanguage
                    )}
                    {t.percent}
                  </strong>
                </div>
              )}

              {/* Discount amount */}
              {validDiscountAmount &&
                discountAmountValue > 0 && (
                  <div className="details-info-row">
                    <span>{t.discountAmount}</span>

                    <strong>
                      -{" "}
                      {formatAmount(
                        discountAmountValue,
                        currentLanguage
                      )}{" "}
                      {pricing.currency ||
                        registration.currency ||
                        "DZD"}
                    </strong>
                  </div>
                )}

              {/* Final amount */}
              <div className="details-total">
                <p>{t.finalPrice}</p>

                <strong>
                  {validAmount
                    ? `${formatAmount(
                        finalPriceValue,
                        currentLanguage
                      )} ${
                        pricing.currency ||
                        registration.currency ||
                        "DZD"
                      }`
                    : "—"}
                </strong>
              </div>

              {/* Action buttons */}
              <div className="details-actions">
                <Button
                  href="/participant/Registration"
                  variant="outline"
                >
                  {t.edit}
                </Button>

                <Button
                  href={`/participant/Payment?id=${encodeURIComponent(
                    registration.id
                  )}`}
                  disabled={isPaid || !validAmount}
                >
                  {isPaid ? (
                    <>
                      <CheckCircle2 size={18} />
                      {t.paid}
                    </>
                  ) : (
                    <>
                      {t.continue}
                      <ArrowRight size={18} />
                    </>
                  )}
                </Button>
              </div>
            </section>
          </aside>
        </div>

        {/* Footer */}
        <footer className="registration-footer">
          {t.footer}
        </footer>
      </main>
    </div>
  );
}

export default function RegistrationDetailsPage() {
  return (
    <Suspense fallback={null}>
      <RegistrationDetailsContent />
    </Suspense>
  );
}
