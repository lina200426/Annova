
"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";

import {
  CreditCard,
  ShieldCheck,
  LockKeyhole,
  ArrowLeft,
  CheckCircle2,
  XCircle,
  AlertTriangle,
  Building2,
} from "lucide-react";

import Header from "@/components/layout/Header";
import usePaymentSimulation from "@/components/payment/usePaymentSimulation";
import styles from "@/components/payment/PaymentMethod.module.css";

export default function CIBPaymentPage() {
  const router = useRouter();

  const {
    registration,
    pageLoading,
    loading,
    notFound,
    error,
    isAlreadyPaid,
    isValidAmount,
    transactionReference,
    currentLanguage,
    handleSimulation,
  } = usePaymentSimulation("cib");

  const isEnglish = currentLanguage === "en";

  const [card, setCard] = useState({
    number: "",
    expiry: "",
    cvv: "",
    holder: "",
  });

  const [formError, setFormError] = useState("");

  const registrationId =
    registration?.id ||
    (typeof window !== "undefined"
      ? new URLSearchParams(window.location.search).get("id")
      : null);

  const goBackToPayment = () => {
    if (registrationId) {
      router.push(
        `/participant/Payment?id=${encodeURIComponent(registrationId)}`
      );
    } else {
      router.push("/participant/Payment");
    }
  };

  const text = {
    title: isEnglish ? "CIB Secure Payment" : "Paiement sécurisé CIB",

    subtitle: isEnglish
      ? "Complete your registration payment"
      : "Finalisez le paiement de votre inscription",

    secure: isEnglish
      ? "Secure payment environment"
      : "Environnement de paiement sécurisé",

    reference: isEnglish
      ? "Transaction reference"
      : "Référence de transaction",

    back: isEnglish
      ? "Back to payment methods"
      : "Retour aux moyens de paiement",

    alreadyPaid: isEnglish
      ? "This registration is already paid."
      : "Cette inscription est déjà payée.",

    result: isEnglish
      ? "View payment result"
      : "Voir le résultat du paiement",

    loading: isEnglish ? "Loading..." : "Chargement...",

    processing: isEnglish
      ? "Processing payment..."
      : "Traitement du paiement...",

    missing: isEnglish
      ? "Registration not found."
      : "Inscription introuvable.",

    invalid: isEnglish
      ? "Invalid payment amount."
      : "Montant du paiement invalide.",

    cardNumber: isEnglish ? "Card number" : "Numéro de carte",

    expiry: isEnglish ? "Expiry date" : "Date d'expiration",

    cvv: "CVV2",

    holder: isEnglish ? "Cardholder name" : "Nom du titulaire",

    placeholderNumber: "0000 0000 0000 0000",
    placeholderExpiry: "MM/AA",
    placeholderCvv: "123",
    placeholderHolder: "NOM PRENOM",

    validate: isEnglish ? "Pay" : "Payer",

    invalidCard: isEnglish
      ? "Invalid card information. Enter a 16-digit number, a valid expiry date, and a 3-digit CVV."
      : "Informations de carte invalides. Entrez un numéro de 16 chiffres, une date d'expiration valide et un CVV de 3 chiffres.",

    cardRequired: isEnglish
      ? "Please complete all card fields."
      : "Veuillez remplir tous les champs de la carte.",
  };

  const formatCardNumber = (value) =>
    value
      .replace(/\D/g, "")
      .slice(0, 16)
      .replace(/(\d{4})(?=\d)/g, "$1 ");

  const formatExpiry = (value) => {
    const digits = value.replace(/\D/g, "").slice(0, 4);

    return digits.length > 2
      ? `${digits.slice(0, 2)}/${digits.slice(2)}`
      : digits;
  };

  const updateCard = (event) => {
    const { name, value } = event.target;

    setCard((previous) => ({
      ...previous,
      [name]: value,
    }));

    setFormError("");
  };

  const validateCard = () => {
    const normalizedNumber = card.number.replace(/\D/g, "");
    const normalizedExpiry = card.expiry;
    const normalizedCvv = card.cvv.replace(/\D/g, "");
    const normalizedHolder = card.holder.trim();

    if (!/^\d{16}$/.test(normalizedNumber)) return false;

    if (!/^(0[1-9]|1[0-2])\/\d{2}$/.test(normalizedExpiry)) {
      return false;
    }

    const [month, year] = normalizedExpiry.split("/");
    const expiryMonth = Number(month);
    const expiryYear = 2000 + Number(year);

    const now = new Date();
    const currentMonth = now.getMonth() + 1;
    const currentYear = now.getFullYear();

    if (
      expiryYear < currentYear ||
      (expiryYear === currentYear && expiryMonth < currentMonth)
    ) {
      return false;
    }

    if (!/^\d{3}$/.test(normalizedCvv)) return false;

    if (normalizedHolder.length < 2) return false;

    return true;
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    setFormError("");

    if (
      !card.number.trim() ||
      !card.expiry.trim() ||
      !card.cvv.trim() ||
      !card.holder.trim()
    ) {
      setFormError(text.cardRequired);
      return;
    }

    if (!isValidAmount || isAlreadyPaid || loading) return;

    if (!validateCard()) {
      setFormError(text.invalidCard);
      await handleSimulation("failure");
      return;
    }

    await handleSimulation("success");
  };

  if (pageLoading) {
    return (
      <main className={styles.page}>
        <Header variant="participant" />
        <div className={styles.state}>{text.loading}</div>
      </main>
    );
  }

  if (notFound || !registration) {
    return (
      <main className={styles.page}>
        <Header variant="participant" />

        <div className={styles.state}>
          <AlertTriangle size={36} />
          <h2>{text.missing}</h2>

          <button
            type="button"
            onClick={goBackToPayment}
            className={styles.backLink}
          >
            <ArrowLeft size={18} />
            {text.back}
          </button>
        </div>
      </main>
    );
  }

  return (
    <main className={`${styles.page} ${styles.cibTheme}`}>
      <Header variant="participant" />

      <div className={styles.container}>
        <button
          type="button"
          onClick={goBackToPayment}
          className={styles.backLink}
        >
          <ArrowLeft size={18} />
          {text.back}
        </button>

        <div className={styles.cibHeading}>
          <div className={styles.cibLogo}>
            <Building2 size={25} />
            <span>CIB</span>
          </div>

          <div>
            <h1>{text.title}</h1>
            <p>{text.subtitle}</p>
          </div>
        </div>

        <div className={styles.cibLayout}>
          <section className={styles.cibMainCard}>
            <div className={styles.cibCardVisual}>
              <div className={styles.cardTop}>
                <span>CIB</span>
                <CreditCard size={27} />
              </div>

              <div className={styles.cardChip} />

              <p className={styles.cardNumber}>
                •••• •••• •••• ••••
              </p>

              <div className={styles.cardBottom}>
                <span>UBMA NOVA</span>
                <span>CIB</span>
              </div>
            </div>

            <div className={styles.secureLine}>
              <ShieldCheck size={18} />
              <span>{text.secure}</span>
              <LockKeyhole size={16} />
            </div>

            <form
              className={styles.paymentForm}
              onSubmit={handleSubmit}
            >
              <div className={styles.paymentInputGroup}>
                <label htmlFor="cibCardNumber">
                  {text.cardNumber}
                </label>

                <input
                  id="cibCardNumber"
                  name="number"
                  type="text"
                  inputMode="numeric"
                  autoComplete="off"
                  placeholder={text.placeholderNumber}
                  value={formatCardNumber(card.number)}
                  onChange={(event) => {
                    const value = event.target.value
                      .replace(/\D/g, "")
                      .slice(0, 16);

                    setCard((previous) => ({
                      ...previous,
                      number: value,
                    }));

                    setFormError("");
                  }}
                  maxLength={19}
                  disabled={loading || isAlreadyPaid}
                />
              </div>

              <div className={styles.paymentInputRow}>
                <div className={styles.paymentInputGroup}>
                  <label htmlFor="cibExpiry">{text.expiry}</label>

                  <input
                    id="cibExpiry"
                    name="expiry"
                    type="text"
                    inputMode="numeric"
                    autoComplete="off"
                    placeholder={text.placeholderExpiry}
                    value={card.expiry}
                    onChange={(event) => {
                      setCard((previous) => ({
                        ...previous,
                        expiry: formatExpiry(event.target.value),
                      }));

                      setFormError("");
                    }}
                    maxLength={5}
                    disabled={loading || isAlreadyPaid}
                  />
                </div>

                <div className={styles.paymentInputGroup}>
                  <label htmlFor="cibCvv">{text.cvv}</label>

                  <input
                    id="cibCvv"
                    name="cvv"
                    type="password"
                    inputMode="numeric"
                    autoComplete="off"
                    placeholder={text.placeholderCvv}
                    value={card.cvv}
                    onChange={(event) => {
                      const value = event.target.value
                        .replace(/\D/g, "")
                        .slice(0, 3);

                      setCard((previous) => ({
                        ...previous,
                        cvv: value,
                      }));

                      setFormError("");
                    }}
                    maxLength={3}
                    disabled={loading || isAlreadyPaid}
                  />
                </div>
              </div>

              <div className={styles.paymentInputGroup}>
                <label htmlFor="cibHolder">{text.holder}</label>

                <input
                  id="cibHolder"
                  name="holder"
                  type="text"
                  autoComplete="off"
                  placeholder={text.placeholderHolder}
                  value={card.holder}
                  onChange={updateCard}
                  disabled={loading || isAlreadyPaid}
                />
              </div>

              <div className={styles.transactionReference}>
                <span>{text.reference}</span>
                <strong>{transactionReference || "—"}</strong>
              </div>

              {(formError || error) && (
                <div className={styles.errorMessage} role="alert">
                  <XCircle size={19} />
                  <span>{formError || error}</span>
                </div>
              )}

              {isAlreadyPaid ? (
                <div className={styles.successNotice}>
                  <CheckCircle2 size={21} />

                  <div>
                    <strong>{text.alreadyPaid}</strong>

                    <Link
                      href={`/participant/PaymentResult?id=${encodeURIComponent(
                        registrationId
                      )}`}
                    >
                      {text.result}
                    </Link>
                  </div>
                </div>
              ) : (
                <button
                  type="submit"
                  className={styles.cibSuccessButton}
                  disabled={loading || !isValidAmount}
                >
                  <LockKeyhole size={17} />
                  {loading ? text.processing : text.validate}
                </button>
              )}

              {!isValidAmount && (
                <p className={styles.errorMessage}>
                  {text.invalid}
                </p>
              )}
            </form>
          </section>
        </div>
      </div>
    </main>
  );
}
