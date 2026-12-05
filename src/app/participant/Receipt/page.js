
"use client";

import { useEffect, useState } from "react";
import Link from "next/link";

import { onAuthStateChanged } from "firebase/auth";
import { doc, getDoc } from "firebase/firestore";

import { auth, db } from "@/lib/firebase";
import Header from "@/components/layout/Header";
import useLanguage from "@/lib/useLanguage";

export default function ReceiptPage() {
  const { language, isLoaded } = useLanguage();

  const [receipt, setReceipt] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const en = language === "en";

  useEffect(() => {
    if (!isLoaded) return;

    let cancelled = false;

    const loadReceipt = async (user) => {
      try {
        setLoading(true);
        setError("");
        setReceipt(null);

        if (!user) {
          throw new Error("unauthorized");
        }

        const params = new URLSearchParams(window.location.search);
        const registrationId = params.get("id");

        if (!registrationId) {
          throw new Error("not-found");
        }

        // 1. Get registration from Firestore
        const registrationRef = doc(
          db,
          "registrations",
          registrationId
        );

        const registrationSnap = await getDoc(registrationRef);

        if (!registrationSnap.exists()) {
          throw new Error("not-found");
        }

        const registration = {
          id: registrationSnap.id,
          ...registrationSnap.data(),
        };

        // 2. Verify registration ownership
        if (registration.participantId !== user.uid) {
          throw new Error("unauthorized");
        }

        // 3. Verify payment status
        const paymentStatus = registration.paymentStatus;

        if (
          paymentStatus !== "Paid" &&
          paymentStatus !== "Simulated"
        ) {
          throw new Error("unpaid");
        }

        const paymentId =
          registration.payment?.id ||
          registration.payment?.transactionReference;

        if (!paymentId) {
          throw new Error("payment-not-found");
        }

        // 4. Get payment document from Firestore
        const paymentRef = doc(db, "payments", paymentId);
        const paymentSnap = await getDoc(paymentRef);

        if (!paymentSnap.exists()) {
          throw new Error("payment-not-found");
        }

        const payment = {
          id: paymentSnap.id,
          ...paymentSnap.data(),
        };

        // 5. Verify that payment belongs to this registration
        if (
          payment.registrationId !== registrationId ||
          !["PAID", "SIMULATED"].includes(payment.status)
        ) {
          throw new Error("invalid-payment");
        }

        // 6. Get receipt document from Firestore
        const receiptId =
          registration.receiptId ||
          `receipt_${registrationId}`;

        const receiptRef = doc(db, "receipts", receiptId);
        const receiptSnap = await getDoc(receiptRef);

        if (!receiptSnap.exists()) {
          throw new Error("receipt-not-found");
        }

        const receiptData = receiptSnap.data();

        // 7. Verify receipt association
        if (receiptData.registrationId !== registrationId) {
          throw new Error("invalid-receipt");
        }

        if (!cancelled) {
          setReceipt({
            receiptId: receiptSnap.id,
            registration,
            payment,
            receiptData,
          });
        }
      } catch (err) {
        console.error("Receipt loading error:", err);

        if (!cancelled) {
          setError(err.message || "unknown");
        }
      } finally {
        if (!cancelled) {
          setLoading(false);
        }
      }
    };

    const unsubscribe = onAuthStateChanged(auth, (user) => {
      loadReceipt(user);
    });

    return () => {
      cancelled = true;
      unsubscribe();
    };
  }, [isLoaded]);

  const formatDate = (date) => {
    if (!date) return "—";

    let value;

    if (date?.toDate) {
      value = date.toDate();
    } else if (date instanceof Date) {
      value = date;
    } else {
      value = new Date(date);
    }

    if (Number.isNaN(value.getTime())) return "—";

    return value.toLocaleString(en ? "en-US" : "fr-FR");
  };

  const handlePrint = () => {
    window.print();
  };

  const getErrorMessage = () => {
    switch (error) {
      case "unauthorized":
        return en
          ? "You are not authorized to view this receipt. Please sign in with the account used for registration."
          : "Vous n'êtes pas autorisé à consulter ce reçu. Connectez-vous avec le compte utilisé pour l'inscription.";

      case "not-found":
        return en
          ? "The requested registration could not be found."
          : "L'inscription demandée est introuvable.";

      case "unpaid":
        return en
          ? "This registration has no confirmed payment."
          : "Aucun paiement confirmé n'est associé à cette inscription.";

      case "payment-not-found":
        return en
          ? "The payment transaction could not be found."
          : "La transaction de paiement est introuvable.";

      case "invalid-payment":
        return en
          ? "The payment information could not be verified."
          : "Les informations du paiement n'ont pas pu être vérifiées.";

      case "receipt-not-found":
        return en
          ? "The receipt has not been generated yet."
          : "Le reçu n'a pas encore été généré.";

      case "invalid-receipt":
        return en
          ? "The receipt does not match this registration."
          : "Le reçu ne correspond pas à cette inscription.";

      default:
        return en
          ? "An error occurred while loading the receipt."
          : "Une erreur est survenue lors du chargement du reçu.";
    }
  };

  if (!isLoaded || loading) {
    return (
      <div className="min-h-screen bg-slate-100">
        <Header variant="participant" />
        <main className="annova-content flex min-h-[60vh] items-center justify-center">
          <p className="text-slate-600">
            {en ? "Loading receipt..." : "Chargement du reçu..."}
          </p>
        </main>
      </div>
    );
  }

  if (error || !receipt) {
    return (
      <div className="min-h-screen bg-slate-100">
        <Header variant="participant" />

        <main className="annova-content mx-auto max-w-3xl p-8">
          <div className="rounded-2xl border bg-white p-8 shadow-sm">
            <h1 className="text-2xl font-bold text-slate-900">
              {en ? "Receipt unavailable" : "Reçu indisponible"}
            </h1>

            <p className="mt-3 text-slate-600">
              {getErrorMessage()}
            </p>

            <Link
              href="/participant/Documents"
              className="mt-6 inline-block rounded-lg bg-teal-700 px-5 py-2 text-white hover:bg-teal-800"
            >
              ← {en ? "My documents" : "Mes documents"}
            </Link>
          </div>
        </main>
      </div>
    );
  }

  const { registration, payment, receiptData, receiptId } = receipt;

  const participantName =
    receiptData.participantName ||
    registration.participant?.fullName ||
    "—";

  const participantEmail =
    receiptData.participantEmail ||
    registration.participant?.email ||
    "—";

  const eventName =
    receiptData.eventName ||
    registration.event?.name ||
    "—";

  const amount =
    receiptData.amount ?? payment.amount ?? registration.pricing?.finalPrice ?? 0;

  const currency =
    receiptData.currency ||
    payment.currency ||
    registration.pricing?.currency ||
    "DZD";

  const paymentMethod =
    receiptData.paymentMethod ||
    payment.method ||
    registration.payment?.method ||
    "—";

  const transactionReference =
    receiptData.transactionReference ||
    payment.transactionReference ||
    payment.id;

  const paymentDate =
    receiptData.createdAt ||
    payment.createdAt;

  return (
    <div className="min-h-screen bg-slate-100">
      <Header variant="participant" />

      <main className="annova-content annova-document-page">
        {/* Page actions */}
        <div className="annova-document-toolbar print:hidden">
          <Link
            href="/participant/Documents"
            className="text-teal-700 hover:underline"
          >
            ← {en ? "My documents" : "Mes documents"}
          </Link>

          <button
            onClick={handlePrint}
            className="annova-action-button"
          >
            {en ? "Print / Save PDF" : "Imprimer / Enregistrer en PDF"}
          </button>
        </div>

        {/* Receipt */}
        <article className="annova-document-sheet print:rounded-none print:border-0 print:shadow-none">

          {/* Header */}
          <div className="document-brand-header text-center">
            <p className="text-sm font-bold tracking-[0.25em] text-teal-700">
              UBMA NOVA
            </p>

            <h1 className="mt-3 text-3xl font-bold text-slate-900">
              {en ? "Payment receipt" : "Reçu de paiement"}
            </h1>

            <p className="mt-2 text-sm text-slate-500">
              {en
                ? "Official proof of payment"
                : "Justificatif de paiement"}
            </p>

            <div className="mt-4 inline-flex items-center gap-2 rounded-full bg-emerald-50 px-4 py-2 text-sm font-semibold text-emerald-700">
              <span className="h-2 w-2 rounded-full bg-emerald-500" />
              {en ? "PAYMENT CONFIRMED" : "PAIEMENT CONFIRMÉ"}
            </div>
          </div>

          <div className="document-body">
          {/* Receipt information */}
          <section className="mt-2">
            <h2 className="document-section-title">
              {en ? "Receipt information" : "Informations du reçu"}
            </h2>

            <dl className="grid gap-5 sm:grid-cols-2">
              <ReceiptField
                label={en ? "Receipt ID" : "N° du reçu"}
                value={receiptId}
              />

              <ReceiptField
                label={en ? "Registration ID" : "N° d'inscription"}
                value={registration.id}
              />

              <ReceiptField
                label={en ? "Transaction reference" : "Référence de transaction"}
                value={transactionReference}
              />

              <ReceiptField
                label={en ? "Payment date" : "Date de paiement"}
                value={formatDate(paymentDate)}
              />
            </dl>
          </section>

          <div className="my-7 border-t" />

          {/* Participant information */}
          <section>
            <h2 className="document-section-title">
              {en ? "Participant information" : "Informations du participant"}
            </h2>

            <dl className="grid gap-5 sm:grid-cols-2">
              <ReceiptField
                label={en ? "Full name" : "Nom complet"}
                value={participantName}
              />

              <ReceiptField
                label={en ? "Email" : "E-mail"}
                value={participantEmail}
              />
            </dl>
          </section>

          <div className="my-7 border-t" />

          {/* Event information */}
          <section>
            <h2 className="document-section-title">
              {en ? "Event information" : "Informations sur l'événement"}
            </h2>

            <dl className="grid gap-5 sm:grid-cols-2">
              <ReceiptField
                label={en ? "Event" : "Événement"}
                value={eventName}
              />

              <ReceiptField
                label={en ? "Category" : "Catégorie"}
                value={registration.category}
              />

              <ReceiptField
                label={en ? "Participation mode" : "Mode de participation"}
                value={registration.participationMode}
              />
            </dl>
          </section>

          <div className="my-7 border-t" />

          {/* Payment information */}
          <section>
            <h2 className="document-section-title">
              {en ? "Payment information" : "Informations de paiement"}
            </h2>

            <dl className="grid gap-5 sm:grid-cols-2">
              <ReceiptField
                label={en ? "Payment method" : "Mode de paiement"}
                value={paymentMethod}
              />

              <ReceiptField
                label={en ? "Payment gateway" : "Passerelle de paiement"}
                value={payment.gateway || "SATIM"}
              />
            </dl>
          </section>

          {/* Amount */}
          <div className="mt-8 flex flex-wrap items-center justify-between gap-3 rounded-xl bg-slate-50 p-5">
            <span className="font-semibold text-slate-700">
              {en ? "Total amount paid" : "Montant total payé"}
            </span>

            <strong className="text-2xl text-teal-800">
              {Number(amount).toLocaleString(
                en ? "en-US" : "fr-FR"
              )}{" "}
              {currency}
            </strong>
          </div>

          {/* Footer */}
          <div className="mt-8 border-t pt-6 text-center">
            <p className="text-sm font-semibold text-emerald-700">
              {en
                ? "Your payment has been successfully confirmed."
                : "Votre paiement a été confirmé avec succès."}
            </p>

            <p className="mt-3 text-xs text-slate-500">
              {en
                ? "No real bank transaction was made. This document is for project demonstration only."
                : "Aucune transaction bancaire réelle n'a été effectuée. Ce document est destiné à la démonstration du projet uniquement."}
            </p>

            <p className="mt-4 text-xs text-slate-400">
              UBMA NOVA — {en ? "Scientific Events Platform" : "Plateforme d'événements scientifiques"}
            </p>
          </div>
          </div>
        </article>
      </main>

      <style jsx global>{`
        @media print {
          body {
            background: white !important;
          }

          header,
          footer {
            display: none !important;
          }

          main {
            padding: 0 !important;
          }
        }
      `}</style>
    </div>
  );
}

function ReceiptField({ label, value }) {
  return (
    <div className="document-field">
      <dt className="text-xs uppercase tracking-wide text-slate-500">
        {label}
      </dt>

      <dd className="mt-1 break-words font-semibold text-slate-900">
        {value || "—"}
      </dd>
    </div>
  );
}
