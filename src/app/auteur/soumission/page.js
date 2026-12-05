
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

export default function ChooseEventPage() {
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
        setError("Impossible de charger les appels à communications.");
      } finally {
        setLoading(false);
      }
    });

    return () => unsubscribe();
  }, []);

  if (loading) {
    return (
      <main className="submission-page">
        <div className="submission-container">
          <p>Chargement des appels à communications...</p>
        </div>
      </main>
    );
  }

  if (!user) {
    return (
      <main className="submission-page">
        <div className="submission-container">
          <div className="submission-card">
            <h1>Connexion requise</h1>
            <p>Connectez-vous à votre compte auteur pour soumettre une communication.</p>
          </div>
        </div>
      </main>
    );
  }

  return (
    <main className="submission-page">
      <div className="submission-container">
        <div className="submission-header">
          <span className="submission-eyebrow">ESPACE AUTEUR</span>
          <h1>Appels à communications ouverts</h1>
          <p>
            Sélectionnez une manifestation scientifique pour soumettre
            votre communication.
          </p>
        </div>

        {error && <div className="submission-error">{error}</div>}

        {!error && events.length === 0 && (
          <div className="submission-card submission-empty">
            <h2>Aucun appel disponible</h2>
            <p>
              Il n'y a actuellement aucun appel à communications ouvert.
              Consultez cette page ultérieurement.
            </p>
          </div>
        )}

        <div className="submission-events">
          {events.map((event) => (
            <article className="submission-card" key={event.id}>
              <span className="submission-status">Appel ouvert</span>

              <h2>{event.title}</h2>

              <p className="submission-event-info">
                {event.type || "Manifestation scientifique"}
              </p>

              <div className="submission-dates">
                <div>
                  <span>Date d'ouverture</span>
                  <strong>{event.callForPapers.openingDate || "—"}</strong>
                </div>

                <div>
                  <span>Date limite</span>
                  <strong>
                    {event.callForPapers.submissionDeadline || "—"}
                  </strong>
                </div>
              </div>

              <Link
                href={`/auteur/soumission/${event.id}`}
                className="submission-primary-btn"
              >
                Soumettre une communication →
              </Link>
            </article>
          ))}
        </div>
      </div>
    </main>
  );
}
