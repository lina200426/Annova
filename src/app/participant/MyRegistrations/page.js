
"use client";

import { useEffect, useState } from "react";
import Link from "next/link";

import Header from "@/components/layout/Header";
import useLanguage from "@/lib/useLanguage";

import { auth, db } from "@/lib/firebase";

import { onAuthStateChanged } from "firebase/auth";

import {
  collection,
  getDocs,
  query,
  where,
} from "firebase/firestore";

export default function RegistrationsPage() {
  const { language, isLoaded } = useLanguage();

  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [userLoggedIn, setUserLoggedIn] = useState(false);

  const en = language === "en";

  useEffect(() => {
    if (!isLoaded) return;

    let active = true;

    const unsubscribe = onAuthStateChanged(auth, async (user) => {
      if (!active) return;

      if (!user) {
        setUserLoggedIn(false);
        setItems([]);
        setLoading(false);
        return;
      }

      setUserLoggedIn(true);
      setLoading(true);
      setError("");

      try {
        // Get registrations belonging to the current user
        const registrationsQuery = query(
          collection(db, "registrations"),
          where("participantId", "==", user.uid)
        );

        const snapshot = await getDocs(registrationsQuery);

        if (!active) return;

        const registrations = snapshot.docs.map((document) => ({
          id: document.id,
          ...document.data(),
        }));

        // Sort registrations by creation date
        registrations.sort((a, b) => {
          const dateA = a.createdAt?.toMillis?.() || 0;
          const dateB = b.createdAt?.toMillis?.() || 0;

          return dateB - dateA;
        });

        setItems(registrations);

      } catch (err) {
        console.error("Error loading registrations:", err);

        if (active) {
          setError(
            en
              ? "Unable to load your registrations."
              : "Impossible de charger vos inscriptions."
          );
        }
      } finally {
        if (active) setLoading(false);
      }
    });

    return () => {
      active = false;
      unsubscribe();
    };
  }, [isLoaded, en]);

  const isPaid = (item) =>
    item.paymentStatus === "Paid" ||
    item.paymentStatus === "Simulated";

  const isPresent = (item) =>
    item.attendanceStatus === "Present" ||
    item.attendanceStatus === "Checked In";

  if (!isLoaded || loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        {en ? "Loading..." : "Chargement..."}
      </div>
    );
  }

  return (
    <div className="min-h-screen">
      <Header variant="participant" />

      <main className="annova-content annova-page-content">

        <div className="annova-page-heading">
        <h1>
          {en ? "My registrations" : "Mes inscriptions"}
        </h1>

        <p className="mt-2 text-slate-600">
          {en
            ? "Review your registration and payment status."
            : "Consultez vos inscriptions et leur état de paiement."}
        </p>
        </div>

        {!userLoggedIn ? (
          <div className="mt-8 rounded-2xl border bg-white p-8 text-center">
            <p>
              {en
                ? "Please log in to view your registrations."
                : "Veuillez vous connecter pour consulter vos inscriptions."}
            </p>

            <Link
              href="/Login"
              className="mt-4 inline-block rounded-lg bg-teal-700 px-5 py-3 text-white"
            >
              {en ? "Login" : "Connexion"}
            </Link>
          </div>
        ) : error ? (
          <div className="mt-8 rounded-2xl border border-red-200 bg-red-50 p-6 text-red-700">
            {error}
          </div>
        ) : items.length === 0 ? (
          <div className="mt-8 rounded-2xl border bg-white p-8 text-center">

            <p>
              {en
                ? "You have no registrations yet."
                : "Vous n'avez pas encore d'inscription."}
            </p>

            <Link
              href="/participant/Registration"
              className="mt-4 inline-block rounded-lg bg-teal-700 px-5 py-3 text-white"
            >
              {en ? "Register now" : "S'inscrire"}
            </Link>

          </div>
        ) : (
          <div className="annova-card-list">

            {items.map((item) => (
              <article
                key={item.id}
                className="annova-data-card"
              >

                <div className="registration-list-card-header">

                  <div className="registration-list-event">
                    <span className="registration-list-kicker">
                      UBMA NOVA · {en ? "EVENT REGISTRATION" : "INSCRIPTION À L'ÉVÉNEMENT"}
                    </span>
                    <h2>
                      {item.event?.name || "Scientific Event"}
                    </h2>

                    <p>
                      {item.participant?.fullName || "—"}
                      {" · "}
                      {item.category || "—"}
                      {" · "}
                      {item.event?.date ||
                        (en
                          ? "Date not specified"
                          : "Date non précisée")}
                    </p>
                  </div>

                  <div className="registration-list-statuses">

                    <span
                      className={`rounded-full px-3 py-1 text-xs font-semibold ${
                        isPaid(item)
                          ? "bg-emerald-100 text-emerald-800"
                          : "bg-amber-100 text-amber-800"
                      }`}
                    >
                      {isPaid(item)
                        ? (en ? "Paid" : "Payé")
                        : (en
                            ? "Payment pending"
                            : "Paiement en attente")}
                    </span>

                    <span
                      className={`rounded-full px-3 py-1 text-xs font-semibold ${
                        isPresent(item)
                          ? "bg-blue-100 text-blue-800"
                          : "bg-slate-100 text-slate-600"
                      }`}
                    >
                      {isPresent(item)
                        ? (en ? "Present" : "Présent")
                        : (en
                            ? "Not checked in"
                            : "Non présent")}
                    </span>

                  </div>
                </div>

                <div className="registration-list-actions">

                  <Link
                    href={`/participant/RegistrationDetails?id=${encodeURIComponent(item.id)}`}
                    className="registration-list-button registration-list-button-secondary"
                  >
                    {en ? "View details" : "Voir les détails"}
                  </Link>

                  {!isPaid(item) && (
                    <Link
                      href={`/participant/Payment?id=${encodeURIComponent(item.id)}`}
                      className="registration-list-button registration-list-button-primary"
                    >
                      {en ? "Complete payment" : "Effectuer le paiement"}
                    </Link>
                  )}

                </div>

              </article>
            ))}

          </div>
        )}

      </main>
    </div>
  );
}
