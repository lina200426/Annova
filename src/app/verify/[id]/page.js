
"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";

import { db } from "@/lib/firebase";

import {
  collection,
  getDocs,
  query,
  where,
  limit,
} from "firebase/firestore";

export default function VerifyCertificatePage() {
  const params = useParams();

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
    <main className="flex min-h-screen items-center justify-center bg-slate-100 px-4 py-10">
      <section className="w-full max-w-xl rounded-2xl border bg-white p-8 text-center shadow-sm">

        <p className="font-bold tracking-[0.3em] text-teal-700">
          ANNOVA
        </p>

        <h1 className="mt-4 text-2xl font-bold">
          Certificate verification
        </h1>

        <p className="mt-2 text-sm text-slate-500">
          Official certificate authenticity verification
        </p>

        {!checked ? (
          <p className="mt-6 text-slate-600">
            Checking certificate...
          </p>
        ) : error ? (
          <div className="mt-6 rounded-xl bg-amber-50 p-4 font-semibold text-amber-800">
            Unable to verify certificate. Please try again later.
          </div>
        ) : certificate ? (
          <>
            <div className="mt-6 rounded-xl bg-emerald-50 p-4 font-semibold text-emerald-800">
              ✓ VALID CERTIFICATE
            </div>

            <p className="mt-3 text-sm text-slate-600">
              This certificate has been successfully verified
              in the ANNOVA database.
            </p>

            <dl className="mt-6 space-y-3 text-left">
              <VerifyRow
                label="Participant"
                value={certificate.participant?.fullName}
              />

              <VerifyRow
                label="Event"
                value={certificate.event?.name}
              />

              <VerifyRow
                label="Certificate ID"
                value={certificate.certificateId}
              />

              <VerifyRow
                label="Issued at"
                value={
                  issuedDate
                    ? issuedDate.toLocaleString("en-GB")
                    : "—"
                }
              />
            </dl>
          </>
        ) : (
          <div className="mt-6 rounded-xl bg-red-50 p-4 font-semibold text-red-800">
            ✕ Certificate not found or not valid
          </div>
        )}

        <p className="mt-6 text-xs text-slate-500">
          This verification is based on certificate records
          stored in the ANNOVA database.
        </p>

        <Link
          href="/"
          className="mt-5 inline-block text-teal-700 hover:underline"
        >
          Back to home
        </Link>

      </section>
    </main>
  );
}

function VerifyRow({ label, value }) {
  return (
    <div className="border-b pb-2">
      <dt className="text-xs uppercase text-slate-500">
        {label}
      </dt>

      <dd className="mt-1 break-words font-semibold">
        {value || "—"}
      </dd>
    </div>
  );
}
