"use client";

import { Suspense, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";

import { onAuthStateChanged } from "firebase/auth";
import {
  ArrowLeft,
  CheckCircle2,
  Download,
  FileText,
  Lock,
  Save,
  Send,
  ShieldCheck,
  TriangleAlert,
} from "lucide-react";

import { auth } from "@/lib/firebase";
import Header from "@/components/layout/Header";
import Sidebar from "@/components/layout/Sidebar";
import useLanguage from "@/lib/useLanguage";
import {
  computeWeightedScore,
  EVALUATION_RECOMMENDATIONS,
} from "@/lib/evaluationCriteria";

const copy = {
  fr: {
    kicker: "ÉVALUATION SCIENTIFIQUE",
    title: "Rapport d'évaluation",
    anonymous: "Évaluation en double aveugle",
    anonymousText:
      "L'identité des auteurs vous est masquée. Merci de ne pas chercher à l'identifier.",
    back: "← Retour à mes évaluations",
    loading: "Chargement de la communication...",
    errorTitle: "Impossible de charger la communication",
    notFound: "Sélectionnez une communication depuis votre tableau de bord.",
    openDashboard: "Aller à mon tableau de bord",
    paper: "Communication",
    event: "Manifestation",
    reference: "Référence",
    theme: "Thème",
    submittedAt: "Date de soumission",
    keywords: "Mots-clés",
    abstract: "Résumé",
    pdf: "Télécharger le PDF anonymisé",
    noPdf: "PDF indisponible",
    instructions: "Consignes de l'appel",
    criteriaTitle: "Grille de notation pondérée",
    criteriaText:
      "Attribuez une note de 0 à 20 pour chaque critère. La note finale est calculée automatiquement selon les pondérations.",
    weight: "Pondération",
    score: "Note /20",
    liveScore: "Note pondérée calculée",
    commentsTitle: "Commentaire destiné aux auteurs",
    commentsText:
      "Ce commentaire sera transmis à l'auteur, sans votre identité. Il est obligatoire pour soumettre.",
    commentsPlaceholder:
      "Points forts, faiblesses, suggestions d'amélioration...",
    confidentialTitle: "Commentaire confidentiel au président",
    confidentialText:
      "Ce commentaire n'est visible que par le président du comité et l'organisateur.",
    confidentialPlaceholder:
      "Recommandation détaillée, conflit d'intérêt, remarques sensibles...",
    recommendation: "Recommandation *",
    chooseRecommendation: "Sélectionnez une recommandation",
    saveDraft: "Enregistrer le brouillon",
    savingDraft: "Enregistrement...",
    submit: "Soumettre l'évaluation",
    submitting: "Soumission...",
    draftSaved: "Brouillon enregistré.",
    submitted: "Évaluation soumise avec succès.",
    lockedTitle: "Évaluation déjà soumise",
    lockedText:
      "Cette évaluation est verrouillée. Contactez le président du comité si une correction est nécessaire.",
    loginRequired: "Vous devez être connecté pour évaluer cette communication.",
    loadError: "Une erreur est survenue pendant le chargement.",
    saveError: "Impossible d'enregistrer l'évaluation.",
    submitError: "Impossible de soumettre l'évaluation.",
    requiredScores: "Toutes les notes sont obligatoires pour soumettre.",
    requiredRecommendation: "La recommandation est obligatoire.",
    requiredComments:
      "Le commentaire destiné aux auteurs est obligatoire (10 caractères minimum).",
    notAssigned: "Cette communication ne vous est pas assignée.",
    status: "Statut",
    statusSubmitted: "Soumise",
    scoreRange: "Entre 0 et 20",
  },
  en: {
    kicker: "SCIENTIFIC EVALUATION",
    title: "Evaluation report",
    anonymous: "Double-blind evaluation",
    anonymousText:
      "Author identities are hidden from you. Please do not attempt to identify them.",
    back: "← Back to my evaluations",
    loading: "Loading the paper...",
    errorTitle: "Unable to load the paper",
    notFound: "Select a paper from your dashboard.",
    openDashboard: "Go to my dashboard",
    paper: "Paper",
    event: "Event",
    reference: "Reference",
    theme: "Topic",
    submittedAt: "Submission date",
    keywords: "Keywords",
    abstract: "Abstract",
    pdf: "Download the anonymised PDF",
    noPdf: "PDF unavailable",
    instructions: "Call guidelines",
    criteriaTitle: "Weighted scoring grid",
    criteriaText:
      "Give a score from 0 to 20 for each criterion. The final score is computed automatically using the weights.",
    weight: "Weight",
    score: "Score /20",
    liveScore: "Computed weighted score",
    commentsTitle: "Comment for the authors",
    commentsText:
      "This comment will be sent to the author without your identity. It is required to submit.",
    commentsPlaceholder: "Strengths, weaknesses, improvement suggestions...",
    confidentialTitle: "Confidential comment to the president",
    confidentialText:
      "This comment is only visible to the committee president and the organizer.",
    confidentialPlaceholder:
      "Detailed recommendation, conflict of interest, sensitive remarks...",
    recommendation: "Recommendation *",
    chooseRecommendation: "Select a recommendation",
    saveDraft: "Save draft",
    savingDraft: "Saving...",
    submit: "Submit the evaluation",
    submitting: "Submitting...",
    draftSaved: "Draft saved.",
    submitted: "Evaluation submitted successfully.",
    lockedTitle: "Evaluation already submitted",
    lockedText:
      "This evaluation is locked. Contact the committee president if a correction is required.",
    loginRequired: "You must be signed in to evaluate this paper.",
    loadError: "Something went wrong while loading.",
    saveError: "Unable to save the evaluation.",
    submitError: "Unable to submit the evaluation.",
    requiredScores: "All scores are required to submit.",
    requiredRecommendation: "The recommendation is required.",
    requiredComments:
      "The comment for the authors is required (10 characters minimum).",
    notAssigned: "This paper is not assigned to you.",
    status: "Status",
    statusSubmitted: "Submitted",
    scoreRange: "Between 0 and 20",
  },
};

function formatDate(value, language) {
  if (!value) return "—";

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) return "—";

  return date.toLocaleDateString(language === "en" ? "en-GB" : "fr-FR", {
    day: "2-digit",
    month: "long",
    year: "numeric",
  });
}

function EvaluationForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const submissionId = searchParams.get("submissionId");

  const { language } = useLanguage();
  const isFrench = language !== "en";
  const t = copy[isFrench ? "fr" : "en"];

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [data, setData] = useState(null);
  const [scores, setScores] = useState({});
  const [commentsToAuthors, setCommentsToAuthors] = useState("");
  const [confidentialComments, setConfidentialComments] = useState("");
  const [recommendation, setRecommendation] = useState("");
  const [action, setAction] = useState("");
  const [readOnly, setReadOnly] = useState(false);

  useEffect(() => {
    let active = true;

    if (!submissionId) {
      setLoading(false);
      setError(t.notFound);
      return () => {
        active = false;
      };
    }

    const unsubscribe = onAuthStateChanged(auth, async (user) => {
      if (!active) return;

      if (!user) {
        router.replace(
          `/auth?returnUrl=${encodeURIComponent(
            `/Evaluation/evaluationScientifique?submissionId=${submissionId}`
          )}`
        );
        return;
      }

      try {
        setLoading(true);
        setError("");

        const token = await user.getIdToken();
        const response = await fetch(
          `/api/evaluations/submissions/${encodeURIComponent(submissionId)}`,
          {
            headers: { Authorization: `Bearer ${token}` },
            cache: "no-store",
          }
        );
        const payload = await response.json().catch(() => ({}));

        if (!response.ok) {
          throw new Error(payload.message || t.loadError);
        }

        if (!active) return;

        setData(payload);
        setScores(payload.evaluation?.scores || {});
        setCommentsToAuthors(payload.evaluation?.commentsToAuthors || "");
        setConfidentialComments(
          payload.evaluation?.confidentialComments || ""
        );
        setRecommendation(payload.evaluation?.recommendation || "");
        setReadOnly(payload.evaluation?.status === "submitted");
      } catch (err) {
        console.error("Evaluation load error:", err);

        if (active) {
          setError(err.message || t.loadError);
        }
      } finally {
        if (active) setLoading(false);
      }
    });

    return () => {
      active = false;
      unsubscribe();
    };
  }, [router, submissionId, t.loadError, t.notFound]);

  const criteria = data?.criteria || [];

  const liveScore = useMemo(
    () => computeWeightedScore(scores, criteria),
    [scores, criteria]
  );

  const setScore = (criterionId, value) => {
    setScores((previous) => ({ ...previous, [criterionId]: value }));
    setSuccess("");
  };

  const save = async (targetAction) => {
    if (!submissionId || readOnly || action) return;

    setError("");
    setSuccess("");

    if (targetAction === "submit") {
      const missing = criteria.some((criterion) => {
        const value = scores[criterion.id];
        return value === "" || value === null || value === undefined;
      });

      if (missing) {
        setError(t.requiredScores);
        return;
      }

      if (!recommendation) {
        setError(t.requiredRecommendation);
        return;
      }

      if (commentsToAuthors.trim().length < 10) {
        setError(t.requiredComments);
        return;
      }
    }

    try {
      setAction(targetAction);

      const user = auth.currentUser;

      if (!user) {
        throw new Error(t.loginRequired);
      }

      const token = await user.getIdToken();
      const response = await fetch(
        `/api/evaluations/submissions/${encodeURIComponent(submissionId)}`,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${token}`,
          },
          body: JSON.stringify({
            action: targetAction,
            scores,
            commentsToAuthors,
            confidentialComments,
            recommendation,
            language,
          }),
        }
      );

      const payload = await response.json().catch(() => ({}));

      if (!response.ok) {
        throw new Error(
          payload.message ||
            (targetAction === "submit" ? t.submitError : t.saveError)
        );
      }

      if (targetAction === "submit") {
        setReadOnly(true);
        setSuccess(t.submitted);
      } else {
        setSuccess(t.draftSaved);
      }
    } catch (err) {
      console.error("Evaluation save error:", err);
      setError(err.message || t.saveError);
    } finally {
      setAction("");
    }
  };

  if (loading) {
    return (
      <div className="mx-auto flex w-full max-w-5xl items-center gap-3 px-4 py-16 text-sm font-semibold text-slate-500">
        <span className="h-5 w-5 animate-spin rounded-full border-2 border-slate-200 border-t-indigo-600" />
        {t.loading}
      </div>
    );
  }

  if (error && !data) {
    return (
      <div className="mx-auto w-full max-w-3xl px-4 py-16">
        <div className="rounded-2xl border border-red-200 bg-red-50 p-8 text-center">
          <TriangleAlert className="mx-auto text-red-500" size={30} />
          <h1 className="mt-3 text-xl font-extrabold text-red-800">
            {t.errorTitle}
          </h1>
          <p className="mx-auto mt-2 max-w-lg text-sm leading-6 text-red-700">
            {error}
          </p>
          <Link
            href="/Evaluation/dashboardEvaluation"
            className="mt-5 inline-flex items-center gap-2 rounded-xl bg-red-600 px-5 py-3 text-sm font-bold text-white transition hover:bg-red-700"
          >
            <ArrowLeft size={16} />
            {t.openDashboard}
          </Link>
        </div>
      </div>
    );
  }

  if (!data) return null;

  const submission = data.submission;

  return (
    <div className="mx-auto w-full max-w-6xl px-4 py-8 sm:px-6 lg:px-8">
      <Link
        href="/Evaluation/dashboardEvaluation"
        className="inline-flex items-center gap-2 text-sm font-bold text-indigo-600 transition hover:text-indigo-800"
      >
        <ArrowLeft size={16} />
        {t.back}
      </Link>

      <section className="mt-4 overflow-hidden rounded-3xl border border-indigo-100 bg-white shadow-sm">
        <div className="bg-gradient-to-br from-[#1E1B4B] via-[#312E81] to-[#0F766E] px-6 py-7 text-white sm:px-9">
          <p className="text-[11px] font-extrabold tracking-[0.2em] text-teal-200">
            {t.kicker}
          </p>
          <h1 className="mt-2 text-2xl font-extrabold sm:text-3xl">
            {t.title}
          </h1>

          <div className="mt-4 flex items-start gap-2 rounded-xl bg-white/10 px-4 py-3 text-xs leading-5 text-indigo-100">
            <ShieldCheck className="mt-0.5 shrink-0" size={16} />
            <span>
              <strong className="text-white">{t.anonymous}.</strong>{" "}
              {t.anonymousText}
            </span>
          </div>
        </div>

        <div className="grid gap-6 px-6 py-6 sm:px-9 lg:grid-cols-[minmax(0,1fr)_280px]">
          <div>
            <span className="rounded-full bg-slate-100 px-3 py-1 font-mono text-xs font-bold text-slate-600">
              {submission.submissionNumber || submission.id.slice(0, 8)}
            </span>

            <h2 className="mt-3 text-xl font-extrabold leading-8 text-[var(--navy)]">
              {submission.title || "—"}
            </h2>

            <p className="mt-2 text-sm font-semibold text-slate-500">
              {t.event}: {submission.eventTitle || "—"}
            </p>

            <div className="mt-5 grid gap-3 sm:grid-cols-2">
              <div className="rounded-xl bg-slate-50 p-4">
                <span className="text-[10px] font-extrabold uppercase tracking-wide text-slate-400">
                  {t.theme}
                </span>
                <p className="mt-1 text-sm font-bold text-slate-800">
                  {submission.theme || "—"}
                </p>
              </div>

              <div className="rounded-xl bg-slate-50 p-4">
                <span className="text-[10px] font-extrabold uppercase tracking-wide text-slate-400">
                  {t.submittedAt}
                </span>
                <p className="mt-1 text-sm font-bold text-slate-800">
                  {formatDate(submission.submittedAt, language)}
                </p>
              </div>
            </div>

            {submission.keywords?.length > 0 && (
              <div className="mt-4">
                <span className="text-[10px] font-extrabold uppercase tracking-wide text-slate-400">
                  {t.keywords}
                </span>
                <div className="mt-2 flex flex-wrap gap-2">
                  {submission.keywords.map((keyword) => (
                    <span
                      key={keyword}
                      className="rounded-full bg-indigo-50 px-3 py-1 text-xs font-semibold text-indigo-700"
                    >
                      {keyword}
                    </span>
                  ))}
                </div>
              </div>
            )}

            <div className="mt-5">
              <span className="text-[10px] font-extrabold uppercase tracking-wide text-slate-400">
                {t.abstract}
              </span>
              <p className="mt-2 whitespace-pre-line text-sm leading-7 text-slate-600">
                {submission.abstract || "—"}
              </p>
            </div>
          </div>

          <aside className="space-y-3">
            {submission.file?.url ? (
              <a
                href={submission.file.url}
                target="_blank"
                rel="noreferrer"
                className="flex items-center gap-3 rounded-xl border border-indigo-200 bg-indigo-50 px-4 py-3 text-sm font-bold text-indigo-700 transition hover:bg-indigo-100"
              >
                <Download size={18} />
                {t.pdf}
              </a>
            ) : (
              <div className="flex items-center gap-3 rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm font-semibold text-slate-500">
                <FileText size={18} />
                {t.noPdf}
              </div>
            )}

            {data.call?.instructions && (
              <div className="rounded-xl bg-slate-50 p-4">
                <span className="text-[10px] font-extrabold uppercase tracking-wide text-slate-400">
                  {t.instructions}
                </span>
                <p className="mt-2 whitespace-pre-line text-xs leading-6 text-slate-600">
                  {data.call.instructions}
                </p>
              </div>
            )}

            <div className="rounded-xl bg-[#1E1B4B] p-4 text-white">
              <span className="text-[10px] font-extrabold uppercase tracking-wide text-indigo-200">
                {t.liveScore}
              </span>
              <strong className="mt-1 block text-3xl font-extrabold">
                {liveScore}
                <span className="text-base text-indigo-200">/20</span>
              </strong>
            </div>
          </aside>
        </div>
      </section>

      {readOnly && (
        <div className="mt-5 flex items-start gap-3 rounded-2xl border border-emerald-200 bg-emerald-50 px-5 py-4 text-sm text-emerald-800">
          <Lock className="mt-0.5 shrink-0" size={18} />
          <div>
            <strong className="block font-extrabold">{t.lockedTitle}</strong>
            <span className="mt-1 block leading-6">{t.lockedText}</span>
          </div>
        </div>
      )}

      {error && (
        <div className="mt-5 rounded-2xl border border-red-200 bg-red-50 px-5 py-4 text-sm font-semibold text-red-700">
          {error}
        </div>
      )}

      {success && (
        <div className="mt-5 flex items-center gap-2 rounded-2xl border border-emerald-200 bg-emerald-50 px-5 py-4 text-sm font-semibold text-emerald-700">
          <CheckCircle2 size={18} />
          {success}
        </div>
      )}

      <section className="mt-5 rounded-2xl border border-slate-100 bg-white p-6 shadow-sm sm:p-8">
        <h2 className="text-lg font-extrabold text-[var(--navy)]">
          {t.criteriaTitle}
        </h2>
        <p className="mt-2 max-w-3xl text-sm leading-6 text-slate-500">
          {t.criteriaText}
        </p>

        <div className="mt-5 space-y-4">
          {criteria.map((criterion) => {
            const label = isFrench ? criterion.fr : criterion.en;
            const value = scores[criterion.id] ?? "";

            return (
              <div
                key={criterion.id}
                className="rounded-2xl border border-slate-100 bg-slate-50/70 p-4 sm:p-5"
              >
                <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                  <div>
                    <h3 className="text-sm font-extrabold text-slate-800">
                      {label}
                    </h3>
                    <p className="mt-1 text-xs font-semibold text-slate-400">
                      {t.weight}: {criterion.weight}%
                    </p>
                  </div>

                  <div className="flex items-center gap-3">
                    <input
                      type="range"
                      min="0"
                      max="20"
                      step="0.5"
                      value={value === "" ? 0 : value}
                      disabled={readOnly}
                      onChange={(event) =>
                        setScore(criterion.id, event.target.value)
                      }
                      className="w-40 accent-indigo-600 sm:w-52"
                      aria-label={label}
                    />

                    <input
                      type="number"
                      min="0"
                      max="20"
                      step="0.5"
                      value={value}
                      disabled={readOnly}
                      onChange={(event) =>
                        setScore(criterion.id, event.target.value)
                      }
                      placeholder="—"
                      className="w-20 rounded-lg border border-slate-200 bg-white px-3 py-2 text-center text-sm font-bold text-slate-800 outline-none transition focus:border-indigo-400 focus:ring-4 focus:ring-indigo-100 disabled:bg-slate-100"
                      aria-label={`${label} — ${t.scoreRange}`}
                    />
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </section>

      <section className="mt-5 grid gap-5 lg:grid-cols-2">
        <div className="rounded-2xl border border-slate-100 bg-white p-6 shadow-sm">
          <h2 className="text-lg font-extrabold text-[var(--navy)]">
            {t.commentsTitle}
          </h2>
          <p className="mt-2 text-sm leading-6 text-slate-500">
            {t.commentsText}
          </p>
          <textarea
            value={commentsToAuthors}
            onChange={(event) => setCommentsToAuthors(event.target.value)}
            rows={6}
            disabled={readOnly}
            placeholder={t.commentsPlaceholder}
            className="mt-4 w-full resize-y rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm leading-6 text-slate-800 outline-none transition focus:border-indigo-400 focus:bg-white focus:ring-4 focus:ring-indigo-100 disabled:bg-slate-100"
          />
        </div>

        <div className="rounded-2xl border border-slate-100 bg-white p-6 shadow-sm">
          <h2 className="text-lg font-extrabold text-[var(--navy)]">
            {t.confidentialTitle}
          </h2>
          <p className="mt-2 text-sm leading-6 text-slate-500">
            {t.confidentialText}
          </p>
          <textarea
            value={confidentialComments}
            onChange={(event) => setConfidentialComments(event.target.value)}
            rows={6}
            disabled={readOnly}
            placeholder={t.confidentialPlaceholder}
            className="mt-4 w-full resize-y rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm leading-6 text-slate-800 outline-none transition focus:border-indigo-400 focus:bg-white focus:ring-4 focus:ring-indigo-100 disabled:bg-slate-100"
          />
        </div>
      </section>

      <section className="mt-5 rounded-2xl border border-slate-100 bg-white p-6 shadow-sm sm:p-8">
        <label
          htmlFor="recommendation"
          className="block text-sm font-extrabold text-slate-800"
        >
          {t.recommendation}
        </label>

        <select
          id="recommendation"
          value={recommendation}
          disabled={readOnly}
          onChange={(event) => setRecommendation(event.target.value)}
          className="mt-3 w-full rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm font-semibold text-slate-800 outline-none transition focus:border-indigo-400 focus:bg-white focus:ring-4 focus:ring-indigo-100 disabled:bg-slate-100 sm:max-w-md"
        >
          <option value="">{t.chooseRecommendation}</option>
          {EVALUATION_RECOMMENDATIONS.map((item) => (
            <option key={item.id} value={item.id}>
              {isFrench ? item.fr : item.en}
            </option>
          ))}
        </select>

        {!readOnly && (
          <div className="mt-6 flex flex-wrap gap-3 border-t border-slate-100 pt-5">
            <button
              type="button"
              onClick={() => save("draft")}
              disabled={Boolean(action)}
              className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-5 py-3 text-sm font-bold text-slate-700 transition hover:border-indigo-200 hover:text-indigo-700 disabled:opacity-60"
            >
              <Save size={16} />
              {action === "draft" ? t.savingDraft : t.saveDraft}
            </button>

            <button
              type="button"
              onClick={() => save("submit")}
              disabled={Boolean(action)}
              className="inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-6 py-3 text-sm font-extrabold text-white transition hover:bg-indigo-700 disabled:opacity-60"
            >
              <Send size={16} />
              {action === "submit" ? t.submitting : t.submit}
            </button>
          </div>
        )}
      </section>
    </div>
  );
}

export default function EvaluationPage() {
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
        <EvaluationForm />
      </Suspense>
    </main>
  );
}
