
"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";

import {
  CreditCard,
  CheckCircle2,
  Clock,
  ArrowLeft,
  ArrowRight,
  FileText,
  Wallet,
} from "lucide-react";

import Header from "@/components/layout/Header";
import Button from "@/components/ui/Button";
import useLanguage from "@/lib/useLanguage";

import { auth, db } from "@/lib/firebase";
import { doc, getDoc } from "firebase/firestore";

const REGISTRATION_ID_KEY = "annova-registration-id";

const translations = {
  fr: {
    title: "Paiement",
    subtitle: "Finalisez votre inscription à l'événement",
    back: "Retour aux détails",

    paymentMethod: "Mode de paiement",
    gatewayName: "SATIM",
    gatewayStatus: "Sélectionné",
    gatewayDescription: "Plateforme de paiement électronique",

    selectCard: "Sélectionnez votre carte",
    cib: "Carte CIB",
    cibDescription: "Paiement avec une carte interbancaire CIB",
    dahabia: "Carte EDAHABIA",
    dahabiaDescription:
      "Paiement avec une carte EDAHABIA d'Algérie Poste",

    confirm: "Continuer",
    processing: "Redirection...",

    missing: "Inscription introuvable",
    missingText:
      "Nous n'avons pas trouvé votre inscription. Veuillez recommencer.",
    goDashboard: "Retour au tableau de bord",

    alreadyPaid: "Cette inscription est déjà payée.",
    error: "Une erreur est survenue. Veuillez réessayer.",
    invalidAmount: "Le montant de l'inscription est invalide.",
    required: "Veuillez sélectionner une carte de paiement.",

    paid: "Paiement confirmé",
    loading: "Chargement...",
  },

  en: {
    title: "Payment",
    subtitle: "Complete your event registration",
    back: "Back to details",

    paymentMethod: "Payment Method",
    gatewayName: "SATIM",
    gatewayStatus: "Selected",
    gatewayDescription: "Electronic payment platform",

    selectCard: "Select your card",
    cib: "CIB Card",
    cibDescription: "Payment using a CIB interbank card",
    dahabia: "EDAHABIA Card",
    dahabiaDescription:
      "Payment using an Algérie Poste EDAHABIA card",

    confirm: "Continue",
    processing: "Redirecting...",

    missing: "Registration Not Found",
    missingText:
      "We could not find your registration. Please try again.",
    goDashboard: "Back to Dashboard",

    alreadyPaid: "This registration has already been paid.",
    error: "An error occurred. Please try again.",
    invalidAmount: "The registration amount is invalid.",
    required: "Please select a payment card.",

    paid: "Payment Confirmed",
    loading: "Loading...",
  },
};

const paymentMethods = [
  {
    id: "cib",
    labelKey: "cib",
    descriptionKey: "cibDescription",
    icon: CreditCard,
    route: "/participant/Payment/CIB",
  },
  {
    id: "dahabia",
    labelKey: "dahabia",
    descriptionKey: "dahabiaDescription",
    icon: Wallet,
    route: "/participant/Payment/Edahabia",
  },
];

export default function PaymentPage() {
  const router = useRouter();

  const { language, isLoaded } = useLanguage();

  const currentLanguage = language === "en" ? "en" : "fr";
  const t = translations[currentLanguage];

  const [registration, setRegistration] = useState(null);
  const [selectedMethod, setSelectedMethod] = useState("");
  const [loading, setLoading] = useState(false);
  const [pageLoading, setPageLoading] = useState(true);
  const [error, setError] = useState("");
  const [notFound, setNotFound] = useState(false);

  // Load registration from Firestore.
  useEffect(() => {
    if (!isLoaded) return;

    let isMounted = true;

    const loadRegistration = async () => {
      try {
        const params = new URLSearchParams(
          window.location.search
        );

        const queryId = params.get("id");

        const savedId = localStorage.getItem(
          REGISTRATION_ID_KEY
        );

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

        const registrationSnapshot = await getDoc(
          registrationRef
        );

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

        // A user may only pay for their own registration.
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
          setPageLoading(false);
          setNotFound(false);
        }
      } catch (err) {
        console.error("Error loading registration:", err);

        if (isMounted) {
          setError(t.error);
          setPageLoading(false);
        }
      }
    };

    loadRegistration();

    return () => {
      isMounted = false;
    };
  }, [isLoaded, currentLanguage, t.error]);

  // Registration amount.
  const amount = Number(registration?.fee);

  const isValidAmount =
    Number.isFinite(amount) && amount >= 0;

  // Check whether registration is already paid.
  const isAlreadyPaid =
    registration?.paymentStatus === "Paid" ||
    registration?.paymentStatus === "Simulated";

  // Navigate to the selected payment page.
  const handleContinue = () => {
    if (loading) return;

    setError("");

    if (!registration) {
      setError(t.missing);
      return;
    }

    if (isAlreadyPaid) {
      setError(t.alreadyPaid);
      return;
    }

    if (!selectedMethod) {
      setError(t.required);
      return;
    }

    if (!isValidAmount) {
      setError(t.invalidAmount);
      return;
    }

    const selectedPaymentMethod = paymentMethods.find(
      (method) => method.id === selectedMethod
    );

    if (!selectedPaymentMethod) {
      setError(t.error);
      return;
    }

    setLoading(true);

    const destination =
      `${selectedPaymentMethod.route}?id=` +
      encodeURIComponent(registration.id);

    router.push(destination);
  };

  // Loading state.
  if (!isLoaded || pageLoading) {
    return (
      <div className="payment-page annova-payment-page">
        <Header variant="participant" />

        <div className="details-missing">
          <Clock size={25} />
          <p>{t.loading}</p>
        </div>
      </div>
    );
  }

  // Registration not found.
  if (notFound || !registration) {
    return (
      <div
        className="payment-page annova-payment-page"
        lang={currentLanguage}
        dir="ltr"
      >
        <Header variant="participant" />

        <div className="details-missing">
          <div className="details-missing-icon">
            <FileText size={42} />
          </div>

          <h1>{t.missing}</h1>

          <p>{error || t.missingText}</p>

          <Button href="/profile">
            {t.goDashboard}
          </Button>
        </div>
      </div>
    );
  }

  return (
    <div
      className="payment-page annova-payment-page"
      lang={currentLanguage}
      dir="ltr"
    >
      <Header variant="participant" />

      <main className="payment-container annova-payment-container">

        {/* Back navigation */}
        <Link
          href={`/participant/RegistrationDetails?id=${encodeURIComponent(
            registration.id
          )}`}
          className="details-back"
        >
          <ArrowLeft size={18} />
          {t.back}
        </Link>

        {/* Page heading */}
        <div className="payment-heading">
          <h1 className="payment-title">
            {t.title}
          </h1>

          <p className="payment-subtitle">
            {t.subtitle}
          </p>
        </div>

        <div className="payment-grid annova-payment-grid">

          {/* Payment section */}
          <section className="payment-main">

            {/* Payment method card */}
            <div className="details-card">
              <h2>
                <CreditCard size={22} />
                {t.paymentMethod}
              </h2>

              {/* SATIM gateway */}
              <div className="payment-gateway">
                <div className="payment-gateway-header">

                  <div className="payment-gateway-logo">
                    <div className="payment-gateway-icon">
                      <CheckCircle2 size={23} />
                    </div>

                    <div>
                      <strong>{t.gatewayName}</strong>

                      <small>
                        {t.gatewayDescription}
                      </small>
                    </div>
                  </div>

                  <span className="payment-selected-badge">
                    {t.gatewayStatus}
                  </span>

                </div>
              </div>

              {/* Card selection */}
              <h3 className="payment-select-title">
                {t.selectCard}
              </h3>

              <div className="payment-card-options">
                {paymentMethods.map((method) => {
                  const MethodIcon = method.icon;

                  return (
                    <button
                      key={method.id}
                      type="button"
                      disabled={isAlreadyPaid || loading}
                      onClick={() => {
                        setSelectedMethod(method.id);
                        setError("");
                      }}
                      aria-pressed={
                        selectedMethod === method.id
                      }
                      className={`payment-method ${
                        selectedMethod === method.id
                          ? "selected"
                          : ""
                      }`}
                    >
                      <span className="payment-method-icon">
                        <MethodIcon size={27} />
                      </span>

                      <span className="payment-method-info">
                        <strong>
                          {t[method.labelKey]}
                        </strong>

                        <small>
                          {t[method.descriptionKey]}
                        </small>
                      </span>

                      <span className="payment-radio">
                        {selectedMethod === method.id && (
                          <CheckCircle2 size={20} />
                        )}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Error message */}
            {error && (
              <div
                className="payment-error"
                role="alert"
              >
                {error}
              </div>
            )}

            {/* Already paid */}
            {isAlreadyPaid && (
              <div className="payment-paid">
                <CheckCircle2 size={19} />
                {t.paid}
              </div>
            )}

            {/* Continue button */}
            <Button
              type="button"
              onClick={handleContinue}
              disabled={
                loading ||
                isAlreadyPaid ||
                !isValidAmount
              }
            >
              {loading ? (
                t.processing
              ) : (
                <>
                  {t.confirm}
                  <ArrowRight size={18} />
                </>
              )}
            </Button>

          </section>
        </div>
      </main>
    </div>
  );
}
