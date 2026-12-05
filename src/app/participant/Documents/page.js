
"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { FileText, BadgeCheck, CreditCard } from "lucide-react";

import { onAuthStateChanged } from "firebase/auth";

import {
  collection,
  getDocs,
  query,
  where,
} from "firebase/firestore";

import { auth, db } from "@/lib/firebase";

import Header from "@/components/layout/Header";
import useLanguage from "@/lib/useLanguage";

export default function ParticipantDocumentsPage() {
  const { language, isLoaded } = useLanguage();

  const [registrations, setRegistrations] = useState([]);
  const [loaded, setLoaded] = useState(false);

  const refreshingRef = useRef(false);

  const en = language === "en";

  useEffect(() => {
    if (!isLoaded) return;

    let cancelled = false;

    const refresh = async (user) => {
      if (refreshingRef.current || cancelled) return;

      refreshingRef.current = true;

      try {
        // المستخدم غير مسجل الدخول
        if (!user) {
          if (!cancelled) {
            setRegistrations([]);
            setLoaded(true);
          }
          return;
        }

        // جلب تسجيلات المستخدم الحالي من Firestore
        const registrationsQuery = query(
          collection(db, "registrations"),
          where("participantId", "==", user.uid)
        );

        const snapshot = await getDocs(registrationsQuery);

        if (cancelled) return;

        const userRegistrations = snapshot.docs.map((document) => ({
          id: document.id,
          ...document.data(),
        }));

        // ترتيب التسجيلات من الأحدث إلى الأقدم
        userRegistrations.sort((a, b) => {
          const dateA = a.createdAt?.seconds || 0;
          const dateB = b.createdAt?.seconds || 0;

          return dateB - dateA;
        });

        setRegistrations(userRegistrations);
        setLoaded(true);

      } catch (error) {
        console.error(
          "Could not load participant documents from Firestore:",
          error
        );

        if (!cancelled) {
          setRegistrations([]);
          setLoaded(true);
        }

      } finally {
        refreshingRef.current = false;
      }
    };

    let currentUser = null;

    // مراقبة حالة تسجيل الدخول
    const unsubscribe = onAuthStateChanged(auth, (user) => {
      currentUser = user;

      refresh(user);
    });

    // تحديث الوثائق عند العودة إلى الصفحة
    const handleFocus = () => {
      if (currentUser) {
        refresh(currentUser);
      }
    };

    window.addEventListener("focus", handleFocus);

    return () => {
      cancelled = true;

      unsubscribe();

      window.removeEventListener("focus", handleFocus);

      refreshingRef.current = false;
    };
  }, [isLoaded]);

  // التحقق من حالة الدفع
  const isPaid = (registration) => {
    return (
      registration?.paymentStatus === "Paid" ||
      registration?.paymentStatus === "Simulated"
    );
  };

  // التحقق من الحضور
  const isPresent = (registration) => {
    return [
      "present",
      "checked in",
      "checked-in",
    ].includes(
      String(registration?.attendanceStatus || "").toLowerCase()
    );
  };

  return (
    <div className="min-h-screen bg-slate-50">
      <Header variant="participant" />

      <main className="annova-content annova-page-content">

        {/* Page Title */}
        <div className="annova-page-heading">
          <span className="annova-section-eyebrow">
            UBMA NOVA · {en ? "PERSONAL SPACE" : "ESPACE PERSONNEL"}
          </span>
          <h1 className="text-3xl font-bold text-[#0B1F3A]">
            {en ? "My Documents" : "Mes documents"}
          </h1>

          <p className="mt-2 text-slate-600">
            {en
              ? "Find your payment receipts, participant badges and attendance certificates."
              : "Retrouvez vos reçus de paiement, badges de participant et attestations de présence."}
          </p>
        </div>

    

        {/* Loading */}
        {!loaded ? (
          <div className="mt-10 rounded-xl border bg-white p-8 text-center">
            <div className="mx-auto mb-4 h-10 w-10 animate-spin rounded-full border-4 border-teal-600 border-t-transparent" />

            <p className="text-slate-600">
              {en
                ? "Loading documents..."
                : "Chargement des documents..."}
            </p>
          </div>
        ) : registrations.length === 0 ? (

          /* No Registrations */
          <div className="mt-8 rounded-2xl border border-slate-200 bg-white p-8 text-center shadow-sm">
            <h2 className="text-lg font-semibold text-slate-800">
              {en
                ? "No registrations found."
                : "Aucune inscription trouvée."}
            </h2>

            <p className="mt-2 text-sm text-slate-500">
              {en
                ? "Register for an event to find your documents here."
                : "Inscrivez-vous à un événement pour retrouver vos documents ici."}
            </p>

            <Link
              href="/participant/Registration"
              className="mt-5 inline-flex rounded-lg bg-teal-700 px-5 py-3 font-semibold text-white transition hover:bg-teal-800"
            >
              {en
                ? "Register for an event"
                : "S'inscrire"}
            </Link>
          </div>

        ) : (

          /* Registrations List */
          <div className="annova-card-list">

            {registrations.map((registration) => {
              const paid = isPaid(registration);

              const present = isPresent(registration);

              const badgeAvailable =
                paid && Boolean(registration.qrToken);

              const participantName =
                registration.participant?.fullName ||
                [
                  registration.participant?.firstName,
                  registration.participant?.lastName,
                ]
                  .filter(Boolean)
                  .join(" ");

              return (
                <article
                  key={registration.id}
                  className="annova-data-card documents-registration-card"
                >

                  {/* Event Information */}
                  <div className="documents-card-heading">

                    <div className="documents-event-title">
                      <span className="documents-card-kicker">
                        {en ? "REGISTRATION DOCUMENTS" : "DOCUMENTS D'INSCRIPTION"}
                      </span>
                      <h2 className="text-lg font-bold text-[#0B1F3A]">
                        {registration.event?.name ||
                          registration.event?.title ||
                          "Scientific Event"}
                      </h2>

                      <p className="mt-2 text-sm text-slate-500">
                        {participantName}

                        {registration.category && (
                          <> · {registration.category}</>
                        )}
                      </p>
                    </div>

                    {/* Payment Status */}
                    <span
                      className={`shrink-0 rounded-full px-3 py-1.5 text-xs font-semibold ${
                        paid
                          ? "bg-emerald-100 text-emerald-800"
                          : "bg-amber-100 text-amber-800"
                      }`}
                    >
                      {paid
                        ? en
                          ? "Paid"
                          : "Payé"
                        : en
                        ? "Payment pending"
                        : "Paiement en attente"}
                    </span>

                  </div>

                  {/* Document Buttons */}
                  <div className="documents-actions">

                    {/* Payment Receipt */}
                    {paid && (
                      <Link
                        href={`/participant/Receipt?id=${encodeURIComponent(
                          registration.id
                        )}`}
                        className="documents-action documents-action-secondary"
                      >
                        <FileText size={18} />
                        <span>{en ? "Payment Receipt" : "Reçu de paiement"}</span>
                      </Link>
                    )}

                    {/* Participant Badge */}
                    {badgeAvailable && (
                      <Link
                        href={`/participant/Badge?id=${encodeURIComponent(
                          registration.id
                        )}`}
                        className="documents-action documents-action-primary"
                      >
                        <BadgeCheck size={18} />
                        <span>{en ? "View Participant Badge" : "Voir mon badge"}</span>
                      </Link>
                    )}

                    {/* Payment Pending */}
                    {!paid && (
                      <Link
                        href={`/participant/Payment?id=${encodeURIComponent(
                          registration.id
                        )}`}
                        className="documents-action documents-action-primary"
                      >
                        <CreditCard size={18} />
                        <span>{en ? "Complete Payment" : "Effectuer le paiement"}</span>
                      </Link>
                    )}

                    {/* Attendance Certificate */}
                    {present && (
                      <Link
                        href={`/participant/Certificates?id=${encodeURIComponent(
                          registration.id
                        )}`}
                        className="documents-action documents-action-secondary"
                      >
                        <BadgeCheck size={18} />
                        <span>{en ? "Attendance Certificate" : "Attestation de présence"}</span>
                      </Link>
                    )}

                  </div>

                  {/* Badge Information */}
                  {paid && badgeAvailable && (
                    <p className="mt-4 text-xs text-emerald-700">
                      ✓{" "}
                      {en
                        ? "Your participant badge has been generated automatically."
                        : "Votre badge de participant a été généré automatiquement."}
                    </p>
                  )}

                  {/* Attendance Information */}
                  {!present && (
                    <p className="mt-3 text-xs text-slate-500">
                      {en
                        ? "The attendance certificate becomes available after check-in at the event."
                        : "L'attestation de présence sera disponible après l'enregistrement de votre présence à l'événement."}
                    </p>
                  )}

                </article>
              );
            })}

          </div>
        )}

      </main>
    </div>
  );
}
