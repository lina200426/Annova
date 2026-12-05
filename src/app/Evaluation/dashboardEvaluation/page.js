"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";

import { onAuthStateChanged } from "firebase/auth";
import {
  ArrowRight,
  CheckCircle2,
  ClipboardList,
  Clock3,
  FileSearch,
  Search,
  Timer,
  TriangleAlert,
} from "lucide-react";

import { auth } from "@/lib/firebase";
import Header from "@/components/layout/Header";
import Sidebar from "@/components/layout/Sidebar";
import useLanguage from "@/lib/useLanguage";

const copy = {
  fr: {
    kicker: "ESPACE ÉVALUATEUR",
    title: "Mes évaluations",
    text: "Consultez les communications qui vous sont assignées, suivez leur avancement et déposez vos rapports anonymisés.",
    refresh: "Actualiser",
    loading: "Chargement de vos évaluations...",
    errorTitle: "Chargement impossible",
    emptyTitle: "Aucune évaluation assignée",
    emptyText:
      "Dès que l'organisateur lancera l'assignation, vos communications apparaîtront ici.",
    search: "Rechercher une communication...",
    filters: {
      all: "Toutes",
      pending: "À commencer",
      in_progress: "Brouillons",
      completed: "Terminées",
    },
    statuses: {
      pending: "À commencer",
      in_progress: "Brouillon",
      completed: "Terminée",
    },
    stats: {
      total: "Assignées",
      pending: "À commencer",
      progress: "En cours",
      completed: "Terminées",
    },
    event: "Manifestation",
    theme: "Thème",
    reference: "Référence",
    submittedAt: "Soumise le",
    score: "Note",
    notScored: "Non notée",
    open: "Évaluer la communication",
    continue: "Continuer l'évaluation",
    review: "Consulter mon évaluation",
    deadline: "Date limite de l'appel",
    perPage: (count) => `${count} communication(s)`,
    loginRequired: "Vous devez être connecté pour accéder à vos évaluations.",
  },
  en: {
    kicker: "EVALUATOR AREA",
    title: "My evaluations",
    text: "Review the papers assigned to you, track your progress and submit anonymised reports.",
    refresh: "Refresh",
    loading: "Loading your evaluations...",
    errorTitle: "Unable to load",
    emptyTitle: "No evaluation assigned",
    emptyText:
      "As soon as the organizer runs the assignment, your papers will appear here.",
    search: "Search a paper...",
    filters: {
      all: "All",
      pending: "To start",
      in_progress: "Drafts",
      completed: "Completed",
    },
    statuses: {
      pending: "To start",
      in_progress: "Draft",
      completed: "Completed",
    },
    stats: {
      total: "Assigned",
      pending: "To start",
      progress: "In progress",
      completed: "Completed",
    },
    event: "Event",
    theme: "Topic",
    reference: "Reference",
    submittedAt: "Submitted on",
    score: "Score",
    notScored: "Not scored",
    open: "Evaluate the paper",
    continue: "Continue evaluation",
    review: "View my evaluation",
    deadline: "Call deadline",
    perPage: (count) => `${count} paper(s)`,
    loginRequired: "You must be signed in to access your evaluations.",
  },
};

const STATUS_STYLES = {
  pending: "bg-amber-50 text-amber-700 ring-amber-200",
  in_progress: "bg-indigo-50 text-indigo-700 ring-indigo-200",
  completed: "bg-emerald-50 text-emerald-700 ring-emerald-200",
};

function formatDate(value, language) {
  if (!value) return "—";

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) return "—";

  return date.toLocaleDateString(language === "en" ? "en-GB" : "fr-FR", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
}

export default function EvaluationDashboardPage() {
  const router = useRouter();
  const { language } = useLanguage();
  const isFrench = language !== "en";
  const t = copy[isFrench ? "fr" : "en"];

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [assignments, setAssignments] = useState([]);
  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState("all");
  const [reloadKey, setReloadKey] = useState(0);

  useEffect(() => {
    let active = true;

    const unsubscribe = onAuthStateChanged(auth, async (user) => {
      if (!active) return;

      if (!user) {
        router.replace(
          `/auth?returnUrl=${encodeURIComponent("/Evaluation/dashboardEvaluation")}`
        );
        return;
      }

      try {
        setLoading(true);
        setError("");

        const token = await user.getIdToken();

        const response = await fetch("/api/evaluations/assignments", {
          headers: { Authorization: `Bearer ${token}` },
          cache: "no-store",
        });

        const data = await response.json().catch(() => ({}));

        if (!response.ok) {
          throw new Error(data.message || t.errorTitle);
        }

        if (active) {
          setAssignments(Array.isArray(data.assignments) ? data.assignments : []);
        }
      } catch (err) {
        console.error("Evaluations load error:", err);

        if (active) {
          setError(err.message || t.errorTitle);
          setAssignments([]);
        }
      } finally {
        if (active) setLoading(false);
      }
    });

    return () => {
      active = false;
      unsubscribe();
    };
  }, [router, reloadKey, t.errorTitle]);

  const stats = useMemo(
    () => ({
      total: assignments.length,
      pending: assignments.filter((item) => item.evaluationStatus === "pending")
        .length,
      inProgress: assignments.filter(
        (item) => item.evaluationStatus === "in_progress"
      ).length,
      completed: assignments.filter(
        (item) => item.evaluationStatus === "completed"
      ).length,
    }),
    [assignments]
  );

  const filtered = useMemo(() => {
    const query = search.trim().toLowerCase();

    return assignments.filter((item) => {
      const matchesStatus =
        filter === "all" || item.evaluationStatus === filter;
      const matchesSearch =
        !query ||
        [item.title, item.eventTitle, item.submissionNumber, item.theme]
          .filter(Boolean)
          .some((value) => String(value).toLowerCase().includes(query));

      return matchesStatus && matchesSearch;
    });
  }, [assignments, filter, search]);

  return (
    <main className="min-h-screen bg-[#F7F6FC]">
      <Header variant="dashboard" />
      <Sidebar />

      <div className="mx-auto w-full max-w-6xl px-4 py-8 sm:px-6 lg:px-8">
        <section className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-[#1E1B4B] via-[#312E81] to-[#0F766E] px-6 py-8 text-white shadow-xl sm:px-10">
          <div className="absolute -right-16 -top-16 h-52 w-52 rounded-full bg-white/10 blur-2xl" />

          <p className="text-xs font-extrabold tracking-[0.22em] text-teal-200">
            {t.kicker}
          </p>

          <div className="mt-3 flex flex-col gap-5 lg:flex-row lg:items-end lg:justify-between">
            <div>
              <h1 className="text-3xl font-extrabold sm:text-4xl">{t.title}</h1>
              <p className="mt-3 max-w-2xl text-sm leading-6 text-indigo-100">
                {t.text}
              </p>
            </div>

            <button
              type="button"
              onClick={() => setReloadKey((value) => value + 1)}
              className="inline-flex w-fit items-center gap-2 rounded-xl border border-white/25 bg-white/10 px-4 py-2.5 text-sm font-bold text-white transition hover:bg-white/20"
            >
              <Timer size={16} />
              {t.refresh}
            </button>
          </div>
        </section>

        <section className="mt-6 grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
          {[
            {
              label: t.stats.total,
              value: stats.total,
              icon: ClipboardList,
              accent: "bg-indigo-50 text-indigo-700",
            },
            {
              label: t.stats.pending,
              value: stats.pending,
              icon: Clock3,
              accent: "bg-amber-50 text-amber-700",
            },
            {
              label: t.stats.progress,
              value: stats.inProgress,
              icon: FileSearch,
              accent: "bg-blue-50 text-blue-700",
            },
            {
              label: t.stats.completed,
              value: stats.completed,
              icon: CheckCircle2,
              accent: "bg-emerald-50 text-emerald-700",
            },
          ].map((card) => {
            const Icon = card.icon;

            return (
              <article
                key={card.label}
                className="rounded-2xl border border-slate-100 bg-white p-4 shadow-sm sm:p-5"
              >
                <span
                  className={`flex h-10 w-10 items-center justify-center rounded-xl ${card.accent}`}
                >
                  <Icon size={19} />
                </span>
                <strong className="mt-3 block text-2xl font-extrabold text-[var(--navy)]">
                  {card.value}
                </strong>
                <p className="mt-1 text-xs font-semibold text-slate-500">
                  {card.label}
                </p>
              </article>
            );
          })}
        </section>

        {error && (
          <div className="mt-6 flex items-start gap-3 rounded-2xl border border-red-200 bg-red-50 px-5 py-4 text-sm text-red-700">
            <TriangleAlert className="mt-0.5 shrink-0" size={18} />
            <div>
              <strong className="block font-extrabold">{t.errorTitle}</strong>
              <span className="mt-1 block leading-6">{error}</span>
            </div>
          </div>
        )}

        <section className="mt-6 rounded-2xl border border-slate-100 bg-white p-4 shadow-sm sm:p-6">
          <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
            <div className="relative w-full lg:max-w-sm">
              <Search
                className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"
                size={17}
              />
              <input
                value={search}
                onChange={(event) => setSearch(event.target.value)}
                placeholder={t.search}
                className="w-full rounded-xl border border-slate-200 bg-slate-50 py-2.5 pl-10 pr-4 text-sm text-slate-800 outline-none transition focus:border-indigo-400 focus:bg-white focus:ring-4 focus:ring-indigo-100"
              />
            </div>

            <div className="flex flex-wrap gap-2">
              {["all", "pending", "in_progress", "completed"].map((key) => (
                <button
                  key={key}
                  type="button"
                  onClick={() => setFilter(key)}
                  className={`rounded-full px-4 py-2 text-xs font-bold transition ${
                    filter === key
                      ? "bg-[#1E1B4B] text-white"
                      : "bg-slate-100 text-slate-600 hover:bg-slate-200"
                  }`}
                >
                  {t.filters[key]}
                </button>
              ))}
            </div>
          </div>

          <div className="mt-5 space-y-3">
            {loading ? (
              <div className="flex items-center gap-3 rounded-xl bg-slate-50 px-4 py-8 text-sm font-semibold text-slate-500">
                <span className="h-5 w-5 animate-spin rounded-full border-2 border-slate-200 border-t-indigo-600" />
                {t.loading}
              </div>
            ) : filtered.length === 0 ? (
              <div className="rounded-2xl bg-slate-50 px-6 py-12 text-center">
                <span className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-white text-indigo-600 shadow-sm">
                  <FileSearch size={24} />
                </span>
                <h2 className="mt-4 text-lg font-extrabold text-[var(--navy)]">
                  {t.emptyTitle}
                </h2>
                <p className="mx-auto mt-2 max-w-md text-sm leading-6 text-slate-500">
                  {t.emptyText}
                </p>
              </div>
            ) : (
              <>
                <p className="text-xs font-bold uppercase tracking-wide text-slate-400">
                  {t.perPage(filtered.length)}
                </p>

                {filtered.map((item) => (
                  <article
                    key={`${item.eventId}-${item.id}`}
                    className="rounded-2xl border border-slate-100 bg-white p-4 transition hover:border-indigo-200 hover:shadow-md sm:p-5"
                  >
                    <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="rounded-full bg-slate-100 px-2.5 py-1 font-mono text-[11px] font-bold text-slate-600">
                            {item.submissionNumber || item.id.slice(0, 8)}
                          </span>

                          <span
                            className={`rounded-full px-2.5 py-1 text-[11px] font-bold ring-1 ${
                              STATUS_STYLES[item.evaluationStatus] ||
                              STATUS_STYLES.pending
                            }`}
                          >
                            {t.statuses[item.evaluationStatus] ||
                              item.evaluationStatus}
                          </span>
                        </div>

                        <h3 className="mt-2 text-base font-extrabold leading-6 text-[var(--navy)]">
                          {item.title || "—"}
                        </h3>

                        <p className="mt-1 text-xs font-semibold text-slate-500">
                          {t.event}: {item.eventTitle || "—"}
                        </p>

                        <p className="mt-1 text-xs text-slate-400">
                          {t.theme}: {item.theme || "—"} · {t.submittedAt}:{" "}
                          {formatDate(item.submittedAt, language)}
                        </p>
                      </div>

                      <div className="flex flex-wrap items-center gap-3">
                        <div className="rounded-xl bg-slate-50 px-4 py-2 text-center">
                          <span className="block text-[10px] font-bold uppercase tracking-wide text-slate-400">
                            {t.score}
                          </span>
                          <strong className="text-sm font-extrabold text-[var(--navy)]">
                            {typeof item.weightedScore === "number"
                              ? `${item.weightedScore}/20`
                              : t.notScored}
                          </strong>
                        </div>

                        <Link
                          href={`/Evaluation/evaluationScientifique?submissionId=${encodeURIComponent(
                            item.id
                          )}`}
                          className="inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-4 py-2.5 text-xs font-extrabold text-white transition hover:bg-indigo-700"
                        >
                          {item.evaluationStatus === "completed"
                            ? t.review
                            : item.evaluationStatus === "in_progress"
                              ? t.continue
                              : t.open}
                          <ArrowRight size={15} />
                        </Link>
                      </div>
                    </div>
                  </article>
                ))}
              </>
            )}
          </div>
        </section>
      </div>
    </main>
  );
}
