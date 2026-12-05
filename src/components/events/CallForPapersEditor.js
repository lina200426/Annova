"use client";

import { useState } from "react";

import { doc, serverTimestamp, updateDoc } from "firebase/firestore";

import { db } from "@/lib/firebase";
import useLanguage from "@/lib/useLanguage";

const copy = {
  fr: {
    eyebrow: "ESPACE ORGANISATEUR",
    title: "Appel à communications",
    text:
      "Configurez les thèmes, le calendrier et les conditions de soumission, puis publiez l'appel sur la page publique.",
    themes: "Thèmes scientifiques",
    themesHint: "Séparez les thèmes par des virgules.",
    themesPlaceholder: "Intelligence artificielle, Réseaux, Cybersécurité",
    openingDate: "Ouverture des soumissions",
    deadline: "Date limite de soumission",
    notificationDate: "Date de notification des décisions",
    fileType: "Format accepté",
    maxSize: "Taille maximale (MB)",
    minPages: "Nombre minimum de pages",
    maxPages: "Nombre maximum de pages",
    instructions: "Consignes aux auteurs",
    instructionsPlaceholder:
      "Précisez le format attendu, la anonymisation du PDF, les critères de recevabilité...",
    draft: "Enregistrer le brouillon",
    publish: "Publier l'appel",
    saving: "Enregistrement...",
    savedDraft: "Brouillon de l'appel enregistré.",
    published:
      "Appel publié. Les auteurs peuvent désormais soumettre leur communication.",
    saveError: "Impossible d'enregistrer l'appel. Veuillez réessayer.",
    missingThemes: "Ajoutez au moins un thème scientifique.",
    missingDates: "Renseignez les dates d'ouverture et de clôture.",
    invalidDates:
      "La date de clôture doit être postérieure à la date d'ouverture.",
    notPublished: "Non publié",
    publishedBadge: "Publié",
  },
  en: {
    eyebrow: "ORGANIZER AREA",
    title: "Call for papers",
    text:
      "Configure the topics, timeline and submission conditions, then publish the call on the public page.",
    themes: "Scientific topics",
    themesHint: "Separate topics with commas.",
    themesPlaceholder: "Artificial intelligence, Networks, Cybersecurity",
    openingDate: "Submissions opening",
    deadline: "Submission deadline",
    notificationDate: "Decision notification date",
    fileType: "Accepted format",
    maxSize: "Maximum size (MB)",
    minPages: "Minimum number of pages",
    maxPages: "Maximum number of pages",
    instructions: "Author guidelines",
    instructionsPlaceholder:
      "Specify the expected format, PDF anonymization, eligibility criteria...",
    draft: "Save draft",
    publish: "Publish the call",
    saving: "Saving...",
    savedDraft: "Call draft saved.",
    published:
      "Call published. Authors can now submit their papers.",
    saveError: "Unable to save the call. Please try again.",
    missingThemes: "Add at least one scientific topic.",
    missingDates: "Provide the opening and closing dates.",
    invalidDates:
      "The closing date must be after the opening date.",
    notPublished: "Not published",
    publishedBadge: "Published",
  },
};

function toDateInput(value) {
  if (!value) return "";
  if (typeof value === "string") return value.slice(0, 10);
  if (value?.toDate) return value.toDate().toLocaleDateString("en-CA");
  return "";
}

export default function CallForPapersEditor({ event, onSaved }) {
  const { language } = useLanguage();
  const t = copy[language === "en" ? "en" : "fr"];

  const call = event?.callForPapers || {};

  const [form, setForm] = useState({
    themes: Array.isArray(call.themes)
      ? call.themes
          .map((theme) =>
            typeof theme === "string"
              ? theme
              : theme?.title || theme?.name || theme?.label || ""
          )
          .filter(Boolean)
          .join(", ")
      : "",
    openingDate: toDateInput(call.openingDate),
    submissionDeadline: toDateInput(call.submissionDeadline),
    notificationDate: toDateInput(call.notificationDate),
    fileType: call.fileType || "PDF",
    maxFileSizeMB: call.maxFileSizeMB ?? 10,
    minPages: call.minPages ?? "",
    maxPages: call.maxPages ?? "",
    instructions: call.instructions || "",
  });

  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  const handleChange = (e) => {
    const { name, value } = e.target;

    setForm((previous) => ({
      ...previous,
      [name]: value,
    }));
  };

  const save = async (status) => {
    setMessage("");
    setError("");

    const themes = form.themes
      .split(",")
      .map((theme) => theme.trim())
      .filter(Boolean);

    if (themes.length === 0) {
      setError(t.missingThemes);
      return;
    }

    if (status === "published" && (!form.openingDate || !form.submissionDeadline)) {
      setError(t.missingDates);
      return;
    }

    if (
      form.openingDate &&
      form.submissionDeadline &&
      form.submissionDeadline < form.openingDate
    ) {
      setError(t.invalidDates);
      return;
    }

    try {
      setSaving(true);

      const callForPapers = {
        status,
        themes,
        openingDate: form.openingDate,
        submissionDeadline: form.submissionDeadline,
        notificationDate: form.notificationDate,
        fileType: form.fileType.trim() || "PDF",
        maxFileSizeMB: Number(form.maxFileSizeMB) || 10,
        minPages: form.minPages === "" ? null : Number(form.minPages),
        maxPages: form.maxPages === "" ? null : Number(form.maxPages),
        instructions: form.instructions.trim(),
        updatedAt: serverTimestamp(),
      };

      if (status === "published") {
        callForPapers.publishedAt = serverTimestamp();
      }

      await updateDoc(doc(db, "events", event.id), {
        callForPapers,
        updatedAt: serverTimestamp(),
      });

      setMessage(status === "published" ? t.published : t.savedDraft);

      if (typeof onSaved === "function") {
        onSaved({
          ...event,
          callForPapers: {
            ...callForPapers,
            updatedAt: new Date(),
          },
        });
      }
    } catch (err) {
      console.error("Call for papers save error:", err);
      setError(t.saveError);
    } finally {
      setSaving(false);
    }
  };

  return (
    <section className="mb-8 overflow-hidden rounded-2xl border border-indigo-100 bg-white shadow-sm">
      <div className="border-b border-indigo-100 bg-indigo-50/60 px-6 py-5 sm:px-8">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <p className="text-xs font-bold tracking-[0.18em] text-indigo-600">
              {t.eyebrow}
            </p>
            <h2 className="mt-2 text-xl font-extrabold text-[#1E1B4B]">
              {t.title}
            </h2>
            <p className="mt-1 max-w-2xl text-sm leading-6 text-slate-500">
              {t.text}
            </p>
          </div>

          <span
            className={`rounded-full px-3 py-1.5 text-xs font-bold ${
              call.status === "published"
                ? "bg-emerald-100 text-emerald-700"
                : "bg-slate-200 text-slate-600"
            }`}
          >
            {call.status === "published" ? t.publishedBadge : t.notPublished}
          </span>
        </div>
      </div>

      <form
        onSubmit={(e) => {
          e.preventDefault();
          save("published");
        }}
        className="space-y-5 px-6 py-6 sm:px-8"
      >
        {message && (
          <div className="rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm font-semibold text-emerald-700">
            {message}
          </div>
        )}

        {error && (
          <div className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm font-semibold text-red-700">
            {error}
          </div>
        )}

        <div>
          <label
            htmlFor="call-themes"
            className="mb-2 block text-sm font-bold text-slate-700"
          >
            {t.themes} *
          </label>
          <input
            id="call-themes"
            name="themes"
            value={form.themes}
            onChange={handleChange}
            placeholder={t.themesPlaceholder}
            className="w-full rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm text-slate-800 outline-none transition focus:border-indigo-400 focus:ring-4 focus:ring-indigo-100"
          />
          <p className="mt-1.5 text-xs text-slate-400">{t.themesHint}</p>
        </div>

        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          <div>
            <label className="mb-2 block text-sm font-bold text-slate-700">
              {t.openingDate} *
            </label>
            <input
              type="date"
              name="openingDate"
              value={form.openingDate}
              onChange={handleChange}
              className="w-full rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm text-slate-800 outline-none transition focus:border-indigo-400 focus:ring-4 focus:ring-indigo-100"
            />
          </div>

          <div>
            <label className="mb-2 block text-sm font-bold text-slate-700">
              {t.deadline} *
            </label>
            <input
              type="date"
              name="submissionDeadline"
              value={form.submissionDeadline}
              onChange={handleChange}
              className="w-full rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm text-slate-800 outline-none transition focus:border-indigo-400 focus:ring-4 focus:ring-indigo-100"
            />
          </div>

          <div>
            <label className="mb-2 block text-sm font-bold text-slate-700">
              {t.notificationDate}
            </label>
            <input
              type="date"
              name="notificationDate"
              value={form.notificationDate}
              onChange={handleChange}
              className="w-full rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm text-slate-800 outline-none transition focus:border-indigo-400 focus:ring-4 focus:ring-indigo-100"
            />
          </div>

          <div>
            <label className="mb-2 block text-sm font-bold text-slate-700">
              {t.fileType}
            </label>
            <input
              name="fileType"
              value={form.fileType}
              onChange={handleChange}
              className="w-full rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm text-slate-800 outline-none transition focus:border-indigo-400 focus:ring-4 focus:ring-indigo-100"
            />
          </div>

          <div>
            <label className="mb-2 block text-sm font-bold text-slate-700">
              {t.maxSize}
            </label>
            <input
              type="number"
              min="1"
              max="50"
              name="maxFileSizeMB"
              value={form.maxFileSizeMB}
              onChange={handleChange}
              className="w-full rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm text-slate-800 outline-none transition focus:border-indigo-400 focus:ring-4 focus:ring-indigo-100"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="mb-2 block text-sm font-bold text-slate-700">
                {t.minPages}
              </label>
              <input
                type="number"
                min="1"
                name="minPages"
                value={form.minPages}
                onChange={handleChange}
                className="w-full rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm text-slate-800 outline-none transition focus:border-indigo-400 focus:ring-4 focus:ring-indigo-100"
              />
            </div>

            <div>
              <label className="mb-2 block text-sm font-bold text-slate-700">
                {t.maxPages}
              </label>
              <input
                type="number"
                min="1"
                name="maxPages"
                value={form.maxPages}
                onChange={handleChange}
                className="w-full rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm text-slate-800 outline-none transition focus:border-indigo-400 focus:ring-4 focus:ring-indigo-100"
              />
            </div>
          </div>
        </div>

        <div>
          <label
            htmlFor="call-instructions"
            className="mb-2 block text-sm font-bold text-slate-700"
          >
            {t.instructions}
          </label>
          <textarea
            id="call-instructions"
            name="instructions"
            rows={4}
            value={form.instructions}
            onChange={handleChange}
            placeholder={t.instructionsPlaceholder}
            className="w-full resize-y rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm leading-6 text-slate-800 outline-none transition focus:border-indigo-400 focus:ring-4 focus:ring-indigo-100"
          />
        </div>

        <div className="flex flex-wrap gap-3 border-t border-slate-100 pt-5">
          <button
            type="button"
            onClick={() => save("draft")}
            disabled={saving}
            className="rounded-xl border border-slate-200 bg-white px-5 py-3 text-sm font-bold text-slate-700 transition hover:border-indigo-200 hover:text-indigo-700 disabled:opacity-60"
          >
            {saving ? t.saving : t.draft}
          </button>

          <button
            type="submit"
            disabled={saving}
            className="rounded-xl bg-indigo-600 px-6 py-3 text-sm font-extrabold text-white transition hover:bg-indigo-700 disabled:opacity-60"
          >
            {saving ? t.saving : t.publish}
          </button>
        </div>
      </form>
    </section>
  );
}
