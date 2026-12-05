"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";

import { doc, getDoc } from "firebase/firestore";

import { db } from "@/lib/firebase";
import Header from "@/components/layout/Header";
import CommunicationForm from "@/components/submissions/CommunicationForm";
import useLanguage from "@/lib/useLanguage";

const copy = {
  fr: {
    loading: "Chargement de l'appel...",
    back: "← Retour aux appels",
    eyebrow: "SOUMISSION SCIENTIFIQUE",
    title: "Publier une communication",
    text: "Votre communication est directement liée à cette manifestation et à votre compte auteur.",
    event: "Manifestation scientifique",
    deadline: "Date limite de soumission",
    notSpecified: "Non précisée",
    missing: "Cette manifestation n'existe pas.",
    notOpen:
      "Cette manifestation n'est pas ouverte aux soumissions. Seules les manifestations validées par le rectorat acceptent des communications.",
  },
  en: {
    loading: "Loading the call...",
    back: "← Back to calls",
    eyebrow: "SCIENTIFIC SUBMISSION",
    title: "Publish a paper",
    text: "Your paper is linked directly to this event and to your author account.",
    event: "Scientific event",
    deadline: "Submission deadline",
    notSpecified: "Not specified",
    missing: "This event does not exist.",
    notOpen:
      "This event is not open for submissions. Only events approved by the rectorate accept papers.",
  },
};

export default function SubmissionPage() {
  const params = useParams();
  const eventId = params?.eventId;

  const { language } = useLanguage();
  const t = copy[language === "en" ? "en" : "fr"];

  const [event, setEvent] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;

    const load = async () => {
      try {
        setLoading(true);
        setError("");

        if (!eventId) {
          setError(t.missing);
          return;
        }

        const snapshot = await getDoc(doc(db, "events", eventId));

        if (!snapshot.exists()) {
          if (active) setError(t.missing);
          return;
        }

        const data = { id: snapshot.id, ...snapshot.data() };

        if (data.status !== "validation_final") {
          if (active) setError(t.notOpen);
          return;
        }

        if (active) setEvent(data);
      } catch (err) {
        console.error("Event load error:", err);

        if (active) setError(t.missing);
      } finally {
        if (active) setLoading(false);
      }
    };

    load();

    return () => {
      active = false;
    };
  }, [eventId, t.missing, t.notOpen]);

  if (loading) {
    return (
      <main className="submission-page">
        <Header variant="dashboard" />

        <div className="submission-container">
          <div className="submission-card">
            <div className="flex items-center gap-3 text-sm font-semibold text-slate-500">
              <span className="h-5 w-5 animate-spin rounded-full border-2 border-slate-200 border-t-indigo-600" />
              {t.loading}
            </div>
          </div>
        </div>
      </main>
    );
  }

  if (!event) {
    return (
      <main className="submission-page">
        <Header variant="dashboard" />

        <div className="submission-container">
          <div className="submission-card">
            <div className="submission-error">{error}</div>

            <Link
              href="/auteur/soumission"
              className="submission-secondary-btn mt-4 inline-flex"
            >
              {t.back}
            </Link>
          </div>
        </div>
      </main>
    );
  }

  return (
    <main className="submission-page">
      <Header variant="dashboard" />

      <div className="submission-container">
        <Link
          href="/auteur/soumission"
          className="mb-5 inline-flex text-sm font-bold text-indigo-600 transition hover:text-indigo-800"
        >
          {t.back}
        </Link>

        <div className="submission-header">
          <span className="submission-eyebrow">{t.eyebrow}</span>
          <h1>{t.title}</h1>
          <p>{t.text}</p>
        </div>

        <div className="submission-event-banner">
          <span>{t.event}</span>
          <h2>{event.title}</h2>
          <p>
            {t.deadline}:{" "}
            {event.callForPapers?.submissionDeadline || t.notSpecified}
          </p>
        </div>

        <CommunicationForm event={event} />
      </div>
    </main>
  );
}
