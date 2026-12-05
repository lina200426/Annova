"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { onAuthStateChanged } from "firebase/auth";
import {
  collection,
  getDocs,
  query,
  where,
} from "firebase/firestore";

import { auth, db } from "@/lib/firebase";
import useLanguage from "@/lib/useLanguage";
import Header from "@/components/layout/Header";

const copy = {
  fr: {
    loading: "Chargement des appels à communications...",
    loginRequired: "Connexion requise",
    loginText:
      "Connectez-vous à votre compte auteur pour soumettre une communication.",
    eyebrow: "ESPACE AUTEUR",
    title: "Appels à communications ouverts",
    subtitle:
      "Sélectionnez une manifestation scientifique pour soumettre votre communication.",
    loadError: "Impossible de charger les appels à communications.",
    emptyTitle: "Aucun appel disponible",
    emptyText:
      "Il n'y a actuellement aucun appel à communications ouvert. Consultez cette page ultérieurement.",
    openCall: "Appel ouvert",
    defaultType: "Manifestation scientifique",
    openingDate: "Date d'ouverture",
    deadline: "Date limite",
    submit: "Soumettre une communication →",
  },
  en: {
    loading: "Loading open calls...",
    loginRequired: "Sign-in required",
    loginText: "Sign in to your author account to submit a paper.",
    eyebrow: "AUTHOR AREA",
    title: "Open calls for papers",
    subtitle:
      "Select a scientific event to submit your paper.",
    loadError: "Unable to load the calls for papers.",
    emptyTitle: "No open call available",
    emptyText:
      "There is no open call for papers at the moment. Please check this page later.",
    openCall: "Open call",
    defaultType: "Scientific event",
    openingDate: "Opening date",
    deadline: "Deadline",
    submit: "Submit a paper →",
  },
};

export default function ChooseEventPage() {
  const { language } = useLanguage();
  const t = copy[language === "en" ? "en" : "fr"];

  const [user, setUser] = useState(null);
  const [events, setEvents] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (currentUser) => {
      setUser(currentUser);

      if (!currentUser) {
        setEvents([]);
        setLoading(false);
        return;
      }

      try {
        const eventsQuery = query(
          collection(db, "events"),
          where("status", "==", "validation_final")
        );

        const snapshot = await getDocs(eventsQuery);

        const today = new Date().toLocaleDateString("en-CA");

        const availableEvents = snapshot.docs
          .map((document) => ({
            id: document.id,
            ...document.data(),
          }))
          .filter((event) => {
            const call = event.callForPapers;

            if (!call || call.status !== "published") return false;

            const openingDate = call.openingDate || "";
            const deadline = call.submissionDeadline || "";

            return (
              (!openingDate || today >= openingDate) &&
              (!deadline || today <= deadline)
            );
          });

        setEvents(availableEvents);
      } catch (err) {
        console.error(err);
        setError(t.loadError);
      } finally {
        setLoading(false);
      }
    });

    return () => unsubscribe();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  if (loading) {
    return (
      <main className="submission-page">
        <Header variant="dashboard" />

        <div className="submission-container">
          <p>{t.loading}</p>
        </div>
      </main>
    );
  }

  if (!user) {
    return (
      <main className="submission-page">
        <Header variant="dashboard" />

        <div className="submission-container">
          <div className="submission-card">
            <h1>{t.loginRequired}</h1>
            <p>{t.loginText}</p>
          </div>
        </div>
      </main>
    );
  }

  return (
    <main className="submission-page">
      <Header variant="dashboard" />

      <div className="submission-container">
        <div className="submission-header">
          <span className="submission-eyebrow">{t.eyebrow}</span>
          <h1>{t.title}</h1>
          <p>{t.subtitle}</p>
        </div>

        {error && <div className="submission-error">{error}</div>}

        {!error && events.length === 0 && (
          <div className="submission-card submission-empty">
            <h2>{t.emptyTitle}</h2>
            <p>{t.emptyText}</p>
          </div>
        )}

        <div className="submission-events">
          {events.map((event) => (
            <article className="submission-card" key={event.id}>
              <span className="submission-status">{t.openCall}</span>

              <h2>{event.title}</h2>

              <p className="submission-event-info">
                {event.type || t.defaultType}
              </p>

              <div className="submission-dates">
                <div>
                  <span>{t.openingDate}</span>
                  <strong>{event.callForPapers.openingDate || "—"}</strong>
                </div>

                <div>
                  <span>{t.deadline}</span>
                  <strong>
                    {event.callForPapers.submissionDeadline || "—"}
                  </strong>
                </div>
              </div>

              <Link
                href={`/auteur/soumission/${event.id}`}
                className="submission-primary-btn"
              >
                {t.submit}
              </Link>
            </article>
          ))}
        </div>
      </div>
    </main>
  );
}
