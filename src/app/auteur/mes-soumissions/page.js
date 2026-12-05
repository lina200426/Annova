"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";

import {
  BookOpen,
  CalendarDays,
  FileText,
  ArrowRight,
  Clock,
} from "lucide-react";

import { onAuthStateChanged } from "firebase/auth";
import {
  collection,
  onSnapshot,
  query,
  where,
} from "firebase/firestore";

import { auth, db } from "@/lib/firebase";
import useLanguage from "@/lib/useLanguage";
import Header from "@/components/layout/Header";

const copy = {
  fr: {
    title: "Mes soumissions",
    subtitle:
      "Retrouvez toutes les communications que vous avez soumises et suivez leur état.",
    loading: "Chargement de vos soumissions...",
    emptyTitle: "Aucune soumission pour le moment",
    emptyText:
      "Vous n'avez encore soumis aucune communication. Consultez les appels ouverts pour commencer.",
    submit: "Soumettre une communication",
    event: "Manifestation",
    submitted: "Soumise le",
    status: "Statut",
    open: "Ouvrir le document",
    decisionComment: "Commentaire du comité",
    revisionCta: "Soumettre une version révisée",
    revisionNote:
      "Le comité demande une nouvelle version. Déposez une communication révisée en citant la référence ci-dessus.",
    statuses: {
      submitted: "Soumise",
      under_review: "En évaluation",
      accepted: "Acceptée",
      rejected: "Refusée",
      revision: "Révision demandée",
    },
  },
  en: {
    title: "My submissions",
    subtitle:
      "Find every paper you have submitted and follow its review status.",
    loading: "Loading your submissions...",
    emptyTitle: "No submissions yet",
    emptyText:
      "You have not submitted any paper yet. Browse the open calls to get started.",
    submit: "Submit a paper",
    event: "Event",
    submitted: "Submitted on",
    status: "Status",
    open: "Open document",
    decisionComment: "Committee comment",
    revisionCta: "Submit a revised version",
    revisionNote:
      "The committee requests a new version. Submit a revised paper referencing the number above.",
    statuses: {
      submitted: "Submitted",
      under_review: "Under review",
      accepted: "Accepted",
      rejected: "Rejected",
      revision: "Revision requested",
    },
  },
};

function formatDate(value, language) {
  if (!value) return "—";

  try {
    const date = value?.toDate ? value.toDate() : new Date(value);

    return new Intl.DateTimeFormat(language === "en" ? "en-GB" : "fr-FR", {
      day: "2-digit",
      month: "short",
      year: "numeric",
    }).format(date);
  } catch {
    return "—";
  }
}

export default function MySubmissionsPage() {
  const router = useRouter();
  const { language } = useLanguage();

  const currentLanguage = language === "en" ? "en" : "fr";
  const t = copy[currentLanguage];

  const [submissions, setSubmissions] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let unsubscribeSnapshot = null;

    const unsubscribeAuth = onAuthStateChanged(auth, (user) => {
      if (unsubscribeSnapshot) {
        unsubscribeSnapshot();
        unsubscribeSnapshot = null;
      }

      if (!user) {
        setSubmissions([]);
        setLoading(false);
        return;
      }

      setLoading(true);

      const submissionsQuery = query(
        collection(db, "submissions"),
        where("authorId", "==", user.uid)
      );

      unsubscribeSnapshot = onSnapshot(
        submissionsQuery,
        (snapshot) => {
          const items = snapshot.docs
            .map((item) => ({ id: item.id, ...item.data() }))
            .sort((a, b) => {
              const first = a.submittedAt?.seconds || 0;
              const second = b.submittedAt?.seconds || 0;
              return second - first;
            });

          setSubmissions(items);
          setLoading(false);
        },
        (error) => {
          console.error("Submissions loading error:", error);
          setSubmissions([]);
          setLoading(false);
        }
      );
    });

    return () => {
      unsubscribeAuth();
      if (unsubscribeSnapshot) unsubscribeSnapshot();
    };
  }, []);

  return (
    <main className="annova-content author-submissions-page">
      <Header variant="dashboard" />

      <div className="mx-auto w-full max-w-5xl">
        <header className="mb-8">
          <span className="inline-flex items-center gap-2 rounded-full bg-indigo-50 px-3 py-1.5 text-xs font-bold uppercase tracking-widest text-indigo-700">
            <BookOpen size={14} />
            {currentLanguage === "fr" ? "Espace auteur" : "Author area"}
          </span>

          <h1 className="mt-4 text-3xl font-extrabold text-[var(--navy)]">
            {t.title}
          </h1>

          <p className="mt-2 max-w-2xl text-sm leading-6 text-slate-500">
            {t.subtitle}
          </p>
        </header>

        {loading ? (
          <div className="annova-card flex items-center justify-center gap-3 py-16 text-slate-500">
            <Clock size={20} className="animate-spin" />
            {t.loading}
          </div>
        ) : submissions.length === 0 ? (
          <div className="annova-card py-14 text-center">
            <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-2xl bg-indigo-50 text-indigo-600">
              <FileText size={26} />
            </div>

            <h2 className="text-lg font-bold text-[var(--navy)]">
              {t.emptyTitle}
            </h2>

            <p className="mx-auto mt-2 max-w-md text-sm leading-6 text-slate-500">
              {t.emptyText}
            </p>

            <button
              type="button"
              onClick={() => router.push("/auteur/soumission")}
              className="mt-6 inline-flex items-center gap-2 rounded-xl bg-[var(--blue)] px-5 py-3 text-sm font-bold text-white transition hover:-translate-y-0.5 hover:shadow-lg"
            >
              {t.submit}
              <ArrowRight size={16} />
            </button>
          </div>
        ) : (
          <div className="grid gap-5 sm:grid-cols-2">
            {submissions.map((submission) => {
              const status =
                t.statuses[submission.status] || submission.status || "—";

              return (
                <article
                  key={submission.id}
                  className="annova-card group flex flex-col"
                >
                  <div className="mb-4 flex items-center justify-between gap-3">
                    <span className="rounded-full bg-slate-100 px-3 py-1 text-xs font-bold text-slate-600">
                      {submission.submissionNumber || submission.id.slice(0, 8)}
                    </span>

                    <span className="rounded-full bg-indigo-50 px-3 py-1 text-xs font-bold text-indigo-700">
                      {status}
                    </span>
                  </div>

                  <h2 className="text-lg font-extrabold leading-7 text-[var(--navy)]">
                    {submission.title || "—"}
                  </h2>

                  <p className="mt-2 flex items-center gap-2 text-sm text-slate-500">
                    <CalendarDays size={15} />
                    {submission.eventTitle || t.event}
                  </p>

                  <p className="mt-1 text-xs text-slate-400">
                    {t.submitted} {formatDate(submission.submittedAt, currentLanguage)}
                  </p>

                  {submission.abstract && (
                    <p className="mt-4 line-clamp-3 flex-1 text-sm leading-6 text-slate-500">
                      {submission.abstract}
                    </p>
                  )}

                  {submission.decisionComment && (
                    <div className="mt-4 rounded-xl bg-slate-50 p-4">
                      <p className="text-[10px] font-extrabold uppercase tracking-wide text-slate-400">
                        {t.decisionComment}
                      </p>
                      <p className="mt-1 whitespace-pre-line text-sm leading-6 text-slate-600">
                        {submission.decisionComment}
                      </p>
                    </div>
                  )}

                  {submission.status === "revision" && (
                    <div className="mt-4 rounded-xl border border-amber-200 bg-amber-50 p-4">
                      <p className="text-xs leading-5 text-amber-800">
                        {t.revisionNote}
                      </p>

                      <Link
                        href={`/auteur/soumission/${encodeURIComponent(
                          submission.eventId
                        )}`}
                        className="mt-3 inline-flex items-center gap-2 rounded-lg bg-amber-600 px-3.5 py-2 text-xs font-bold text-white transition hover:bg-amber-700"
                      >
                        {t.revisionCta}
                        <ArrowRight size={14} />
                      </Link>
                    </div>
                  )}

                  {submission.file?.url && (
                    <a
                      href={submission.file.url}
                      target="_blank"
                      rel="noreferrer"
                      className="mt-5 inline-flex items-center gap-2 text-sm font-bold text-[var(--blue)] transition group-hover:gap-3"
                    >
                      <FileText size={15} />
                      {t.open}
                      <ArrowRight size={15} />
                    </a>
                  )}
                </article>
              );
            })}
          </div>
        )}

        <div className="mt-10">
          <Link
            href="/auteur/soumission"
            className="inline-flex items-center gap-2 text-sm font-bold text-[var(--blue)] transition hover:gap-3"
          >
            {t.submit}
            <ArrowRight size={16} />
          </Link>
        </div>
      </div>
    </main>
  );
}
