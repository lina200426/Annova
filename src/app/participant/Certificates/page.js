
"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { QRCodeSVG } from "qrcode.react";

import Header from "@/components/layout/Header";
import useLanguage from "@/lib/useLanguage";

import { auth, db } from "@/lib/firebase";
import { onAuthStateChanged } from "firebase/auth";

import {
  collection,
  getDocs,
  query,
  where,
  doc,
  getDoc,
  runTransaction,
  serverTimestamp,
} from "firebase/firestore";

export default function CertificatesPage() {
  const { language, isLoaded } = useLanguage();

  const [registrations, setRegistrations] = useState([]);
  const [selectedId, setSelectedId] = useState("");
  const [origin, setOrigin] = useState("");

  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const [issuing, setIssuing] = useState(false);
  const [message, setMessage] = useState("");

  const en = language === "en";

  // Check attendance
  const isPresent = (registration) => {
    const status = String(
      registration?.attendanceStatus || ""
    )
      .toLowerCase()
      .trim();

    return ["present", "checked in", "checked-in"].includes(status);
  };

  // Check payment
  const isPaid = (registration) => {
    return (
      registration?.paymentStatus === "Paid" ||
      registration?.paymentStatus === "Simulated"
    );
  };

  // Get event ID from registration
  const getEventId = (registration) => {
    return (
      registration?.event?.id ||
      registration?.eventId ||
      null
    );
  };

  // Check whether the event has ended
  // endDate format: YYYY-MM-DD
  const isEventFinished = (registration) => {
    const endDate = registration?.eventEndDate;

    if (!endDate || typeof endDate !== "string") {
      return false;
    }

    const today = new Date();

    const todayString = [
      today.getFullYear(),
      String(today.getMonth() + 1).padStart(2, "0"),
      String(today.getDate()).padStart(2, "0"),
    ].join("-");

    // Certificate becomes available the day after endDate
    return todayString > endDate;
  };

  // Load registrations and their event information
  const refresh = async (currentUser = user) => {
    if (!currentUser) {
      setRegistrations([]);
      return;
    }

    try {
      const registrationsQuery = query(
        collection(db, "registrations"),
        where("participantId", "==", currentUser.uid)
      );

      const snapshot = await getDocs(registrationsQuery);

      const data = await Promise.all(
        snapshot.docs.map(async (item) => {
          const registration = {
            id: item.id,
            ...item.data(),
          };

          const eventId = getEventId(registration);

          // Load the original event document from Firestore
          if (eventId) {
            try {
              const eventRef = doc(db, "events", eventId);
              const eventSnapshot = await getDoc(eventRef);

              if (eventSnapshot.exists()) {
                const eventData = eventSnapshot.data();

                registration.eventEndDate =
                  eventData.endDate || null;

                // Keep event name/date if available
                registration.eventDetails = eventData;
              } else {
                registration.eventEndDate = null;
                registration.eventDetails = null;
              }
            } catch (eventError) {
              console.error(
                "Error loading event:",
                eventId,
                eventError
              );

              registration.eventEndDate = null;
              registration.eventDetails = null;
            }
          } else {
            registration.eventEndDate = null;
            registration.eventDetails = null;
          }

          return registration;
        })
      );

      // Sort by creation date
      data.sort((a, b) => {
        const dateA = a.createdAt?.seconds || 0;
        const dateB = b.createdAt?.seconds || 0;

        return dateB - dateA;
      });

      setRegistrations(data);
    } catch (error) {
      console.error("Error loading registrations:", error);

      setMessage(
        en
          ? "Unable to load your registrations."
          : "Impossible de charger vos inscriptions."
      );
    }
  };

  // Authentication and initial loading
  useEffect(() => {
    if (!isLoaded) return;

    // Origin is only known in the browser; set it after mount.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setOrigin(window.location.origin);

    const requestedId = new URLSearchParams(
      window.location.search
    ).get("id");

    if (requestedId) {
      setSelectedId(requestedId);
    }

    const unsubscribe = onAuthStateChanged(
      auth,
      async (currentUser) => {
        setUser(currentUser);
        setLoading(true);

        if (currentUser) {
          await refresh(currentUser);
        } else {
          setRegistrations([]);
        }

        setLoading(false);
      }
    );

    return () => unsubscribe();
  }, [isLoaded]);

  // Refresh when returning to the page
  useEffect(() => {
    if (!user) return;

    const handleFocus = () => {
      refresh(user);
    };

    window.addEventListener("focus", handleFocus);

    return () => {
      window.removeEventListener("focus", handleFocus);
    };
  }, [user]);

  // Selected registration
  const selected =
    registrations.find((item) => item.id === selectedId) || null;

  // Generate certificate
  const issueCertificate = async (id) => {
    if (!user || issuing) return;

    setIssuing(true);
    setMessage("");

    try {
      const registrationRef = doc(db, "registrations", id);

      const newCertificateId =
        `ANNOVA-CERT-${crypto.randomUUID()}`;

      const result = await runTransaction(
        db,
        async (transaction) => {
          // First read registration
          const registrationSnapshot = await transaction.get(
            registrationRef
          );

          if (!registrationSnapshot.exists()) {
            throw new Error("REGISTRATION_NOT_FOUND");
          }

          const registration = registrationSnapshot.data();

          // Verify ownership
          if (registration.participantId !== user.uid) {
            throw new Error("UNAUTHORIZED");
          }

          // Verify payment
          if (
            registration.paymentStatus !== "Paid" &&
            registration.paymentStatus !== "Simulated"
          ) {
            throw new Error("PAYMENT_REQUIRED");
          }

          // Verify attendance
          const attendanceStatus = String(
            registration.attendanceStatus || ""
          )
            .toLowerCase()
            .trim();

          const attended = [
            "present",
            "checked in",
            "checked-in",
          ].includes(attendanceStatus);

          if (!attended) {
            throw new Error("ATTENDANCE_REQUIRED");
          }

          // Get the event ID
          const eventId =
            registration.event?.id ||
            registration.eventId ||
            null;

          if (!eventId) {
            throw new Error("EVENT_NOT_FOUND");
          }

          // Read the event document
          const eventRef = doc(db, "events", eventId);
          const eventSnapshot = await transaction.get(eventRef);

          if (!eventSnapshot.exists()) {
            throw new Error("EVENT_NOT_FOUND");
          }

          const eventData = eventSnapshot.data();
          const endDate = eventData.endDate;

          if (!endDate || typeof endDate !== "string") {
            throw new Error("EVENT_END_DATE_MISSING");
          }

          // Compare local date with event end date
          const now = new Date();

          const todayString = [
            now.getFullYear(),
            String(now.getMonth() + 1).padStart(2, "0"),
            String(now.getDate()).padStart(2, "0"),
          ].join("-");

          // The event must have ended before certificate issuance
          if (todayString <= endDate) {
            throw new Error("EVENT_NOT_FINISHED");
          }

          // Keep existing certificate if already issued
          if (
            registration.certificateId &&
            registration.certificateIssuedAt
          ) {
            return {
              certificateId: registration.certificateId,
              alreadyIssued: true,
            };
          }

          // Create or preserve certificate ID
          const certificateId =
            registration.certificateId || newCertificateId;

          // Save certificate information in Firestore
          transaction.update(registrationRef, {
            certificateId,
            certificateIssuedAt:
              registration.certificateIssuedAt ||
              serverTimestamp(),
            updatedAt: serverTimestamp(),
          });

          return {
            certificateId,
            alreadyIssued: false,
          };
        }
      );

      // Refresh data after issuing
      await refresh(user);

      setSelectedId(id);

      setMessage(
        result.alreadyIssued
          ? en
            ? "Your certificate has already been issued."
            : "Votre attestation a déjà été délivrée."
          : en
            ? "Certificate generated successfully."
            : "Attestation générée avec succès."
      );
    } catch (error) {
      console.error("Certificate generation error:", error);

      let errorMessage;

      switch (error.message) {
        case "REGISTRATION_NOT_FOUND":
          errorMessage = en
            ? "Registration not found."
            : "Inscription introuvable.";
          break;

        case "UNAUTHORIZED":
          errorMessage = en
            ? "You are not authorized to issue this certificate."
            : "Vous n'êtes pas autorisé à délivrer cette attestation.";
          break;

        case "PAYMENT_REQUIRED":
          errorMessage = en
            ? "Payment must be confirmed before issuing the certificate."
            : "Le paiement doit être confirmé avant de délivrer l'attestation.";
          break;

        case "ATTENDANCE_REQUIRED":
          errorMessage = en
            ? "Attendance must be recorded before issuing the certificate."
            : "La présence doit être enregistrée avant de délivrer l'attestation.";
          break;

        case "EVENT_NOT_FOUND":
          errorMessage = en
            ? "The event associated with this registration could not be found."
            : "L'événement associé à cette inscription est introuvable.";
          break;

        case "EVENT_END_DATE_MISSING":
          errorMessage = en
            ? "The event end date is not configured."
            : "La date de fin de l'événement n'est pas configurée.";
          break;

        case "EVENT_NOT_FINISHED":
          errorMessage = en
            ? "The certificate will be available after the event ends."
            : "L'attestation sera disponible après la fin de l'événement.";
          break;

        default:
          errorMessage = en
            ? "An error occurred while generating the certificate."
            : "Une erreur est survenue lors de la génération de l'attestation.";
      }

      setMessage(errorMessage);
    } finally {
      setIssuing(false);
    }
  };

  // Loading
  if (!isLoaded || loading) {
    return (
      <div className="min-h-screen">
        <Header variant="participant" />

        <main className="annova-content annova-certificates-content annova-loading-state">
          {en
            ? "Loading certificates..."
            : "Chargement des attestations..."}
        </main>
      </div>
    );
  }

  // Authentication required
  if (!user) {
    return (
      <div className="min-h-screen">
        <Header variant="participant" />

        <main className="annova-content annova-certificates-content annova-auth-state">
          <h1 className="text-2xl font-bold">
            {en
              ? "Authentication required"
              : "Authentification requise"}
          </h1>

          <p className="mt-2 text-slate-600">
            {en
              ? "Please log in to access your certificates."
              : "Veuillez vous connecter pour accéder à vos attestations."}
          </p>

          <Link
            href="/participant/Dashboard"
            className="mt-5 inline-block text-teal-700"
          >
            ← {en ? "Dashboard" : "Tableau de bord"}
          </Link>
        </main>
      </div>
    );
  }

  return (
    <div className="min-h-screen">
      <Header variant="participant" />

      <main className="annova-content annova-page-content annova-certificates-content">

        <Link
          href="/participant/Dashboard"
          className="annova-back-link"
        >
          ← {en ? "Dashboard" : "Tableau de bord"}
        </Link>

        <div className="annova-page-heading annova-certificates-heading">
          <h1>{en ? "My certificates" : "Mes attestations"}</h1>
          <p>
          {en
            ? "Certificates are issued only after the event has ended, payment is confirmed, and attendance has been recorded."
            : "Les attestations sont délivrées uniquement après la fin de l'événement, la confirmation du paiement et l'enregistrement de la présence."}
          </p>
        </div>

        {/* Messages */}
        {message && (
          <div className="mt-4 rounded-lg bg-slate-100 p-3 text-sm text-slate-700">
            {message}
          </div>
        )}

        {/* Registrations */}
        <div className="annova-card-list annova-certificates-list">

          {registrations.length === 0 ? (
            <div className="rounded-xl border bg-white p-6 text-center text-slate-500">
              {en
                ? "No registrations found."
                : "Aucune inscription trouvée."}
            </div>
          ) : (
            registrations.map((item) => {
              const eligible =
                isPaid(item) &&
                isPresent(item) &&
                isEventFinished(item);

              const certificateAvailable =
                Boolean(item.certificateId) &&
                Boolean(item.certificateIssuedAt);

              const eventFinished = isEventFinished(item);

              return (
                <article
                  key={item.id}
                  className="annova-data-card annova-certificate-card"
                >
                  <div className="flex flex-wrap items-start justify-between gap-3">

                    <div>
                      <h2 className="font-bold">
                        {item.event?.name || "Scientific Event"}
                      </h2>

                      <p className="mt-1 text-sm text-slate-500">
                        {item.participant?.fullName} ·{" "}
                        {item.event?.date || ""}
                      </p>

                      {item.eventEndDate && (
                        <p className="mt-1 text-xs text-slate-500">
                          {en ? "Event end date: " : "Fin de l'événement : "}
                          {item.eventEndDate}
                        </p>
                      )}
                    </div>

                    <span
                      className={`rounded-full px-3 py-1 text-xs font-semibold ${
                        eligible
                          ? "bg-emerald-100 text-emerald-800"
                          : "bg-amber-100 text-amber-800"
                      }`}
                    >
                      {eligible
                        ? en
                          ? "Eligible for certificate"
                          : "Éligible à l'attestation"
                        : en
                          ? "Requirements not met"
                          : "Conditions non remplies"}
                    </span>

                  </div>

                  <div className="mt-4 flex flex-wrap gap-3">

                    {eligible && certificateAvailable ? (
                      <button
                        onClick={() => setSelectedId(item.id)}
                        className="rounded-lg bg-teal-700 px-4 py-2 text-sm font-semibold text-white"
                      >
                        {en ? "View certificate" : "Voir l'attestation"}
                      </button>
                    ) : eligible ? (
                      <button
                        onClick={() => issueCertificate(item.id)}
                        disabled={issuing}
                        className="rounded-lg bg-teal-700 px-4 py-2 text-sm font-semibold text-white disabled:opacity-50"
                      >
                        {issuing
                          ? en
                            ? "Generating..."
                            : "Génération..."
                          : en
                            ? "Generate certificate"
                            : "Générer l'attestation"}
                      </button>
                    ) : (
                      <span className="text-sm text-slate-500">
                        {!isPaid(item)
                          ? en
                            ? "Payment confirmation is required."
                            : "La confirmation du paiement est requise."
                          : !isPresent(item)
                            ? en
                              ? "Your attendance has not been recorded."
                              : "Votre présence n'a pas encore été enregistrée."
                            : !item.eventEndDate
                              ? en
                                ? "The event end date is unavailable."
                                : "La date de fin de l'événement est indisponible."
                              : !eventFinished
                                ? en
                                  ? "The certificate will be available after the event ends."
                                  : "L'attestation sera disponible après la fin de l'événement."
                                : en
                                  ? "Requirements not met."
                                  : "Conditions non remplies."}
                      </span>
                    )}

                  </div>
                </article>
              );
            })
          )}

        </div>

        {/* Certificate Preview */}
        {selected &&
          isPaid(selected) &&
          isPresent(selected) &&
          isEventFinished(selected) &&
          selected.certificateId &&
          selected.certificateIssuedAt && (

          <section className="annova-certificate-preview">

            <div className="annova-certificate-preview-header print:hidden">

              <h2 className="text-xl font-bold">
                {en
                  ? "Certificate preview"
                  : "Aperçu de l'attestation"}
              </h2>

              <button
                onClick={() => window.print()}
                className="rounded-lg bg-teal-700 px-4 py-2 text-white"
              >
                {en
                  ? "Print / Save PDF"
                  : "Imprimer / Enregistrer en PDF"}
              </button>

            </div>

            <div
              id="certificate-document"
              className="annova-certificate-paper"
            >

              <p className="annova-certificate-brand">
                ANNOVA
              </p>

              <h2 className="annova-certificate-title">
                {en
                  ? "CERTIFICATE OF PARTICIPATION"
                  : "ATTESTATION DE PARTICIPATION"}
              </h2>

              <p className="annova-certificate-intro">
                {en
                  ? "This is to certify that"
                  : "Nous certifions que"}
              </p>

              <p className="annova-certificate-participant">
                {selected.participant?.fullName}
              </p>

              <p className="annova-certificate-attended">
                {en ? "attended" : "a participé à"}
              </p>

              <p className="annova-certificate-event">
                {selected.event?.name || "Scientific Event"}
              </p>

              <p className="annova-certificate-date">
                {selected.event?.date || ""}
              </p>

              <p className="annova-certificate-id">
                {en
                  ? "Certificate ID"
                  : "Identifiant de l'attestation"}:{" "}
                {selected.certificateId}
              </p>

              {/* QR Code */}
              <div className="annova-certificate-qr">
                <QRCodeSVG
                  value={`${origin}/verify/${encodeURIComponent(
                    selected.certificateId
                  )}`}
                  size={104}
                  level="M"
                  includeMargin
                />
              </div>

              <Link
                className="annova-certificate-verify print:hidden"
                href={`/verify/${encodeURIComponent(
                  selected.certificateId
                )}`}
              >
                {en
                  ? "Open verification page"
                  : "Ouvrir la page de vérification"}
              </Link>

            </div>
          </section>
        )}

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

          body * {
            visibility: hidden;
          }

          #certificate-document,
          #certificate-document * {
            visibility: visible;
          }

          #certificate-document {
            position: absolute;
            left: 0;
            top: 0;
            width: 100%;
            border: 4px double #cbd5e1 !important;
          }
        }
      `}</style>
    </div>
  );
}
