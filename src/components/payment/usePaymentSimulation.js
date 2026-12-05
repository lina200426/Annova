
"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import useLanguage from "@/lib/useLanguage";

import { auth, db } from "@/lib/firebase";

import {
  doc,
  getDoc,
  runTransaction,
  serverTimestamp,
} from "firebase/firestore";

const REGISTRATION_ID_KEY = "annova-registration-id";

const translations = {
  fr: {
    loading: "Chargement des informations...",
    notFound: "Inscription introuvable.",
    invalidAmount: "Le montant du paiement est invalide.",
    alreadyPaid: "Cette inscription est déjà payée.",
    failure: "Le paiement a échoué. Vous pouvez réessayer.",
    success: "Paiement confirmé avec succès.",
    paymentError: "Une erreur est survenue pendant le paiement.",
    invalidRegistration: "Impossible de vérifier cette inscription.",
    successTitle: "Paiement confirmé",
    successMessage:
      "Votre paiement a été confirmé. Votre inscription est maintenant confirmée.",
    failureTitle: "Échec du paiement",
    failureMessage:
      "Votre paiement a échoué. Vous pouvez réessayer.",
  },

  en: {
    loading: "Loading registration information...",
    notFound: "Registration not found.",
    invalidAmount: "The payment amount is invalid.",
    alreadyPaid: "This registration has already been paid.",
    failure: "Payment failed. You can try again.",
    success: "Payment confirmed successfully.",
    paymentError: "An error occurred during payment.",
    invalidRegistration: "Unable to verify this registration.",
    successTitle: "Payment confirmed",
    successMessage:
      "Your payment has been confirmed. Your registration is now confirmed.",
    failureTitle: "Payment failed",
    failureMessage:
      "Your payment failed. You can try again.",
  },
};

// Generate a unique transaction reference.
function createTransactionReference() {
  const date = new Date();

  const datePart = date
    .toISOString()
    .replace(/[-:T.Z]/g, "")
    .slice(0, 14);

  const randomPart = Math.random()
    .toString(36)
    .substring(2, 8)
    .toUpperCase();

  return `SATIM-${datePart}-${randomPart}`;
}

export default function usePaymentSimulation(method) {
  const router = useRouter();

  const { language, isLoaded } = useLanguage();

  const currentLanguage = language === "en" ? "en" : "fr";
  const t = translations[currentLanguage];

  const [registration, setRegistration] = useState(null);
  const [pageLoading, setPageLoading] = useState(true);
  const [loading, setLoading] = useState(false);
  const [notFound, setNotFound] = useState(false);
  const [error, setError] = useState("");
  const [simulationFailed, setSimulationFailed] = useState(false);

  const [transactionReference, setTransactionReference] = useState(
    createTransactionReference
  );

  // Keep the active reference synchronized between attempts.
  const activeReference = useRef(transactionReference);
  const attemptAlreadyUsed = useRef(false);

  // Payment amount.
  const amount = Number(
    registration?.pricing?.finalPrice ?? registration?.fee
  );

  // Payment currency.
  const currency =
    registration?.pricing?.currency ||
    registration?.currency ||
    "DZD";

  const isValidAmount =
    Number.isFinite(amount) && amount > 0;

  // Check whether the registration is already paid.
  const isAlreadyPaid =
    registration?.paymentStatus === "Paid" ||
    registration?.paymentStatus === "Simulated";

  // --------------------------------------------------
  // LOAD REGISTRATION FROM FIRESTORE
  // --------------------------------------------------

  useEffect(() => {
    if (!isLoaded) return;

    let cancelled = false;

    async function loadRegistration() {
      setPageLoading(true);
      setNotFound(false);
      setError("");

      try {
        const params = new URLSearchParams(
          window.location.search
        );

        const registrationId =
          params.get("id") ||
          localStorage.getItem(REGISTRATION_ID_KEY);

        if (!registrationId) {
          if (!cancelled) {
            setNotFound(true);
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
          if (!cancelled) {
            setNotFound(true);
          }
          return;
        }

        const data = registrationSnapshot.data();

        // A user may only pay for their own registration.
        const currentUser = auth.currentUser;

        if (
          !currentUser ||
          data.participantId !== currentUser.uid
        ) {
          if (!cancelled) {
            setNotFound(true);
          }
          return;
        }

        if (!cancelled) {
          setRegistration({
            id: registrationSnapshot.id,
            ...data,
          });

          if (
            data.paymentStatus === "Paid" ||
            data.paymentStatus === "Simulated"
          ) {
            const existingReference =
              data.payment?.transactionReference ||
              createTransactionReference();

            activeReference.current = existingReference;
            setTransactionReference(existingReference);
          }
        }
      } catch (err) {
        console.error(
          "Registration loading error:",
          err
        );

        if (!cancelled) {
          setError(t.invalidRegistration);
        }
      } finally {
        if (!cancelled) {
          setPageLoading(false);
        }
      }
    }

    loadRegistration();

    return () => {
      cancelled = true;
    };
  }, [isLoaded, currentLanguage, t.invalidRegistration]);

  // --------------------------------------------------
  // CLEAR FAILURE MESSAGE AND PREPARE A NEW ATTEMPT
  // --------------------------------------------------

  function clearFailure() {
    setSimulationFailed(false);
    setError("");

    if (attemptAlreadyUsed.current) {
      const newReference = createTransactionReference();

      activeReference.current = newReference;
      setTransactionReference(newReference);

      attemptAlreadyUsed.current = false;
    }
  }

  // --------------------------------------------------
  // PROCESS SIMULATED SATIM PAYMENT
  // --------------------------------------------------

  async function handleSimulation(result) {
    if (!registration?.id || loading) return;

    setError("");
    setSimulationFailed(false);

    if (result !== "success" && result !== "failure") {
      return;
    }

    // Validate payment amount.
    if (!isValidAmount) {
      setError(t.invalidAmount);
      return;
    }

    // Prevent duplicate payment.
    if (isAlreadyPaid) {
      setError(t.alreadyPaid);

      router.push(
        `/participant/PaymentResult?id=${encodeURIComponent(
          registration.id
        )}`
      );

      return;
    }

    setLoading(true);

    try {
      // Generate a new reference when retrying.
      if (attemptAlreadyUsed.current) {
        const newReference = createTransactionReference();

        activeReference.current = newReference;
        setTransactionReference(newReference);

        attemptAlreadyUsed.current = false;
      }

      const reference = activeReference.current;

      // Firestore references.
      const registrationRef = doc(
        db,
        "registrations",
        registration.id
      );

      const paymentRef = doc(
        db,
        "payments",
        reference
      );

      const notificationRef = doc(
        db,
        "notifications",
        `payment_${reference}`
      );

      const receiptRef = doc(
        db,
        "receipts",
        `receipt_${registration.id}`
      );

      // Execute payment operations atomically.
      const outcome = await runTransaction(
        db,
        async (transaction) => {
          const latestSnapshot = await transaction.get(
            registrationRef
          );

          if (!latestSnapshot.exists()) {
            throw new Error("REGISTRATION_NOT_FOUND");
          }

          const latest = latestSnapshot.data();

          // Prevent paying the same registration twice.
          if (
            latest.paymentStatus === "Paid" ||
            latest.paymentStatus === "Simulated"
          ) {
            return { alreadyPaid: true };
          }

          // Read the latest amount from Firestore.
          const latestAmount = Number(
            latest.pricing?.finalPrice ?? latest.fee
          );

          if (
            !Number.isFinite(latestAmount) ||
            latestAmount <= 0
          ) {
            throw new Error("INVALID_AMOUNT");
          }

          const latestCurrency =
            latest.pricing?.currency ||
            latest.currency ||
            "DZD";

          const eventId =
            latest.eventId ||
            latest.event?.id ||
            null;

          const participantId =
            latest.participantId ||
            latest.userId ||
            null;

          const isSuccess = result === "success";

          // --------------------------------------------------
          // SAVE PAYMENT ATTEMPT
          // --------------------------------------------------

          transaction.set(paymentRef, {
            id: reference,
            transactionReference: reference,
            registrationId: registration.id,
            participantId,
            participantType:
              latest.participantType || "guest",
            amount: latestAmount,
            currency: latestCurrency,
            method,
            gateway: "SATIM",
            status: isSuccess ? "PAID" : "FAILED",
            isDemo: true,
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          });

          // --------------------------------------------------
          // SUCCESSFUL PAYMENT
          // --------------------------------------------------

          if (isSuccess) {
            // Keep the existing QR token.
            // Create one only if it does not exist.
            const qrToken =
              latest.qrToken ||
              `UBMA-NOVA-${registration.id}`;

            // Preserve the original badge issue date.
            const badgeIssuedAt =
              latest.badgeIssuedAt ||
              serverTimestamp();

            // Update registration and issue the badge.
            transaction.update(registrationRef, {
              paymentStatus: "Paid",
              registrationStatus: "Confirmed",

              payment: {
                id: reference,
                transactionReference: reference,
                method,
                gateway: "SATIM",
                status: "PAID",
                amount: latestAmount,
                currency: latestCurrency,
              },

              // Automatic participant badge issuance.
              qrToken,
              badgeIssuedAt,

              receiptId: receiptRef.id,
              receiptStatus: "pending_generation",

              updatedAt: serverTimestamp(),
            });

            // --------------------------------------------------
            // CREATE PAYMENT RECEIPT
            // --------------------------------------------------

            transaction.set(receiptRef, {
              id: receiptRef.id,
              registrationId: registration.id,
              participantId,

              participantName:
                latest.participant?.fullName || "",

              participantEmail:
                latest.participant?.email || "",

              eventName:
                latest.event?.name || "",

              amount: latestAmount,
              currency: latestCurrency,
              paymentMethod: method,
              transactionReference: reference,
              paymentStatus: "Paid",
              qrToken,

              createdAt: serverTimestamp(),
            });

            // --------------------------------------------------
            // CREATE SUCCESS NOTIFICATION
            // --------------------------------------------------

            transaction.set(notificationRef, {
              userId: participantId,
              type: "payment_success",

              title: {
                fr: t.successTitle,
                en: translations.en.successTitle,
              },

              message: {
                fr: t.successMessage,
                en: translations.en.successMessage,
              },

              eventId,
              registrationId: registration.id,
              isRead: false,
              createdAt: serverTimestamp(),
            });

            return { success: true };
          }

          // --------------------------------------------------
          // FAILED PAYMENT
          // --------------------------------------------------

          transaction.update(registrationRef, {
            paymentStatus: "Failed",
            registrationStatus: "Pending Payment",

            payment: {
              id: reference,
              transactionReference: reference,
              method,
              gateway: "SATIM",
              status: "FAILED",
              amount: latestAmount,
              currency: latestCurrency,
            },

            updatedAt: serverTimestamp(),
          });

          // --------------------------------------------------
          // CREATE FAILURE NOTIFICATION
          // --------------------------------------------------

          transaction.set(notificationRef, {
            userId: participantId,
            type: "payment_failed",

            title: {
              fr: t.failureTitle,
              en: translations.en.failureTitle,
            },

            message: {
              fr: t.failureMessage,
              en: translations.en.failureMessage,
            },

            eventId,
            registrationId: registration.id,
            isRead: false,
            createdAt: serverTimestamp(),
          });

          return { success: false };
        }
      );

      attemptAlreadyUsed.current = true;

      // Redirect after successful or previously completed payment.
      if (outcome.alreadyPaid || outcome.success) {
        router.push(
          `/participant/PaymentResult?id=${encodeURIComponent(
            registration.id
          )}`
        );

        return;
      }

      // Display payment failure.
      setSimulationFailed(true);
      setError(t.failure);

    } catch (err) {
      console.error(
        "Payment simulation error:",
        err
      );

      if (err.message === "ALREADY_PAID") {
        setError(t.alreadyPaid);
      } else if (err.message === "INVALID_AMOUNT") {
        setError(t.invalidAmount);
      } else if (err.message === "REGISTRATION_NOT_FOUND") {
        setError(t.notFound);
      } else {
        setError(t.paymentError);
      }

    } finally {
      setLoading(false);
    }
  }

  // --------------------------------------------------
  // RETURN HOOK VALUES
  // --------------------------------------------------

  return {
    registration,
    pageLoading,
    loading,
    notFound,
    error,
    simulationFailed,
    isAlreadyPaid,
    isValidAmount,
    amount,
    currency,
    transactionReference,
    t,
    currentLanguage,
    handleSimulation,
    clearFailure,
  };
}
