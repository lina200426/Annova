"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";

import { db } from "@/lib/firebase";
import useLanguage from "@/lib/useLanguage";

import {
  collection,
  getDocs,
  query,
  where,
  limit,
} from "firebase/firestore";

const copy = {
  fr: {
    brand: "UBMA NOVA",
    title: "Vérification de certificat",
    subtitle: "Vérification officielle de l'authenticité du certificat",
    checking: "Vérification du certificat...",
    verifyError:
      "Impossible de vérifier le certificat. Veuillez réessayer plus tard.",
    valid: "✓ CERTIFICAT VALIDE",
    validText:
      "Ce certificat a été vérifié avec succès dans la base de données UBMA NOVA.",
    participant: "Participant",
    event: "Manifestation",
    certificateId: "Identifiant du certificat",
    issuedAt: "Délivré le",
    notFound: "✕ Certificat introuvable ou non valide",
    footer:
      "Cette vérification est basée sur les enregistrements de certificats stockés dans la base de données UBMA NOVA.",
    backHome: "Retour à l'accueil",
    locale: "fr-FR",
  },
  en: {
    brand: "UBMA NOVA",
    title: "Certificate verification",
    subtitle: "Official certificate authenticity verification",
    checking: "Checking certificate...",
    verifyError:
      "Unable to verify certificate. Please try again later.",
    valid: "✓ VALID CERTIFICATE",
    validText:
      "This certificate has been successfully verified in the UBMA NOVA database.",
    participant: "Participant",
    event: "Event",
    certificateId: "Certificate ID",
    issuedAt: "Issued at",
    notFound: "✕ Certificate not found or not valid",
    footer:
      "This verification is based on certificate records stored in the UBMA NOVA database.",
    backHome: "Back to home",
    locale: "en-GB",
  },
};

export default function VerifyCertificatePage() {
  const params = useParams();
  const { language } = useLanguage();
  const t = copy[language === "en" ? "en" : "fr"];

  const [certificate, setCertificate] = useState(null);
  const [checked, setChecked] = useState(false);
  const [error, setError] = useState(false);

  useEffect(() => {
    let active = true;

    async function verifyCertificate() {
      try {
        setChecked(false);
        setCertificate(null);
        setError(false);

        const certificateId = params?.id;

        if (!certificateId || typeof certificateId !== "string") {
          if (active) setChecked(true);
          return;
        }

        // Search for certificate in Firestore
        const certificatesQuery = query(
          collection(db, "registrations"),
          where("certificateId", "==", certificateId),
          limit(1)
        );

        const snapshot = await getDocs(certificatesQuery);

        if (snapshot.empty) {
          if (active) {
            setCertificate(null);
            setChecked(true);
          }
          return;
        }

        const registrationDoc = snapshot.docs[0];
        const registration = {
          id: registrationDoc.id,
          ...registrationDoc.data(),
        };

        // Verify payment
        const paymentConfirmed =
          registration.paymentStatus === "Paid" ||
          registration.paymentStatus === "Simulated";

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

        // Verify certificate issuance
        const certificateIssued = Boolean(
          registration.certificateIssuedAt
        );

        // Certificate must satisfy all conditions
        if (
          paymentConfirmed &&
          attended &&
          certificateIssued &&
          registration.certificateId === certificateId
        ) {
          if (active) {
            setCertificate(registration);
          }
        }

        if (active) {
          setChecked(true);
        }
      } catch (err) {
        console.error("Certificate verification error:", err);

        if (active) {
          setError(true);
          setChecked(true);
        }
      }
    }

    verifyCertificate();

    return () => {
      active = false;
    };
  }, [params?.id]);

  const issuedAt = certificate?.certificateIssuedAt;

  const issuedDate = issuedAt
    ? typeof issuedAt.toDate === "function"
      ? issuedAt.toDate()
      : new Date(issuedAt)
    : null;

  return (
    <main className="flex min-h-screen items-center justify-center bg-[#F7F6FC] px-4 py-10">
      <section className="w-full max-w-xl rounded-2xl border border-gray-100 bg-white p-8 text-center shadow-sm">

        <p className="font-extrabold tracking-[0.3em] text-[#4F46E5]">
          {t.brand}
        </p>

        <h1 className="mt-4 text-2xl font-extrabold text-[#1E1B4B]">
          {t.title}
        </h1>

        <p className="mt-2 text-sm text-gray-500">{t.subtitle}</p>

        {!checked ? (
          <p className="mt-6 text-gray-600">{t.checking}</p>
        ) : error ? (
          <div className="mt-6 rounded-xl bg-amber-50 p-4 font-semibold text-amber-800">
            {t.verifyError}
          </div>
        ) : certificate ? (
          <>
            <div className="mt-6 rounded-xl bg-emerald-50 p-4 font-semibold text-emerald-800">
              {t.valid}
            </div>

            <p className="mt-3 text-sm text-gray-600">
              {t.validText}
            </p>

            <dl className="mt-6 space-y-3 text-left">
              <VerifyRow
                label={t.participant}
                value={certificate.participant?.fullName}
              />

              <VerifyRow
                label={t.event}
                value={certificate.event?.name}
              />

              <VerifyRow
                label={t.certificateId}
                value={certificate.certificateId}
              />

              <VerifyRow
                label={t.issuedAt}
                value={
                  issuedDate
                    ? issuedDate.toLocaleString(t.locale)
                    : "—"
                }
              />
            </dl>
          </>
        ) : (
          <div className="mt-6 rounded-xl bg-red-50 p-4 font-semibold text-red-800">
            {t.notFound}
          </div>
        )}

        <p className="mt-6 text-xs text-gray-500">{t.footer}</p>

        <Link
          href="/"
          className="mt-5 inline-block font-semibold text-[#4F46E5] hover:underline"
        >
          {t.backHome}
        </Link>

      </section>
    </main>
  );
}

function VerifyRow({ label, value }) {
  return (
    <div className="border-b border-gray-100 pb-2">
      <dt className="text-xs uppercase text-gray-500">{label}</dt>

      <dd className="mt-1 break-words font-semibold text-[#1E1B4B]">
        {value || "—"}
      </dd>
    </div>
  );
}
