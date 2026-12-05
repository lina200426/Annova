
"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { QRCodeSVG } from "qrcode.react";
import { onAuthStateChanged } from "firebase/auth";
import {
  doc,
  getDoc,
  runTransaction,
  serverTimestamp,
} from "firebase/firestore";

import { auth, db } from "@/lib/firebase";
import Header from "@/components/layout/Header";
import useLanguage from "@/lib/useLanguage";

export default function BadgePage() {
  const { language, isLoaded } = useLanguage();

  const [registration, setRegistration] = useState(null);
  const [ready, setReady] = useState(false);

  const en = language === "en";

  useEffect(() => {
    if (!isLoaded) return;

    let cancelled = false;

    const loadBadge = async (user) => {
      try {
        const id = new URLSearchParams(window.location.search).get("id");

        if (!id || !user) {
          if (!cancelled) {
            setRegistration(null);
            setReady(true);
          }
          return;
        }

        // 1. جلب التسجيل من Firestore
        const registrationRef = doc(db, "registrations", id);
        const registrationSnap = await getDoc(registrationRef);

        if (!registrationSnap.exists()) {
          if (!cancelled) {
            setRegistration(null);
            setReady(true);
          }
          return;
        }

        const registrationData = {
          id: registrationSnap.id,
          ...registrationSnap.data(),
        };

        // 2. التحقق من أن التسجيل يخص المستخدم الحالي
        if (registrationData.participantId !== user.uid) {
          if (!cancelled) {
            setRegistration(null);
            setReady(true);
          }
          return;
        }

        // 3. التحقق من حالة الدفع
        const paid =
          registrationData.paymentStatus === "Paid" ||
          registrationData.paymentStatus === "Simulated";

        if (!paid) {
          if (!cancelled) {
            setRegistration(null);
            setReady(true);
          }
          return;
        }

        // 4. التحقق من وثيقة الدفع في Firestore
        const paymentId =
          registrationData.payment?.id ||
          registrationData.payment?.transactionReference;

        if (!paymentId) {
          if (!cancelled) {
            setRegistration(null);
            setReady(true);
          }
          return;
        }

        const paymentRef = doc(db, "payments", paymentId);
        const paymentSnap = await getDoc(paymentRef);

        if (!paymentSnap.exists()) {
          if (!cancelled) {
            setRegistration(null);
            setReady(true);
          }
          return;
        }

        const paymentData = paymentSnap.data();

        const validPayment =
          paymentData.registrationId === id &&
          (
            paymentData.status === "PAID" ||
            paymentData.status === "SIMULATED"
          );

        if (!validPayment) {
          if (!cancelled) {
            setRegistration(null);
            setReady(true);
          }
          return;
        }

        // 5. التأكد من وجود QR Token وتاريخ إصدار البطاقة
        // يتم ذلك داخل Transaction لتجنب إصدار رمز جديد عند كل زيارة.
        const badgeData = await runTransaction(db, async (transaction) => {
          const latestSnap = await transaction.get(registrationRef);

          if (!latestSnap.exists()) {
            throw new Error("Registration not found.");
          }

          const latest = latestSnap.data();

          if (latest.participantId !== user.uid) {
            throw new Error("Unauthorized access.");
          }

          const latestPaid =
            latest.paymentStatus === "Paid" ||
            latest.paymentStatus === "Simulated";

          if (!latestPaid) {
            throw new Error("Payment is not confirmed.");
          }

          const qrToken =
            latest.qrToken || `UBMA-NOVA-${id}`;

          const badgeIssuedAt =
            latest.badgeIssuedAt || serverTimestamp();

          if (!latest.qrToken || !latest.badgeIssuedAt) {
            transaction.update(registrationRef, {
              qrToken,
              badgeIssuedAt,
            });
          }

          return {
            ...latest,
            id,
            qrToken,
            badgeIssuedAt,
          };
        });

        if (!cancelled) {
          setRegistration(badgeData);
          setReady(true);
        }
      } catch (error) {
        console.error("Error loading participant badge:", error);

        if (!cancelled) {
          setRegistration(null);
          setReady(true);
        }
      }
    };

    // 6. التحقق من المستخدم المسجل دخوله
    const unsubscribe = onAuthStateChanged(auth, (user) => {
      loadBadge(user);
    });

    return () => {
      cancelled = true;
      unsubscribe();
    };
  }, [isLoaded]);

  // Loading
  if (!isLoaded || !ready) {
    return <div className="p-10">Loading...</div>;
  }

  // Badge unavailable
  if (!registration) {
    return (
      <div className="min-h-screen">
        <Header variant="participant" />

        <main className="annova-content mx-auto max-w-3xl p-8">
          <h1 className="text-2xl font-bold">
            {en ? "Badge unavailable" : "Badge indisponible"}
          </h1>

          <p className="mt-2">
            {en
              ? "A valid paid registration is required to issue a badge."
              : "Une inscription payée et valide est nécessaire pour générer le badge."}
          </p>

          <Link
            className="mt-5 inline-block text-teal-700"
            href="/participant/Documents"
          >
            ← Documents
          </Link>
        </main>
      </div>
    );
  }

  // Participant information
  const participantName =
    registration.participant?.fullName ||
    `${registration.participant?.firstName || ""} ${
      registration.participant?.lastName || ""
    }`.trim();

  const institution =
    registration.participant?.institution ||
    registration.participant?.university ||
    "";

  return (
    <div className="min-h-screen bg-slate-100">
      <Header variant="participant" />

      <main className="annova-content annova-document-page">
        <div className="annova-document-toolbar print:hidden">
          <Link
            href="/participant/Documents"
            className="text-teal-700"
          >
            ← {en ? "My documents" : "Mes documents"}
          </Link>

          <button
            onClick={() => window.print()}
            className="annova-action-button"
          >
            {en
              ? "Print / Save PDF"
              : "Imprimer / Enregistrer en PDF"}
          </button>
        </div>

        <article className="annova-document-sheet annova-badge-sheet print:shadow-none">
          <div className="document-brand-header text-center">
            <p className="text-sm font-bold tracking-[0.3em] text-teal-300">
              UBMA NOVA
            </p>

            <h1 className="mt-3 text-2xl font-bold">
              {en ? "PARTICIPANT BADGE" : "BADGE PARTICIPANT"}
            </h1>

            <p className="mt-1 text-sm text-slate-300">
              {registration.event?.name || "Scientific Event"}
            </p>
          </div>

          <div className="document-body">
            <h2 className="text-2xl font-bold text-slate-900">
              {participantName}
            </h2>

            <p className="mt-2 text-teal-800">
              {String(registration.category || "ATTENDEE").toUpperCase()}
            </p>

            <p className="mt-1 text-sm text-slate-500">
              {institution}
            </p>

            <div className="my-7 flex justify-center">
              <QRCodeSVG
                value={registration.qrToken}
                size={190}
                level="H"
                includeMargin
              />
            </div>

            <p className="text-xs text-slate-500">
              {en ? "Registration ID" : "N° d'inscription"}:{" "}
              {registration.id}
            </p>

            <p className="mt-2 text-xs text-slate-500">
              {registration.event?.date || ""}
              {registration.event?.location
                ? ` · ${registration.event.location}`
                : ""}
            </p>
          </div>

          <div className="bg-slate-50 px-6 py-4 text-center text-xs text-slate-500">
            {en
              ? "Show this QR code to the event check-in team."
              : "Présentez ce QR code à l'équipe d'accueil de l'événement."}
          </div>
        </article>

        <p className="mx-auto mt-5 max-w-xl text-center text-xs text-amber-700">
          {en
            ? "The QR token is stored in Firebase. Production check-in validation must be performed securely on the server."
            : "Le jeton QR est enregistré dans Firebase. En production, sa validation doit être effectuée de manière sécurisée sur le serveur."}
        </p>
      </main>

      <style jsx global>{`
        @media print {
          body {
            background: white !important;
          }

          header {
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
