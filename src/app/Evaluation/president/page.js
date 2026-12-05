"use client";

import { Suspense, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";

import { onAuthStateChanged } from "firebase/auth";
import {
  BellRing,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  ClipboardCheck,
  Gavel,
  LoaderCircle,
  TriangleAlert,
  Users,
} from "lucide-react";

import { auth } from "@/lib/firebase";
import Header from "@/components/layout/Header";
import Sidebar from "@/components/layout/Sidebar";
import useLanguage from "@/lib/useLanguage";

const copy = {
  fr: {
    kicker: "PRÉSIDENCE DU COMITÉ",
    title: "Décisions scientifiques",
    text: "Suivez l'avancement des évaluations, consultez les rapports et prenez la décision finale pour chaque communication.",
    loading: "Chargement du tableau de bord...",
    eventsLoading: "Chargement des manifestations...",
    noEvent: "Aucune manifestation à piloter",
    noEventText:
      "Vous devez être organisateur ou président du comité d'une manifestation.",
    chooseEvent: "Manifestation",
    errorTitle: "Chargement impossible",
    refresh: "Actualiser",
    remindAll: "Relancer les évaluateurs",
    reminding: "Envoi des relances...",
    stats: {
      total: "Communications",
      completed: "Évaluations complètes",
      pending: "En attente",
      decided: "Décisions prises",
    },
    statuses: {
      pending_assignment: "Non assignée",
      pending_evaluation: "En évaluation",
      in_progress: "En évaluation",
      completed: "Évaluations complètes",
      submitted: "Soumise",
      accepted: "Acceptée",
      rejected: "Refusée",
      revision: "Révision demandée",
    },
    decisions: {
      accepted: "Acceptée",
      rejected: "Refusée",
      revision: "Révision demandée",
      none: "En attente de décision",
    },
    authors: "Auteurs",
    submittedAt: "Soumise le",
    theme: "Thème",
    evaluations: "évaluation(s) reçue(s)",
    average: "Moyenne",
    noScore: "Aucune note",
    viewEvaluations: "Voir les évaluations",
    hideEvaluations: "Masquer les évaluations",
    score: "Note",
    recommendation: "Recommandation",
    confidential: "Commentaire confidentiel",
    toAuthors: "Commentaire aux auteurs",
    decisionTitle: "Décision du comité",
    decisionText:
      "La décision est notifiée à l'auteur sans révéler l'identité des évaluateurs.",
    decisionLabel: "Décision *",
    chooseDecision: "Sélectionnez une décision",
    accepted: "Accepter",
    rejected: "Refuser",
    revision: "Demander une révision",
    comment: "Motif / commentaire",
    commentPlaceholder:
      "Expliquez la décision, en particulier pour un refus ou une révision...",
    saveDecision: "Enregistrer la décision",
    savingDecision: "Enregistrement...",
    decisionSaved: "Décision enregistrée et auteur notifié.",
    remind: "Relancer",
    reminded: "Relance envoyée.",
    decisionRequired: "Sélectionnez une décision.",
    commentRequired:
      "Un motif de 10 caractères minimum est requis pour un refus ou une révision.",
    noEvaluations:
      "Aucune évaluation soumise : la décision est bloquée jusqu'à réception d'au moins un rapport.",
    emptyTitle: "Aucune communication",
    emptyText: "Les soumissions de cet événement apparaîtront ici.",
    loginRequired: "Vous devez être connecté.",
    decision: "Décision",
    close: "Fermer",
  },
  en: {
    kicker: "COMMITTEE PRESIDENCY",
    title: "Scientific decisions",
    text: "Track evaluation progress, review reports and make the final decision for each paper.",
    loading: "Loading the dashboard...",
    eventsLoading: "Loading events...",
    noEvent: "No event to manage",
    noEventText:
      "You must be the organizer or committee president of an event.",
    chooseEvent: "Event",
    errorTitle: "Unable to load",
    refresh: "Refresh",
    remindAll: "Remind evaluators",
    reminding: "Sending reminders...",
    stats: {
      total: "Papers",
      completed: "Complete evaluations",
      pending: "Pending",
      decided: "Decisions made",
    },
    statuses: {
      pending_assignment: "Not assigned",
      pending_evaluation: "Under evaluation",
      in_progress: "Under evaluation",
      completed: "Evaluations complete",
      submitted: "Submitted",
      accepted: "Accepted",
      rejected: "Rejected",
      revision: "Revision requested",
    },
    decisions: {
      accepted: "Accepted",
      rejected: "Rejected",
      revision: "Revision requested",
      none: "Awaiting decision",
    },
    authors: "Authors",
    submittedAt: "Submitted on",
    theme: "Topic",
    evaluations: "evaluation(s) received",
    average: "Average",
    noScore: "No score",
    viewEvaluations: "View evaluations",
    hideEvaluations: "Hide evaluations",
    score: "Score",
    recommendation: "Recommendation",
    confidential: "Confidential comment",
    toAuthors: "Comment to authors",
    decisionTitle: "Committee decision",
    decisionText:
      "The decision is sent to the author without revealing evaluator identities.",
    decisionLabel: "Decision *",
    chooseDecision: "Select a decision",
    accepted: "Accept",
    rejected: "Reject",
    revision: "Request a revision",
    comment: "Reason / comment",
    commentPlaceholder:
      "Explain the decision, especially for a rejection or revision...",
    saveDecision: "Save decision",
    savingDecision: "Saving...",
    decisionSaved: "Decision saved and author notified.",
    remind: "Remind",
    reminded: "Reminder sent.",
    decisionRequired: "Select a decision.",
    commentRequired:
      "A reason of at least 10 characters is required for a rejection or revision.",
    noEvaluations:
      "No submitted evaluation: a decision is blocked until at least one report is received.",
    emptyTitle: "No paper",
    emptyText: "Submissions for this event will appear here.",
    loginRequired: "You must be signed in.",
    decision: "Decision",
    close: "Close",
  },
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

const DECISION_STYLES = {
  accepted: "bg-emerald-50 text-emerald-700 ring-emerald-200",
  rejected: "bg-rose-50 text-rose-700 ring-rose-200",
  revision: "bg-amber-50 text-amber-700 ring-amber-200",
};

function SubmissionCard({ item, eventId, isFrench, onUpdated }) {
  const t = copy[isFrench ? "fr" : "en"];
  const [open, setOpen] = useState(false);
  const [decision, setDecision] = useState(item.decision || "");
  const [comment, setComment] = useState(item.decisionComment || "");
  const [saving, setSaving] = useState(false);
  const [reminding, setReminding] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const hasSubmittedEvaluation = item.submittedCount > 0;

  const saveDecision = async () => {
    setError("");
    setSuccess("");

    if (!decision) {
      setError(t.decisionRequired);
      return;
    }

    if (decision !== "accepted" && comment.trim().length < 10) {
      setError(t.commentRequired);
      return;
    }

    try {
      setSaving(true);

      const user = auth.currentUser;

      if (!user) throw new Error(t.loginRequired);

      const token = await user.getIdToken();
      const response = await fetch(
        `/api/events/${encodeURIComponent(
          eventId
        )}/submissions/${encodeURIComponent(item.id)}/decision`,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${token}`,
          },
          body: JSON.stringify({
            decision,
            comment,
            language: isFrench ? "fr" : "en",
          }),
        }
      );

      const payload = await response.json().catch(() => ({}));

      if (!response.ok) {
        throw new Error(payload.message || t.errorTitle);
      }

      setSuccess(t.decisionSaved);
      onUpdated?.();
    } catch (err) {
      console.error("Decision error:", err);
      setError(err.message || t.errorTitle);
    } finally {
      setSaving(false);
    }
  };

  const remind = async () => {
    setError("");
    setSuccess("");

    try {
      setReminding(true);

      const user = auth.currentUser;

      if (!user) throw new Error(t.loginRequired);

      const token = await user.getIdToken();
      const response = await fetch(
        `/api/events/${encodeURIComponent(eventId)}/remind`,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${token}`,
          },
          body: JSON.stringify({ submissionId: item.id }),
        }
      );

      const payload = await response.json().catch(() => ({}));

      if (!response.ok) {
        throw new Error(payload.message || t.errorTitle);
      }

      setSuccess(payload.message || t.reminded);
    } catch (err) {
      console.error("Reminder error:", err);
      setError(err.message || t.errorTitle);
    } finally {
      setReminding(false);
    }
  };

  const progress =
    item.assignedCount > 0
      ? Math.round((item.submittedCount / item.assignedCount) * 100)
      : 0;

  return (
    <article className="rounded-2xl border border-slate-100 bg-white p-5 shadow-sm transition hover:border-indigo-200 sm:p-6">
      <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <span className="rounded-full bg-slate-100 px-2.5 py-1 font-mono text-[11px] font-bold text-slate-600">
              {item.submissionNumber || item.id.slice(0, 8)}
            </span>

            <span
              className={`rounded-full px-2.5 py-1 text-[11px] font-bold ring-1 ${
                item.decision
                  ? DECISION_STYLES[item.decision]
                  : "bg-slate-50 text-slate-600 ring-slate-200"
              }`}
            >
              {item.decision
                ? t.decisions[item.decision]
                : t.decisions.none}
            </span>

            <span className="rounded-full bg-indigo-50 px-2.5 py-1 text-[11px] font-bold text-indigo-700">
              {t.statuses[item.evaluationStatus] || item.evaluationStatus}
            </span>
          </div>

          <h3 className="mt-2 text-lg font-extrabold leading-6 text-[var(--navy)]">
            {item.title || "—"}
          </h3>

          <p className="mt-1 text-xs font-semibold text-slate-500">
            {t.theme}: {item.theme || "—"} · {t.submittedAt}:{" "}
            {formatDate(item.submittedAt, isFrench ? "fr" : "en")}
          </p>

          <p className="mt-1 text-xs text-slate-500">
            <span className="font-bold">{t.authors}:</span>{" "}
            {item.authors.map((author) => author.name).filter(Boolean).join(", ") ||
              "—"}
          </p>
        </div>

        <div className="flex shrink-0 flex-wrap items-center gap-3">
          <div className="rounded-xl bg-slate-50 px-4 py-2 text-center">
            <span className="block text-[10px] font-bold uppercase tracking-wide text-slate-400">
              {t.average}
            </span>
            <strong className="text-sm font-extrabold text-[var(--navy)]">
              {typeof item.averageScore === "number"
                ? `${item.averageScore}/20`
                : t.noScore}
            </strong>
          </div>

          <button
            type="button"
            onClick={remind}
            disabled={reminding || item.submittedCount >= item.assignedCount}
            className="inline-flex items-center gap-2 rounded-xl border border-amber-200 bg-amber-50 px-3.5 py-2.5 text-xs font-bold text-amber-700 transition hover:bg-amber-100 disabled:cursor-not-allowed disabled:opacity-50"
          >
            {reminding ? (
              <LoaderCircle className="animate-spin" size={15} />
            ) : (
              <BellRing size={15} />
            )}
            {t.remind}
          </button>
        </div>
      </div>

      <div className="mt-5">
        <div className="flex items-center justify-between text-xs font-bold text-slate-500">
          <span>
            {item.submittedCount}/{item.assignedCount || 0} {t.evaluations}
          </span>
          <span>{progress}%</span>
        </div>

        <div className="mt-2 h-2 w-full overflow-hidden rounded-full bg-slate-100">
          <div
            className={`h-full rounded-full ${
              progress >= 100
                ? "bg-emerald-500"
                : progress > 0
                  ? "bg-indigo-500"
                  : "bg-slate-300"
            }`}
            style={{ width: `${Math.min(progress, 100)}%` }}
          />
        </div>
      </div>

      <div className="mt-4 flex flex-wrap items-center gap-2">
        <button
          type="button"
          onClick={() => setOpen((value) => !value)}
          className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-xs font-bold text-slate-700 transition hover:border-indigo-200 hover:text-indigo-700"
        >
          {open ? <ChevronUp size={15} /> : <ChevronDown size={15} />}
          {open ? t.hideEvaluations : t.viewEvaluations}
        </button>
      </div>

      {open && (
        <div className="mt-4 space-y-3 rounded-xl bg-slate-50 p-4">
          {item.evaluations.length === 0 ? (
            <p className="text-sm text-slate-500">{t.noEvaluations}</p>
          ) : (
            item.evaluations.map((evaluation) => (
              <div
                key={evaluation.id}
                className="rounded-xl border border-slate-200 bg-white p-4"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <strong className="text-sm font-extrabold text-slate-800">
                      {evaluation.evaluatorName}
                    </strong>
                    <p className="text-[11px] font-semibold uppercase tracking-wide text-slate-400">
                      {evaluation.evaluatorRole}
                    </p>
                  </div>

                  <div className="flex items-center gap-2">
                    <span
                      className={`rounded-full px-2.5 py-1 text-[11px] font-bold ${
                        evaluation.status === "submitted"
                          ? "bg-emerald-50 text-emerald-700"
                          : "bg-amber-50 text-amber-700"
                      }`}
                    >
                      {evaluation.status === "submitted" ? "✓" : "…"}{" "}
                      {evaluation.status === "submitted"
                        ? t.statuses.submitted
                        : t.decisions.none}
                    </span>

                    <span className="rounded-lg bg-[#1E1B4B] px-3 py-1.5 text-xs font-extrabold text-white">
                      {evaluation.weightedScore ?? "—"}/20
                    </span>
                  </div>
                </div>

                {evaluation.recommendation && (
                  <p className="mt-2 text-xs font-bold text-indigo-700">
                    {t.recommendation}: {evaluation.recommendation}
                  </p>
                )}

                {evaluation.commentsToAuthors && (
                  <p className="mt-2 whitespace-pre-line text-xs leading-6 text-slate-600">
                    <strong>{t.toAuthors}:</strong>{" "}
                    {evaluation.commentsToAuthors}
                  </p>
                )}

                {evaluation.confidentialComments && (
                  <p className="mt-2 whitespace-pre-line rounded-lg bg-rose-50 p-3 text-xs leading-6 text-rose-700">
                    <strong>{t.confidential}:</strong>{" "}
                    {evaluation.confidentialComments}
                  </p>
                )}
              </div>
            ))
          )}
        </div>
      )}

      <div className="mt-5 rounded-2xl border border-slate-100 bg-white p-4 sm:p-5">
        <h4 className="flex items-center gap-2 text-sm font-extrabold text-slate-800">
          <Gavel size={16} />
          {t.decisionTitle}
        </h4>
        <p className="mt-1 text-xs leading-6 text-slate-500">
          {t.decisionText}
        </p>

        {!hasSubmittedEvaluation && (
          <div className="mt-3 flex items-start gap-2 rounded-xl bg-amber-50 px-4 py-3 text-xs font-semibold text-amber-700">
            <TriangleAlert className="mt-0.5 shrink-0" size={15} />
            {t.noEvaluations}
          </div>
        )}

        <div className="mt-3 grid gap-3 lg:grid-cols-[220px_minmax(0,1fr)]">
          <select
            value={decision}
            onChange={(event) => setDecision(event.target.value)}
            className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2.5 text-sm font-semibold text-slate-800 outline-none transition focus:border-indigo-400 focus:bg-white focus:ring-4 focus:ring-indigo-100"
          >
            <option value="">{t.chooseDecision}</option>
            <option value="accepted">{t.accepted}</option>
            <option value="rejected">{t.rejected}</option>
            <option value="revision">{t.revision}</option>
          </select>

          <textarea
            value={comment}
            onChange={(event) => setComment(event.target.value)}
            rows={2}
            placeholder={t.commentPlaceholder}
            className="w-full resize-y rounded-xl border border-slate-200 bg-slate-50 px-3 py-2.5 text-sm leading-6 text-slate-800 outline-none transition focus:border-indigo-400 focus:bg-white focus:ring-4 focus:ring-indigo-100"
          />
        </div>

        {error && (
          <p className="mt-3 rounded-lg bg-red-50 px-3 py-2 text-xs font-semibold text-red-700">
            {error}
          </p>
        )}

        {success && (
          <p className="mt-3 flex items-center gap-1.5 rounded-lg bg-emerald-50 px-3 py-2 text-xs font-semibold text-emerald-700">
            <CheckCircle2 size={14} />
            {success}
          </p>
        )}

        <button
          type="button"
          onClick={saveDecision}
          disabled={saving || !hasSubmittedEvaluation}
          className="mt-3 inline-flex items-center gap-2 rounded-xl bg-[#1E1B4B] px-5 py-2.5 text-xs font-extrabold text-white transition hover:bg-[#312E81] disabled:cursor-not-allowed disabled:opacity-50"
        >
          {saving ? (
            <LoaderCircle className="animate-spin" size={15} />
          ) : (
            <ClipboardCheck size={15} />
          )}
          {saving ? t.savingDecision : t.saveDecision}
        </button>
      </div>
    </article>
  );
}

function PresidentDashboard() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const requestedEventId = searchParams.get("eventId");

  const { language } = useLanguage();
  const isFrench = language !== "en";
  const t = copy[isFrench ? "fr" : "en"];

  const [events, setEvents] = useState([]);
  const [eventId, setEventId] = useState(requestedEventId || "");
  const [loadingEvents, setLoadingEvents] = useState(true);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [data, setData] = useState(null);
  const [reloadKey, setReloadKey] = useState(0);
  const [remindingAll, setRemindingAll] = useState(false);
  const [globalMessage, setGlobalMessage] = useState("");

  useEffect(() => {
    let active = true;

    const unsubscribe = onAuthStateChanged(auth, async (user) => {
      if (!active) return;

      if (!user) {
        router.replace(
          `/auth?returnUrl=${encodeURIComponent("/Evaluation/president")}`
        );
        return;
      }

      try {
        setLoadingEvents(true);

        const token = await user.getIdToken();
        const response = await fetch("/api/evaluations/managed-events", {
          headers: { Authorization: `Bearer ${token}` },
          cache: "no-store",
        });
        const payload = await response.json().catch(() => ({}));

        if (!response.ok) {
          throw new Error(payload.message || t.errorTitle);
        }

        if (!active) return;

        const list = Array.isArray(payload.events) ? payload.events : [];

        setEvents(list);

        if (requestedEventId && list.some((item) => item.id === requestedEventId)) {
          setEventId(requestedEventId);
        } else if (!eventId && list.length > 0) {
          setEventId(list[0].id);
        }
      } catch (err) {
        console.error("Managed events load error:", err);

        if (active) setError(err.message || t.errorTitle);
      } finally {
        if (active) setLoadingEvents(false);
      }
    });

    return () => {
      active = false;
      unsubscribe();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [router, requestedEventId, t.errorTitle]);

  useEffect(() => {
    let active = true;

    if (!eventId) return () => {
      active = false;
    };

    const load = async () => {
      const user = auth.currentUser;

      if (!user) return;

      try {
        setLoading(true);
        setError("");

        const token = await user.getIdToken();
        const response = await fetch(
          `/api/events/${encodeURIComponent(eventId)}/evaluations`,
          {
            headers: { Authorization: `Bearer ${token}` },
            cache: "no-store",
          }
        );
        const payload = await response.json().catch(() => ({}));

        if (!response.ok) {
          throw new Error(payload.message || t.errorTitle);
        }

        if (active) setData(payload);
      } catch (err) {
        console.error("Event evaluations load error:", err);

        if (active) {
          setError(err.message || t.errorTitle);
          setData(null);
        }
      } finally {
        if (active) setLoading(false);
      }
    };

    load();

    return () => {
      active = false;
    };
  }, [eventId, reloadKey, t.errorTitle]);

  const stats = data?.stats || {
    totalSubmissions: 0,
    completedSubmissions: 0,
    pendingSubmissions: 0,
    decided: 0,
  };

  const remindAll = async () => {
    if (!eventId || remindingAll) return;

    try {
      setRemindingAll(true);
      setGlobalMessage("");

      const user = auth.currentUser;

      if (!user) throw new Error(t.loginRequired);

      const token = await user.getIdToken();
      const response = await fetch(
        `/api/events/${encodeURIComponent(eventId)}/remind`,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${token}`,
          },
          body: JSON.stringify({}),
        }
      );
      const payload = await response.json().catch(() => ({}));

      if (!response.ok) {
        throw new Error(payload.message || t.errorTitle);
      }

      setGlobalMessage(payload.message || t.reminded);
    } catch (err) {
      console.error("Remind all error:", err);
      setError(err.message || t.errorTitle);
    } finally {
      setRemindingAll(false);
    }
  };

  const selectedEvent = useMemo(
    () => events.find((item) => item.id === eventId) || null,
    [events, eventId]
  );

  if (loadingEvents) {
    return (
      <div className="mx-auto flex w-full max-w-5xl items-center gap-3 px-4 py-16 text-sm font-semibold text-slate-500">
        <span className="h-5 w-5 animate-spin rounded-full border-2 border-slate-200 border-t-indigo-600" />
        {t.eventsLoading}
      </div>
    );
  }

  if (events.length === 0) {
    return (
      <div className="mx-auto w-full max-w-3xl px-4 py-16">
        <div className="rounded-2xl border border-slate-100 bg-white p-8 text-center shadow-sm">
          <Users className="mx-auto text-indigo-500" size={32} />
          <h1 className="mt-3 text-xl font-extrabold text-[var(--navy)]">
            {t.noEvent}
          </h1>
          <p className="mx-auto mt-2 max-w-lg text-sm leading-6 text-slate-500">
            {t.noEventText}
          </p>
          <Link
            href="/organisateur/mes-manifestations"
            className="mt-5 inline-flex rounded-xl bg-indigo-600 px-5 py-3 text-sm font-bold text-white transition hover:bg-indigo-700"
          >
            {isFrench ? "Mes manifestations" : "My events"}
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="mx-auto w-full max-w-6xl px-4 py-8 sm:px-6 lg:px-8">
      <section className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-[#1E1B4B] via-[#312E81] to-[#0F766E] px-6 py-8 text-white shadow-xl sm:px-10">
        <div className="absolute -right-16 -top-16 h-52 w-52 rounded-full bg-white/10 blur-2xl" />

        <p className="text-xs font-extrabold tracking-[0.22em] text-teal-200">
          {t.kicker}
        </p>

        <h1 className="mt-3 text-3xl font-extrabold sm:text-4xl">{t.title}</h1>
        <p className="mt-3 max-w-2xl text-sm leading-6 text-indigo-100">
          {t.text}
        </p>

        <div className="mt-6 flex flex-col gap-3 sm:flex-row sm:items-center">
          <label className="text-xs font-bold uppercase tracking-wide text-indigo-200">
            {t.chooseEvent}
          </label>

          <select
            value={eventId}
            onChange={(event) => {
              setEventId(event.target.value);
              setGlobalMessage("");
            }}
            className="w-full rounded-xl border border-white/20 bg-white/10 px-4 py-2.5 text-sm font-semibold text-white outline-none sm:max-w-md [&>option]:text-slate-800"
          >
            {events.map((item) => (
              <option key={item.id} value={item.id}>
                {item.title || item.id}
              </option>
            ))}
          </select>

          <button
            type="button"
            onClick={() => setReloadKey((value) => value + 1)}
            className="w-fit rounded-xl border border-white/25 bg-white/10 px-4 py-2.5 text-sm font-bold text-white transition hover:bg-white/20"
          >
            {t.refresh}
          </button>

          <button
            type="button"
            onClick={remindAll}
            disabled={remindingAll}
            className="inline-flex w-fit items-center gap-2 rounded-xl bg-amber-400 px-4 py-2.5 text-sm font-extrabold text-amber-950 transition hover:bg-amber-300 disabled:opacity-60"
          >
            {remindingAll ? (
              <LoaderCircle className="animate-spin" size={16} />
            ) : (
              <BellRing size={16} />
            )}
            {remindingAll ? t.reminding : t.remindAll}
          </button>
        </div>
      </section>

      {globalMessage && (
        <div className="mt-5 flex items-center gap-2 rounded-2xl border border-emerald-200 bg-emerald-50 px-5 py-4 text-sm font-semibold text-emerald-700">
          <CheckCircle2 size={18} />
          {globalMessage}
        </div>
      )}

      {error && (
        <div className="mt-5 flex items-start gap-3 rounded-2xl border border-red-200 bg-red-50 px-5 py-4 text-sm text-red-700">
          <TriangleAlert className="mt-0.5 shrink-0" size={18} />
          <div>
            <strong className="block font-extrabold">{t.errorTitle}</strong>
            <span className="mt-1 block leading-6">{error}</span>
          </div>
        </div>
      )}

      <section className="mt-6 grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
        {[
          { label: t.stats.total, value: stats.totalSubmissions },
          { label: t.stats.completed, value: stats.completedSubmissions },
          { label: t.stats.pending, value: stats.pendingSubmissions },
          { label: t.stats.decided, value: stats.decided },
        ].map((card) => (
          <article
            key={card.label}
            className="rounded-2xl border border-slate-100 bg-white p-4 shadow-sm sm:p-5"
          >
            <strong className="text-2xl font-extrabold text-[var(--navy)]">
              {card.value}
            </strong>
            <p className="mt-1 text-xs font-semibold text-slate-500">
              {card.label}
            </p>
          </article>
        ))}
      </section>

      <section className="mt-6 space-y-4">
        {loading ? (
          <div className="flex items-center gap-3 rounded-2xl border border-slate-100 bg-white px-5 py-10 text-sm font-semibold text-slate-500">
            <span className="h-5 w-5 animate-spin rounded-full border-2 border-slate-200 border-t-indigo-600" />
            {t.loading}
          </div>
        ) : !data || data.submissions.length === 0 ? (
          <div className="rounded-2xl border border-slate-100 bg-white px-6 py-14 text-center shadow-sm">
            <ClipboardCheck className="mx-auto text-indigo-500" size={30} />
            <h2 className="mt-3 text-lg font-extrabold text-[var(--navy)]">
              {t.emptyTitle}
            </h2>
            <p className="mx-auto mt-2 max-w-md text-sm leading-6 text-slate-500">
              {t.emptyText}
            </p>
          </div>
        ) : (
          data.submissions.map((item) => (
            <SubmissionCard
              key={item.id}
              item={item}
              eventId={eventId}
              isFrench={isFrench}
              onUpdated={() => setReloadKey((value) => value + 1)}
            />
          ))
        )}
      </section>

      {selectedEvent && data?.committee?.length > 0 && (
        <section className="mt-6 rounded-2xl border border-slate-100 bg-white p-5 shadow-sm sm:p-6">
          <h2 className="text-lg font-extrabold text-[var(--navy)]">
            {isFrench ? "Charge des évaluateurs" : "Evaluator workload"}
          </h2>

          <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {data.committee.map((member) => (
              <div
                key={member.id}
                className="rounded-xl border border-slate-100 bg-slate-50 p-4"
              >
                <strong className="block text-sm font-extrabold text-slate-800">
                  {member.fullName || member.email}
                </strong>
                <p className="mt-1 text-xs text-slate-500">
                  {member.affiliation || "—"}
                </p>
                <p className="mt-2 text-xs font-bold text-indigo-700">
                  {member.completed}/{member.assigned}{" "}
                  {isFrench ? "évaluations terminées" : "evaluations completed"}
                </p>
              </div>
            ))}
          </div>
        </section>
      )}
    </div>
  );
}

export default function PresidentPage() {
  return (
    <main className="min-h-screen bg-[#F7F6FC]">
      <Header variant="dashboard" />
      <Sidebar />

      <Suspense
        fallback={
          <div className="mx-auto w-full max-w-5xl px-4 py-16 text-sm font-semibold text-slate-500">
            Chargement...
          </div>
        }
      >
        <PresidentDashboard />
      </Suspense>
    </main>
  );
}
