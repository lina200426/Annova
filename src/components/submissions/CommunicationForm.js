"use client";

import { useEffect, useMemo, useState } from "react";
import { usePathname, useRouter } from "next/navigation";

import { onAuthStateChanged } from "firebase/auth";
import {
  collection,
  doc,
  serverTimestamp,
  setDoc,
} from "firebase/firestore";

import { auth, db } from "@/lib/firebase";
import useLanguage from "@/lib/useLanguage";
import { uploadSubmissionPdf } from "@/lib/uploadSubmission";

function getToday() {
  return new Date().toLocaleDateString("en-CA");
}

function getDateValue(value) {
  if (!value) return "";
  if (typeof value === "string") return value.slice(0, 10);
  if (value?.toDate) return value.toDate().toLocaleDateString("en-CA");
  return "";
}

const copy = {
  fr: {
    eyebrow: "PUBLIER UNE COMMUNICATION",
    title: "Soumettre une communication",
    text:
      "Complétez les informations de votre travail scientifique et joignez le document PDF complet. Votre communication sera directement liée à cette manifestation et à votre compte.",
    loginTitle: "Connexion requise",
    loginText:
      "Connectez-vous pour publier votre communication. Vous reviendrez automatiquement sur cette page.",
    loginButton: "Se connecter",
    closedTitle: "Soumission fermée",
    closedText:
      "La période de soumission n'est pas ouverte pour cette manifestation.",
    sectionInfo: "01. Informations de la communication",
    theme: "Thème scientifique *",
    selectTheme: "Sélectionnez un thème",
    noThemes:
      "Aucun thème n'a encore été publié pour cet appel. Contactez l'organisateur.",
    paperTitle: "Titre de la communication *",
    paperTitlePlaceholder: "Saisissez le titre de votre communication",
    abstract: "Résumé *",
    abstractPlaceholder:
      "Présentez le contexte, les objectifs, la méthodologie et les résultats...",
    keywords: "Mots-clés *",
    keywordsPlaceholder: "Ex : Intelligence artificielle, Sécurité, Réseaux",
    keywordsHint: "Séparez les mots-clés par des virgules.",
    sectionAuthors: "02. Auteurs et affiliations",
    authorsText:
      "Ajoutez tous les auteurs de la communication et leurs établissements.",
    addAuthor: "+ Ajouter un auteur",
    author: "Auteur",
    remove: "Supprimer",
    fullName: "Nom complet *",
    fullNamePlaceholder: "Nom et prénom",
    email: "Email",
    affiliation: "Affiliation *",
    affiliationPlaceholder: "Université, laboratoire, établissement...",
    sectionDocument: "03. Document scientifique complet",
    uploadTitle: "Déposer le PDF complet *",
    uploadInfo: (size) => `PDF uniquement · ${size} MB maximum`,
    uploadButton: "Choisir un fichier PDF",
    selectedFile: (name, size) => `${name} · ${size} MB`,
    instructions: "Instructions de soumission",
    footerNote:
      "Vérifiez toutes les informations avant de publier votre communication.",
    submitting: "Publication en cours...",
    submit: "Publier la communication",
    reset: "Soumettre une autre communication",
    backToSpace: "Retour à mon espace",
    printReceipt: "Imprimer l'accusé de réception",
    mustLogin: "Vous devez être connecté pour soumettre une communication.",
    eventNotFound: "Manifestation introuvable.",
    submissionClosed: "La période de soumission est fermée.",
    chooseTheme: "Veuillez choisir un thème.",
    titleRequired: "Le titre est obligatoire.",
    abstractRequired: "Le résumé est obligatoire.",
    keywordsRequired: "Les mots-clés sont obligatoires.",
    authorRequired: "Chaque auteur doit avoir un nom et une affiliation.",
    pdfRequired: "Veuillez joindre le PDF complet.",
    notPdf: "Veuillez sélectionner un fichier PDF.",
    fileTooLarge: (size) => `La taille maximale autorisée est ${size} MB.`,
    submitError:
      "Une erreur est survenue pendant la publication. Veuillez réessayer.",
    receiptEyebrow: "COMMUNICATION PUBLIÉE",
    receiptTitle: "Votre communication a été enregistrée",
    receiptText:
      "Un accusé de réception a été généré. Conservez votre numéro de soumission :",
    eventLabel: "Manifestation",
    titleLabel: "Titre",
    dateLabel: "Date de soumission",
    statusLabel: "Statut",
    statusSubmitted: "Soumise",
    submittedAtLocale: "fr-FR",
  },
  en: {
    eyebrow: "PUBLISH A PAPER",
    title: "Submit a paper",
    text:
      "Complete the information about your scientific work and attach the full PDF document. Your paper will be linked directly to this event and to your account.",
    loginTitle: "Sign-in required",
    loginText:
      "Sign in to publish your paper. You will be brought back to this page automatically.",
    loginButton: "Sign in",
    closedTitle: "Submissions closed",
    closedText:
      "The submission period is not open for this event.",
    sectionInfo: "01. Paper information",
    theme: "Scientific topic *",
    selectTheme: "Select a topic",
    noThemes:
      "No topic has been published for this call yet. Please contact the organizer.",
    paperTitle: "Paper title *",
    paperTitlePlaceholder: "Enter your paper title",
    abstract: "Abstract *",
    abstractPlaceholder:
      "Describe the context, objectives, methodology and results...",
    keywords: "Keywords *",
    keywordsPlaceholder: "E.g. Artificial intelligence, Security, Networks",
    keywordsHint: "Separate keywords with commas.",
    sectionAuthors: "02. Authors and affiliations",
    authorsText:
      "Add all the authors of the paper and their institutions.",
    addAuthor: "+ Add an author",
    author: "Author",
    remove: "Remove",
    fullName: "Full name *",
    fullNamePlaceholder: "First and last name",
    email: "Email",
    affiliation: "Affiliation *",
    affiliationPlaceholder: "University, laboratory, institution...",
    sectionDocument: "03. Full scientific document",
    uploadTitle: "Upload the full PDF *",
    uploadInfo: (size) => `PDF only · ${size} MB maximum`,
    uploadButton: "Choose a PDF file",
    selectedFile: (name, size) => `${name} · ${size} MB`,
    instructions: "Submission instructions",
    footerNote: "Check all the information before publishing your paper.",
    submitting: "Publishing...",
    submit: "Publish the paper",
    reset: "Submit another paper",
    backToSpace: "Back to my space",
    printReceipt: "Print the acknowledgement",
    mustLogin: "You must be signed in to submit a paper.",
    eventNotFound: "Event not found.",
    submissionClosed: "The submission period is closed.",
    chooseTheme: "Please choose a topic.",
    titleRequired: "The title is required.",
    abstractRequired: "The abstract is required.",
    keywordsRequired: "Keywords are required.",
    authorRequired: "Every author must have a name and an affiliation.",
    pdfRequired: "Please attach the full PDF.",
    notPdf: "Please select a PDF file.",
    fileTooLarge: (size) => `The maximum allowed size is ${size} MB.`,
    submitError: "Something went wrong while publishing. Please try again.",
    receiptEyebrow: "PAPER PUBLISHED",
    receiptTitle: "Your paper has been recorded",
    receiptText:
      "An acknowledgement has been generated. Keep your submission number:",
    eventLabel: "Event",
    titleLabel: "Title",
    dateLabel: "Submission date",
    statusLabel: "Status",
    statusSubmitted: "Submitted",
    submittedAtLocale: "en-GB",
  },
};

const emptyAuthor = { name: "", email: "", affiliation: "" };

export function isCallOpen(event) {
  const call = event?.callForPapers;

  if (!call || call.status !== "published") return false;

  const today = getToday();
  const openingDate = getDateValue(call.openingDate);
  const deadline = getDateValue(call.submissionDeadline);

  if (openingDate && today < openingDate) return false;
  if (deadline && today > deadline) return false;

  return true;
}

export default function CommunicationForm({
  event,
  onSubmitted,
  compact = false,
  className = "",
}) {
  const router = useRouter();
  const pathname = usePathname();
  const { language } = useLanguage();

  const currentLanguage = language === "en" ? "en" : "fr";
  const t = copy[currentLanguage];

  const [user, setUser] = useState(null);
  const [authReady, setAuthReady] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");
  const [receipt, setReceipt] = useState(null);

  const [form, setForm] = useState({
    theme: "",
    title: "",
    abstract: "",
    keywords: "",
  });
  const [authors, setAuthors] = useState([emptyAuthor]);
  const [pdfFile, setPdfFile] = useState(null);

  const themes = useMemo(() => {
    const list = event?.callForPapers?.themes;

    if (!Array.isArray(list)) return [];

    return list
      .map((theme) =>
        typeof theme === "string"
          ? theme
          : theme?.title || theme?.name || theme?.label || ""
      )
      .filter(Boolean);
  }, [event]);

  const callOpen = isCallOpen(event);

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (currentUser) => {
      setUser(currentUser);
      setAuthReady(true);

      if (currentUser) {
        setAuthors((previous) => {
          if (
            previous.length !== 1 ||
            previous[0].name ||
            previous[0].email ||
            previous[0].affiliation
          ) {
            return previous;
          }

          return [
            {
              name: currentUser.displayName || "",
              email: currentUser.email || "",
              affiliation: "",
            },
          ];
        });
      }
    });

    return () => unsubscribe();
  }, []);

  const handleLogin = () => {
    const returnUrl = pathname || "/";
    router.push(`/auth?returnUrl=${encodeURIComponent(returnUrl)}`);
  };

  const handleChange = (e) => {
    const { name, value } = e.target;

    setForm((previous) => ({
      ...previous,
      [name]: value,
    }));
  };

  const handleAuthorChange = (index, field, value) => {
    setAuthors((previous) =>
      previous.map((author, i) =>
        i === index ? { ...author, [field]: value } : author
      )
    );
  };

  const addAuthor = () => {
    setAuthors((previous) => [...previous, { ...emptyAuthor }]);
  };

  const removeAuthor = (index) => {
    if (authors.length === 1) return;

    setAuthors((previous) =>
      previous.filter((_, i) => i !== index)
    );
  };

  const handleFileChange = (e) => {
    setError("");

    const file = e.target.files?.[0];

    if (!file) {
      setPdfFile(null);
      return;
    }

    const maxSizeMB = Number(event?.callForPapers?.maxFileSizeMB) || 10;
    const maxSizeBytes = maxSizeMB * 1024 * 1024;

    if (
      file.type !== "application/pdf" &&
      !file.name.toLowerCase().endsWith(".pdf")
    ) {
      setError(t.notPdf);
      e.target.value = "";
      setPdfFile(null);
      return;
    }

    if (file.size > maxSizeBytes) {
      setError(t.fileTooLarge(maxSizeMB));
      e.target.value = "";
      setPdfFile(null);
      return;
    }

    setPdfFile(file);
  };

  const resetForm = () => {
    setReceipt(null);
    setError("");
    setForm({
      theme: "",
      title: "",
      abstract: "",
      keywords: "",
    });
    setAuthors([
      {
        name: user?.displayName || "",
        email: user?.email || "",
        affiliation: "",
      },
    ]);
    setPdfFile(null);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");

    if (!user) {
      setError(t.mustLogin);
      return;
    }

    if (!event?.id) {
      setError(t.eventNotFound);
      return;
    }

    if (!isCallOpen(event)) {
      setError(t.submissionClosed);
      return;
    }

    if (!form.theme) {
      setError(t.chooseTheme);
      return;
    }

    if (!form.title.trim()) {
      setError(t.titleRequired);
      return;
    }

    if (!form.abstract.trim()) {
      setError(t.abstractRequired);
      return;
    }

    if (!form.keywords.trim()) {
      setError(t.keywordsRequired);
      return;
    }

    if (
      authors.some(
        (author) => !author.name.trim() || !author.affiliation.trim()
      )
    ) {
      setError(t.authorRequired);
      return;
    }

    if (!pdfFile) {
      setError(t.pdfRequired);
      return;
    }

    setSubmitting(true);

    let cleanup = null;

    try {
      const submissionRef = doc(collection(db, "submissions"));
      const submissionId = submissionRef.id;

      const submissionNumber = `SUB-${new Date().getFullYear()}-${submissionId
        .slice(0, 8)
        .toUpperCase()}`;

      const uploaded = await uploadSubmissionPdf({
        file: pdfFile,
        eventId: event.id,
        userId: user.uid,
        submissionId,
      });

      cleanup = uploaded.cleanup;

      await setDoc(submissionRef, {
        submissionId,
        submissionNumber,

        eventId: event.id,
        eventTitle: event.title || "",

        authorId: user.uid,
        authorEmail: user.email || "",

        theme: form.theme,
        title: form.title.trim(),
        abstract: form.abstract.trim(),

        keywords: form.keywords
          .split(",")
          .map((keyword) => keyword.trim())
          .filter(Boolean),

        authors: authors.map((author) => ({
          name: author.name.trim(),
          email: author.email.trim(),
          affiliation: author.affiliation.trim(),
        })),

        file: uploaded.file,

        version: 1,
        status: "submitted",
        decision: null,
        evaluationStatus: "pending_assignment",

        submittedAt: serverTimestamp(),
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });

      const newReceipt = {
        submissionNumber,
        title: form.title.trim(),
        eventTitle: event.title || "",
        submittedAt: new Date().toLocaleString(t.submittedAtLocale),
      };

      setReceipt(newReceipt);

      if (typeof onSubmitted === "function") {
        onSubmitted(newReceipt);
      }
    } catch (err) {
      console.error("Submission error:", err);

      if (cleanup) {
        try {
          await cleanup();
        } catch (deleteError) {
          console.error("File cleanup error:", deleteError);
        }
      }

      setError(t.submitError);
    } finally {
      setSubmitting(false);
    }
  };

  if (!authReady) {
    return (
      <section
        className={`rounded-2xl border border-slate-200 bg-white p-8 ${className}`}
      >
        <div className="flex items-center gap-3 text-sm font-semibold text-slate-500">
          <span className="h-5 w-5 animate-spin rounded-full border-2 border-slate-200 border-t-indigo-600" />
          {currentLanguage === "fr" ? "Chargement..." : "Loading..."}
        </div>
      </section>
    );
  }

  if (receipt) {
    return (
      <section
        className={`overflow-hidden rounded-2xl border border-emerald-200 bg-white shadow-sm ${className}`}
      >
        <div className="border-b border-emerald-100 bg-emerald-50 px-6 py-5 sm:px-8">
          <p className="text-xs font-bold tracking-[0.18em] text-emerald-700">
            {t.receiptEyebrow}
          </p>
          <h3 className="mt-2 text-2xl font-extrabold text-slate-900">
            {t.receiptTitle}
          </h3>
        </div>

        <div className="px-6 py-6 sm:px-8">
          <p className="text-sm leading-6 text-slate-600">
            {t.receiptText}
          </p>

          <div className="mt-4 inline-flex rounded-xl bg-slate-900 px-5 py-3 font-mono text-sm font-bold tracking-wider text-white">
            {receipt.submissionNumber}
          </div>

          <dl className="mt-6 grid gap-4 text-sm sm:grid-cols-2">
            <div className="rounded-xl bg-slate-50 p-4">
              <dt className="text-xs font-bold uppercase tracking-wide text-slate-400">
                {t.eventLabel}
              </dt>
              <dd className="mt-1 font-semibold text-slate-800">
                {receipt.eventTitle || "—"}
              </dd>
            </div>
            <div className="rounded-xl bg-slate-50 p-4">
              <dt className="text-xs font-bold uppercase tracking-wide text-slate-400">
                {t.titleLabel}
              </dt>
              <dd className="mt-1 font-semibold text-slate-800">
                {receipt.title || "—"}
              </dd>
            </div>
            <div className="rounded-xl bg-slate-50 p-4">
              <dt className="text-xs font-bold uppercase tracking-wide text-slate-400">
                {t.dateLabel}
              </dt>
              <dd className="mt-1 font-semibold text-slate-800">
                {receipt.submittedAt}
              </dd>
            </div>
            <div className="rounded-xl bg-slate-50 p-4">
              <dt className="text-xs font-bold uppercase tracking-wide text-slate-400">
                {t.statusLabel}
              </dt>
              <dd className="mt-1 font-semibold text-emerald-700">
                {t.statusSubmitted}
              </dd>
            </div>
          </dl>

          <div className="mt-7 flex flex-wrap gap-3">
            <button
              type="button"
              onClick={resetForm}
              className="rounded-xl bg-indigo-600 px-5 py-3 text-sm font-bold text-white transition hover:bg-indigo-700"
            >
              {t.reset}
            </button>

            <button
              type="button"
              onClick={() => window.print()}
              className="rounded-xl border border-slate-200 bg-white px-5 py-3 text-sm font-bold text-slate-700 transition hover:border-indigo-200 hover:text-indigo-700"
            >
              {t.printReceipt}
            </button>

            <button
              type="button"
              onClick={() => router.push("/profile")}
              className="rounded-xl border border-slate-200 bg-white px-5 py-3 text-sm font-bold text-slate-700 transition hover:border-indigo-200 hover:text-indigo-700"
            >
              {t.backToSpace}
            </button>
          </div>
        </div>
      </section>
    );
  }

  if (!user) {
    return (
      <section
        className={`rounded-2xl border border-amber-200 bg-amber-50 p-6 sm:p-8 ${className}`}
      >
        <h3 className="text-lg font-extrabold text-slate-900">
          {t.loginTitle}
        </h3>
        <p className="mt-2 text-sm leading-6 text-slate-600">
          {t.loginText}
        </p>
        <button
          type="button"
          onClick={handleLogin}
          className="mt-5 rounded-xl bg-indigo-600 px-6 py-3 text-sm font-bold text-white transition hover:bg-indigo-700"
        >
          {t.loginButton}
        </button>
      </section>
    );
  }

  if (!callOpen) {
    return (
      <section
        className={`rounded-2xl border border-slate-200 bg-slate-50 p-6 sm:p-8 ${className}`}
      >
        <h3 className="text-lg font-extrabold text-slate-900">
          {t.closedTitle}
        </h3>
        <p className="mt-2 text-sm leading-6 text-slate-600">
          {t.closedText}
        </p>
      </section>
    );
  }

  const maxSize = Number(event?.callForPapers?.maxFileSizeMB) || 10;

  return (
    <section
      className={`overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm ${className}`}
    >
      {!compact && (
        <div className="border-b border-slate-100 px-6 py-6 sm:px-8">
          <p className="text-xs font-bold tracking-[0.18em] text-indigo-600">
            {t.eyebrow}
          </p>
          <h2 className="mt-2 text-2xl font-extrabold text-slate-900">
            {t.title}
          </h2>
          <p className="mt-2 max-w-3xl text-sm leading-6 text-slate-500">
            {t.text}
          </p>
        </div>
      )}

      <form onSubmit={handleSubmit} className="space-y-7 px-6 py-6 sm:px-8">
        {error && (
          <div
            role="alert"
            className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm font-semibold text-red-700"
          >
            {error}
          </div>
        )}

        <fieldset className="space-y-5">
          <legend className="mb-1 text-sm font-extrabold uppercase tracking-wide text-slate-400">
            {t.sectionInfo}
          </legend>

          <div>
            <label
              htmlFor="communication-theme"
              className="mb-2 block text-sm font-bold text-slate-700"
            >
              {t.theme}
            </label>

            {themes.length > 0 ? (
              <select
                id="communication-theme"
                name="theme"
                value={form.theme}
                onChange={handleChange}
                required
                className="w-full rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm text-slate-800 outline-none transition focus:border-indigo-400 focus:ring-4 focus:ring-indigo-100"
              >
                <option value="">{t.selectTheme}</option>
                {themes.map((theme) => (
                  <option key={theme} value={theme}>
                    {theme}
                  </option>
                ))}
              </select>
            ) : (
              <div className="rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm font-semibold text-amber-800">
                {t.noThemes}
              </div>
            )}
          </div>

          <div>
            <label
              htmlFor="communication-title"
              className="mb-2 block text-sm font-bold text-slate-700"
            >
              {t.paperTitle}
            </label>
            <input
              id="communication-title"
              name="title"
              value={form.title}
              onChange={handleChange}
              placeholder={t.paperTitlePlaceholder}
              maxLength={300}
              required
              className="w-full rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm text-slate-800 outline-none transition focus:border-indigo-400 focus:ring-4 focus:ring-indigo-100"
            />
          </div>

          <div>
            <label
              htmlFor="communication-abstract"
              className="mb-2 block text-sm font-bold text-slate-700"
            >
              {t.abstract}
            </label>
            <textarea
              id="communication-abstract"
              name="abstract"
              value={form.abstract}
              onChange={handleChange}
              placeholder={t.abstractPlaceholder}
              rows={6}
              required
              className="w-full resize-y rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm leading-6 text-slate-800 outline-none transition focus:border-indigo-400 focus:ring-4 focus:ring-indigo-100"
            />
          </div>

          <div>
            <label
              htmlFor="communication-keywords"
              className="mb-2 block text-sm font-bold text-slate-700"
            >
              {t.keywords}
            </label>
            <input
              id="communication-keywords"
              name="keywords"
              value={form.keywords}
              onChange={handleChange}
              placeholder={t.keywordsPlaceholder}
              required
              className="w-full rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm text-slate-800 outline-none transition focus:border-indigo-400 focus:ring-4 focus:ring-indigo-100"
            />
            <p className="mt-1.5 text-xs text-slate-400">
              {t.keywordsHint}
            </p>
          </div>
        </fieldset>

        <fieldset className="space-y-4 border-t border-slate-100 pt-6">
          <div className="flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
            <div>
              <legend className="text-sm font-extrabold uppercase tracking-wide text-slate-400">
                {t.sectionAuthors}
              </legend>
              <p className="mt-1 text-xs text-slate-500">
                {t.authorsText}
              </p>
            </div>

            <button
              type="button"
              onClick={addAuthor}
              className="w-fit rounded-lg border border-indigo-200 bg-indigo-50 px-3 py-2 text-xs font-bold text-indigo-700 transition hover:bg-indigo-100"
            >
              {t.addAuthor}
            </button>
          </div>

          {authors.map((author, index) => (
            <div
              key={index}
              className="rounded-xl border border-slate-200 bg-slate-50/70 p-4 sm:p-5"
            >
              <div className="mb-3 flex items-center justify-between gap-3">
                <strong className="text-sm font-extrabold text-slate-700">
                  {t.author} {index + 1}
                </strong>

                {authors.length > 1 && (
                  <button
                    type="button"
                    onClick={() => removeAuthor(index)}
                    className="text-xs font-bold text-red-600 transition hover:text-red-700"
                  >
                    {t.remove}
                  </button>
                )}
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label className="mb-1.5 block text-xs font-bold text-slate-600">
                    {t.fullName}
                  </label>
                  <input
                    value={author.name}
                    onChange={(e) =>
                      handleAuthorChange(index, "name", e.target.value)
                    }
                    placeholder={t.fullNamePlaceholder}
                    required
                    className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2.5 text-sm text-slate-800 outline-none transition focus:border-indigo-400 focus:ring-4 focus:ring-indigo-100"
                  />
                </div>

                <div>
                  <label className="mb-1.5 block text-xs font-bold text-slate-600">
                    {t.email}
                  </label>
                  <input
                    type="email"
                    value={author.email}
                    onChange={(e) =>
                      handleAuthorChange(index, "email", e.target.value)
                    }
                    placeholder="email@example.com"
                    className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2.5 text-sm text-slate-800 outline-none transition focus:border-indigo-400 focus:ring-4 focus:ring-indigo-100"
                  />
                </div>

                <div className="sm:col-span-2">
                  <label className="mb-1.5 block text-xs font-bold text-slate-600">
                    {t.affiliation}
                  </label>
                  <input
                    value={author.affiliation}
                    onChange={(e) =>
                      handleAuthorChange(index, "affiliation", e.target.value)
                    }
                    placeholder={t.affiliationPlaceholder}
                    required
                    className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2.5 text-sm text-slate-800 outline-none transition focus:border-indigo-400 focus:ring-4 focus:ring-indigo-100"
                  />
                </div>
              </div>
            </div>
          ))}
        </fieldset>

        <fieldset className="space-y-4 border-t border-slate-100 pt-6">
          <legend className="text-sm font-extrabold uppercase tracking-wide text-slate-400">
            {t.sectionDocument}
          </legend>

          <label
            htmlFor="communication-pdf"
            className="flex cursor-pointer flex-col items-center justify-center rounded-2xl border-2 border-dashed border-indigo-200 bg-indigo-50/40 px-6 py-8 text-center transition hover:border-indigo-400 hover:bg-indigo-50"
          >
            <span className="flex h-12 w-12 items-center justify-center rounded-xl bg-indigo-600 text-xs font-extrabold text-white">
              PDF
            </span>
            <strong className="mt-3 text-sm font-extrabold text-slate-800">
              {t.uploadTitle}
            </strong>
            <span className="mt-1 text-xs text-slate-500">
              {t.uploadInfo(maxSize)}
            </span>
            <span className="mt-3 rounded-lg border border-indigo-200 bg-white px-3 py-1.5 text-xs font-bold text-indigo-700">
              {t.uploadButton}
            </span>

            <input
              id="communication-pdf"
              type="file"
              accept=".pdf,application/pdf"
              onChange={handleFileChange}
              required
              className="sr-only"
            />
          </label>

          {pdfFile && (
            <p className="rounded-lg bg-emerald-50 px-3 py-2 text-xs font-bold text-emerald-700">
              ✓ {t.selectedFile(pdfFile.name, (pdfFile.size / (1024 * 1024)).toFixed(2))}
            </p>
          )}

          {event?.callForPapers?.instructions && (
            <div className="rounded-xl bg-slate-50 p-4">
              <strong className="text-xs font-extrabold uppercase tracking-wide text-slate-500">
                {t.instructions}
              </strong>
              <p className="mt-2 whitespace-pre-line text-sm leading-6 text-slate-600">
                {event.callForPapers.instructions}
              </p>
            </div>
          )}
        </fieldset>

        <div className="flex flex-col gap-3 border-t border-slate-100 pt-6 sm:flex-row sm:items-center sm:justify-between">
          <p className="text-xs leading-5 text-slate-400">
            {t.footerNote}
          </p>

          <button
            type="submit"
            disabled={submitting}
            className="inline-flex items-center justify-center rounded-xl bg-indigo-600 px-6 py-3.5 text-sm font-extrabold text-white shadow-sm transition hover:bg-indigo-700 disabled:cursor-not-allowed disabled:opacity-60"
          >
            {submitting ? t.submitting : t.submit}
          </button>
        </div>
      </form>
    </section>
  );
}
