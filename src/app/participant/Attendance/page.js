
"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";

import Header from "@/components/layout/Header";
import useLanguage from "@/lib/useLanguage";

import { auth, db } from "@/lib/firebase";
import { onAuthStateChanged } from "firebase/auth";

import {
  collection,
  doc,
  getDocs,
  query,
  where,
  runTransaction,
  serverTimestamp,
} from "firebase/firestore";

// Check payment status
function isPaid(registration) {
  return (
    registration?.paymentStatus === "Paid" ||
    registration?.paymentStatus === "Simulated"
  );
}

// Check attendance status
function isPresent(registration) {
  const status = String(registration?.attendanceStatus || "")
    .toLowerCase()
    .trim();

  return ["present", "checked in", "checked-in"].includes(status);
}

// Load registrations from Firestore
async function fetchRegistrations() {
  const snapshot = await getDocs(collection(db, "registrations"));

  return snapshot.docs.map((item) => ({
    id: item.id,
    ...item.data(),
  }));
}

export default function AttendancePage() {
  const { language, isLoaded } = useLanguage();

  const [registrations, setRegistrations] = useState([]);
  const [token, setToken] = useState("");
  const [message, setMessage] = useState(null);
  const [scannerError, setScannerError] = useState("");
  const [user, setUser] = useState(null);

  const [loading, setLoading] = useState(true);
  const [checking, setChecking] = useState(false);

  const scannerRef = useRef(null);
  const [scannerActive, setScannerActive] = useState(false);

  const en = language === "en";

  // Load registrations
  const refresh = async () => {
    try {
      const data = await fetchRegistrations();
      setRegistrations(data);
    } catch (error) {
      console.error("Error loading registrations:", error);
      setMessage({
        type: "error",
        text: en
          ? "Could not load registrations. Check your permissions."
          : "Impossible de charger les inscriptions. Vérifiez vos autorisations.",
      });
    }
  };

  // Authentication and initial loading
  useEffect(() => {
    if (!isLoaded) return;

    const unsubscribe = onAuthStateChanged(auth, async (currentUser) => {
      setUser(currentUser);

      if (!currentUser) {
        setRegistrations([]);
        setLoading(false);
        return;
      }

      setLoading(true);
      await refresh();
      setLoading(false);
    });

    return () => unsubscribe();
  }, [isLoaded]);

  // Refresh when returning to the page
  useEffect(() => {
    if (!user) return;

    const handleFocus = () => {
      refresh();
    };

    window.addEventListener("focus", handleFocus);

    return () => {
      window.removeEventListener("focus", handleFocus);
    };
  }, [user]);

  // Check in participant using QR token
  const checkIn = async (rawToken) => {
    const cleanToken = String(rawToken || "").trim();

    if (!cleanToken) {
      setMessage({
        type: "error",
        text: en
          ? "Enter or scan a QR token."
          : "Saisissez ou scannez un jeton QR.",
      });
      return;
    }

    if (!user) {
      setMessage({
        type: "error",
        text: en
          ? "You must be logged in to record attendance."
          : "Vous devez être connecté pour enregistrer une présence.",
      });
      return;
    }

    if (checking) return;

    setChecking(true);
    setMessage(null);

    try {
      // Search for registration using QR token
      const registrationsQuery = query(
        collection(db, "registrations"),
        where("qrToken", "==", cleanToken)
      );

      const snapshot = await getDocs(registrationsQuery);

      if (snapshot.empty) {
        setMessage({
          type: "error",
          text: en
            ? "Invalid QR code. No registration was found."
            : "Code QR invalide. Aucune inscription trouvée.",
        });
        return;
      }

      const registrationDoc = snapshot.docs[0];
      const registrationRef = doc(
        db,
        "registrations",
        registrationDoc.id
      );

      // Verify and update attendance atomically
      const result = await runTransaction(db, async (transaction) => {
        const latestSnapshot = await transaction.get(registrationRef);

        if (!latestSnapshot.exists()) {
          return { status: "not_found" };
        }

        const registration = latestSnapshot.data();

        // Verify QR token
        if (registration.qrToken !== cleanToken) {
          return { status: "invalid_token" };
        }

        // Verify payment
        if (!isPaid(registration)) {
          return { status: "not_paid" };
        }

        // Prevent duplicate check-in
        if (isPresent(registration)) {
          return {
            status: "already_checked_in",
            name: registration.participant?.fullName || "participant",
          };
        }

        // Save attendance in Firestore
        transaction.update(registrationRef, {
          attendanceStatus: "Present",
          attendanceCheckedAt: serverTimestamp(),
          checkedBy: user.uid,
          updatedAt: serverTimestamp(),
        });

        return {
          status: "success",
          name: registration.participant?.fullName || "participant",
        };
      });

      // Display result
      if (result.status === "success") {
        setToken("");

        setMessage({
          type: "success",
          text: en
            ? `Check-in successful for ${result.name}.`
            : `Présence enregistrée pour ${result.name}.`,
        });

        await refresh();
      } else if (result.status === "already_checked_in") {
        setMessage({
          type: "warning",
          text: en
            ? `Already checked in: ${result.name}.`
            : `Présence déjà enregistrée : ${result.name}.`,
        });
      } else if (result.status === "not_paid") {
        setMessage({
          type: "error",
          text: en
            ? "Payment is not confirmed."
            : "Le paiement n'est pas confirmé.",
        });
      } else {
        setMessage({
          type: "error",
          text: en
            ? "Invalid QR code or registration not found."
            : "Code QR invalide ou inscription introuvable.",
        });
      }
    } catch (error) {
      console.error("Attendance check-in error:", error);

      setMessage({
        type: "error",
        text: en
          ? "An error occurred while recording attendance."
          : "Une erreur est survenue lors de l'enregistrement de la présence.",
      });
    } finally {
      setChecking(false);
    }
  };

  // Start QR scanner
  const startScanner = async () => {
    setScannerError("");

    try {
      if (scannerRef.current) return;

      const { Html5QrcodeScanner } = await import("html5-qrcode");

      const scanner = new Html5QrcodeScanner(
        "annova-qr-reader",
        {
          fps: 10,
          qrbox: { width: 230, height: 230 },
        },
        false
      );

      scanner.render(
        (decodedText) => {
          checkIn(decodedText);

          scanner.clear().catch(() => {});
          scannerRef.current = null;
          setScannerActive(false);
        },
        () => {}
      );

      scannerRef.current = scanner;
      setScannerActive(true);
    } catch (error) {
      console.error("QR scanner error:", error);

      setScannerError(
        en
          ? "Could not start the camera. Check browser permission or use manual token entry."
          : "Impossible de démarrer la caméra. Vérifiez les autorisations ou saisissez le jeton manuellement."
      );
    }
  };

  // Stop scanner when leaving the page
  useEffect(() => {
    return () => {
      if (scannerRef.current) {
        scannerRef.current.clear().catch(() => {});
        scannerRef.current = null;
      }
    };
  }, []);

  const presentCount = registrations.filter(isPresent).length;

  // Loading
  if (!isLoaded || loading) {
    return (
      <div className="min-h-screen">
        <Header variant="participant" />
        <main className="annova-content p-10 text-center text-slate-600">
          {en ? "Loading attendance..." : "Chargement des présences..."}
        </main>
      </div>
    );
  }

  // Authentication required
  if (!user) {
    return (
      <div className="min-h-screen">
        <Header variant="participant" />
        <main className="annova-content mx-auto max-w-3xl p-8">
          <h1 className="text-2xl font-bold">
            {en ? "Authentication required" : "Authentification requise"}
          </h1>

          <p className="mt-2 text-slate-600">
            {en
              ? "Please log in to access attendance management."
              : "Veuillez vous connecter pour accéder à la gestion des présences."}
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

      <main className="annova-content mx-auto max-w-5xl px-4 py-10">
        <Link
          href="/participant/Dashboard"
          className="text-sm text-teal-700"
        >
          ← {en ? "Dashboard" : "Tableau de bord"}
        </Link>

        <h1 className="mt-4 text-3xl font-bold">
          {en
            ? "Attendance check-in"
            : "Enregistrement des présences"}
        </h1>

        <p className="mt-2 text-slate-600">
          {en
            ? "Staff: scan a participant badge QR code to record attendance."
            : "Équipe d'accueil : scannez le QR code du badge pour enregistrer la présence."}
        </p>

        <div className="mt-6 rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-900">
          {en
            ? "Attendance is saved in Firebase Firestore. Only authenticated and authorized staff should have access to this page."
            : "Les présences sont enregistrées dans Firebase Firestore. Seul le personnel authentifié et autorisé doit avoir accès à cette page."}
        </div>

        <div className="mt-6 grid gap-6 md:grid-cols-2">
          {/* QR Scanner */}
          <section className="rounded-2xl border bg-white p-5 shadow-sm">
            <h2 className="text-xl font-bold">
              {en ? "Scan QR code" : "Scanner le QR code"}
            </h2>

            <div
              id="annova-qr-reader"
              className="mt-4 w-full overflow-hidden"
            />

            <button
              onClick={startScanner}
              disabled={scannerActive}
              className="mt-4 rounded-lg bg-teal-700 px-5 py-3 font-semibold text-white disabled:opacity-50"
            >
              {en ? "Start camera" : "Démarrer la caméra"}
            </button>

            {scannerError && (
              <p className="mt-3 text-sm text-red-700">
                {scannerError}
              </p>
            )}
          </section>

          {/* Manual Check-in */}
          <section className="rounded-2xl border bg-white p-5 shadow-sm">
            <h2 className="text-xl font-bold">
              {en ? "Manual check-in" : "Saisie manuelle"}
            </h2>

            <label
              className="mt-4 block text-sm font-medium"
              htmlFor="qr-token"
            >
              {en ? "QR token" : "Jeton QR"}
            </label>

            <input
              id="qr-token"
              value={token}
              onChange={(e) => setToken(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter") checkIn(token);
              }}
              className="mt-2 w-full rounded-lg border px-3 py-3"
              placeholder={
                en ? "Paste scanned token" : "Collez le jeton scanné"
              }
            />

            <button
              onClick={() => checkIn(token)}
              disabled={checking}
              className="mt-3 rounded-lg bg-slate-900 px-5 py-3 font-semibold text-white disabled:opacity-50"
            >
              {checking
                ? en
                  ? "Checking..."
                  : "Vérification..."
                : en
                  ? "Validate attendance"
                  : "Valider la présence"}
            </button>

            {message && (
              <p
                role="status"
                className={`mt-4 rounded-lg p-3 text-sm ${
                  message.type === "success"
                    ? "bg-emerald-50 text-emerald-800"
                    : message.type === "warning"
                      ? "bg-amber-50 text-amber-800"
                      : "bg-red-50 text-red-800"
                }`}
              >
                {message.text}
              </p>
            )}
          </section>
        </div>

        {/* Attendance Overview */}
        <section className="mt-8 rounded-2xl border bg-white p-5">
          <div className="flex flex-wrap justify-between gap-2">
            <h2 className="text-xl font-bold">
              {en ? "Attendance overview" : "Aperçu des présences"}
            </h2>

            <strong>
              {presentCount} / {registrations.length}{" "}
              {en ? "present" : "présents"}
            </strong>
          </div>

          {registrations.length === 0 ? (
            <p className="mt-4 text-sm text-slate-500">
              {en
                ? "No registrations found."
                : "Aucune inscription trouvée."}
            </p>
          ) : (
            <div className="mt-4 divide-y">
              {registrations.map((item) => (
                <div
                  key={item.id}
                  className="flex flex-wrap justify-between gap-2 py-3 text-sm"
                >
                  <span>
                    {item.participant?.fullName || "—"} ·{" "}
                    {item.event?.name || "—"}
                  </span>

                  <span
                    className={
                      isPresent(item)
                        ? "font-semibold text-emerald-700"
                        : "text-slate-500"
                    }
                  >
                    {isPresent(item)
                      ? en
                        ? "Present"
                        : "Présent"
                      : en
                        ? "Not checked in"
                        : "Non enregistré"}
                  </span>
                </div>
              ))}
            </div>
          )}
        </section>
      </main>
    </div>
  );
}
