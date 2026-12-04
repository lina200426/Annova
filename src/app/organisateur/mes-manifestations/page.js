
"use client";

import { useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import { onAuthStateChanged } from "firebase/auth";

import {
  doc,
  getDoc,
  updateDoc,
  serverTimestamp,
} from "firebase/firestore";

import { auth, db } from "@/lib/firebase";
import Header from "@/components/layout/Header";

const initialCallForm = {
  themes: "",
  openingDate: "",
  submissionDeadline: "",
  notificationDate: "",
  fileType: "PDF",
  maxFileSizeMB: "10",
  minPages: "1",
  maxPages: "15",
  instructions: "",
};

const inputClass =
  "w-full rounded-xl border border-gray-200 bg-[#FAFBFD] px-4 py-3 text-sm text-[#142B4A] outline-none transition focus:border-[#2864A6] focus:bg-white focus:ring-4 focus:ring-blue-50";

const labelClass =
  "mb-2 block text-sm font-semibold text-[#142B4A]";

export default function ManifestationDetails() {
  const params = useParams();
  const router = useRouter();
  const eventId = params.eventId;

  const [event, setEvent] = useState(null);
  const [user, setUser] = useState(null);
  const [form, setForm] = useState(initialCallForm);

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  // Charger l'utilisateur et la manifestation
  useEffect(() => {
    let cancelled = false;

    const unsubscribe = onAuthStateChanged(auth, async (currentUser) => {
      if (cancelled) return;

      setUser(currentUser);

      try {
        const eventRef = doc(db, "events", eventId);
        const eventSnap = await getDoc(eventRef);

        if (!eventSnap.exists()) {
          setError("Cette manifestation n'existe pas.");
          setLoading(false);
          return;
        }

        const eventData = {
          id: eventSnap.id,
          ...eventSnap.data(),
        };

        // Vérification de l'organisateur connecté.
        // En mode test, l'accès sans authentification reste possible.
        if (
          currentUser &&
          eventData.createdBy &&
          eventData.createdBy !== currentUser.uid
        ) {
          setError("Vous n'avez pas accès à cette manifestation.");
          setLoading(false);
          return;
        }

        if (cancelled) return;

        setEvent(eventData);

        // Charger les données CO-01 déjà enregistrées
        if (eventData.callForPapers) {
          setForm({
            ...initialCallForm,
            ...eventData.callForPapers,
            maxFileSizeMB: String(
              eventData.callForPapers.maxFileSizeMB ?? "10"
            ),
            minPages: String(
              eventData.callForPapers.minPages ?? "1"
            ),
            maxPages: String(
              eventData.callForPapers.maxPages ?? "15"
            ),
          });
        }

        setLoading(false);
      } catch (err) {
        console.error("Erreur de chargement :", err);
        setError("Impossible de charger la manifestation.");
        setLoading(false);
      }
    });

    return () => {
      cancelled = true;
      unsubscribe();
    };
  }, [eventId]);

  // Modifier les champs du formulaire
  const handleChange = (e) => {
    const { name, value } = e.target;

    setForm((previous) => ({
      ...previous,
      [name]: value,
    }));

    setMessage("");
  };

  // Vérifier les informations CO-01
  const validateForm = () => {
    if (!form.themes.trim()) {
      return "Veuillez saisir au moins un thème scientifique.";
    }

    if (!form.openingDate) {
      return "Veuillez préciser la date d'ouverture.";
    }

    if (!form.submissionDeadline) {
      return "Veuillez préciser la date limite de soumission.";
    }

    if (form.submissionDeadline < form.openingDate) {
      return "La date limite doit être après la date d'ouverture.";
    }

    if (
      form.notificationDate &&
      form.notificationDate < form.submissionDeadline
    ) {
      return "La date de notification doit être après la date limite.";
    }

    if (
      !Number.isFinite(Number(form.maxFileSizeMB)) ||
      Number(form.maxFileSizeMB) <= 0
    ) {
      return "Veuillez saisir une taille de fichier valide.";
    }

    if (
      !Number.isInteger(Number(form.minPages)) ||
      !Number.isInteger(Number(form.maxPages)) ||
      Number(form.minPages) < 1 ||
      Number(form.maxPages) < Number(form.minPages)
    ) {
      return "Veuillez vérifier le nombre de pages.";
    }

    return "";
  };

  // Enregistrer le formulaire CO-01 dans Firestore
  const handleSave = async (e) => {
    e.preventDefault();

    const validationMessage = validateForm();

    if (validationMessage) {
      setMessage(validationMessage);
      return;
    }

    if (!user) {
      setMessage("Connectez-vous pour enregistrer l'annonce.");
      return;
    }

    try {
      setSaving(true);
      setMessage("");

      const eventRef = doc(db, "events", eventId);

      await updateDoc(eventRef, {
        callForPapers: {
          ...form,
          themes: form.themes.trim(),
          maxFileSizeMB: Number(form.maxFileSizeMB),
          minPages: Number(form.minPages),
          maxPages: Number(form.maxPages),
          status: "draft",
          updatedAt: serverTimestamp(),
        },
        updatedAt: serverTimestamp(),
      });

      setEvent((previous) => ({
        ...previous,
        callForPapers: {
          ...form,
          status: "draft",
        },
      }));

      setMessage("L'annonce a été enregistrée avec succès.");
    } catch (err) {
      console.error("Erreur d'enregistrement :", err);
      setMessage(
        "Impossible d'enregistrer. Vérifiez les règles Firestore."
      );
    } finally {
      setSaving(false);
    }
  };

  // Bouton Register : destination réservée à la page d'inscription
  const handleRegister = () => {
    router.push(`/manifestations/${eventId}/register`);
  };

  if (loading) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-[#F5F7FA]">
        <p className="font-semibold text-[#142B4A]">
          Chargement de la manifestation...
        </p>
      </main>
    );
  }

  if (error || !event) {
    return (
      <main className="min-h-screen bg-[#F5F7FA]">
        <Header onBack={() => router.back()} />

        <div className="mx-auto max-w-3xl px-5 py-16">
          <div className="rounded-2xl border border-red-100 bg-white p-8">
            <p className="font-semibold text-red-600">
              {error || "Manifestation introuvable."}
            </p>

            <button
              onClick={() => router.back()}
              className="mt-5 rounded-xl bg-[#2864A6] px-5 py-3 text-sm font-semibold text-white"
            >
              Retour
            </button>
          </div>
        </div>
      </main>
    );
  }

  return (
    <main className="min-h-screen bg-[#F5F7FA]">
      <Header onBack={() => router.back()} />

      <div className="mx-auto w-full max-w-[1200px] px-5 py-10 sm:px-8 lg:px-12">

        {/* En-tête de la manifestation */}
        <div className="mb-9">
          <div className="mb-4 inline-flex items-center gap-2 rounded-full bg-[#EAF1FA] px-4 py-2 text-xs font-bold text-[#2864A6]">
            <span className="h-2 w-2 rounded-full bg-[#18A999]" />
            ESPACE ORGANISATEUR
          </div>

          <h1 className="text-3xl font-extrabold text-[#142B4A] sm:text-4xl">
            {event.title || "Détails de la manifestation"}
          </h1>

          <p className="mt-3 text-sm leading-7 text-gray-500">
            Consultez les informations de votre manifestation et préparez
            l'annonce de l'appel à communications.
          </p>
        </div>

        {/* Informations générales */}
        <section className="mb-8 rounded-2xl border border-gray-100 bg-white p-6 shadow-sm sm:p-8">
          <h2 className="mb-6 text-xl font-bold text-[#142B4A]">
            Informations générales
          </h2>

          <div className="grid gap-6 sm:grid-cols-2">
            <InfoItem label="Type" value={event.type} />
            <InfoItem label="Organisateur" value={event.organizer} />
            <InfoItem label="Date de début" value={event.startDate} />
            <InfoItem label="Date de fin" value={event.endDate} />
            <InfoItem label="Lieu" value={event.location} />
            <InfoItem
              label="Budget prévisionnel"
              value={
                event.estimatedBudget != null
                  ? `${event.estimatedBudget} DZD`
                  : "Non renseigné"
              }
            />
          </div>

          <div className="mt-6 border-t border-gray-100 pt-6">
            <p className="mb-2 text-sm font-semibold text-[#142B4A]">
              Objectifs scientifiques
            </p>
            <p className="whitespace-pre-line text-sm leading-7 text-gray-500">
              {event.objectives || "Non renseignés"}
            </p>
          </div>
        </section>

        {/* CO-01 */}
        <form onSubmit={handleSave} className="flex flex-col gap-8">

          <section className="rounded-2xl border border-gray-100 bg-white p-6 shadow-sm sm:p-8">

            <div className="mb-8 flex items-start gap-4 border-b border-gray-100 pb-6">
              <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-blue-50 font-bold text-[#2864A6]">
                01
              </div>

              <div>
                <h2 className="text-xl font-bold text-[#142B4A]">
                  CO-01 — Appel à communications
                </h2>

                <p className="mt-2 text-sm leading-6 text-gray-500">
                  Préparez l'annonce destinée aux chercheurs et aux participants.
                </p>
              </div>
            </div>

            <div className="space-y-7">

              {/* Thèmes */}
              <div>
                <label className={labelClass}>
                  Thèmes scientifiques *
                </label>

                <textarea
                  name="themes"
                  rows={5}
                  value={form.themes}
                  onChange={handleChange}
                  placeholder={
                    "Exemple :\nIntelligence artificielle\nCybersécurité\nRéseaux informatiques"
                  }
                  className={`${inputClass} resize-y leading-7`}
                />

                <p className="mt-2 text-xs text-gray-400">
                  Saisissez un thème par ligne.
                </p>
              </div>

              {/* Dates clés */}
              <div>
                <h3 className="mb-5 text-base font-bold text-[#142B4A]">
                  Dates clés
                </h3>

                <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">

                  <div>
                    <label className={labelClass}>
                      Ouverture des soumissions *
                    </label>
                    <input
                      type="date"
                      name="openingDate"
                      value={form.openingDate}
                      onChange={handleChange}
                      className={inputClass}
                    />
                  </div>

                  <div>
                    <label className={labelClass}>
                      Date limite de soumission *
                    </label>
                    <input
                      type="date"
                      name="submissionDeadline"
                      min={form.openingDate || undefined}
                      value={form.submissionDeadline}
                      onChange={handleChange}
                      className={inputClass}
                    />
                  </div>

                  <div>
                    <label className={labelClass}>
                      Notification des résultats
                    </label>
                    <input
                      type="date"
                      name="notificationDate"
                      min={form.submissionDeadline || undefined}
                      value={form.notificationDate}
                      onChange={handleChange}
                      className={inputClass}
                    />
                  </div>

                </div>
              </div>

              {/* Format de soumission */}
              <div>
                <h3 className="mb-5 text-base font-bold text-[#142B4A]">
                  Format de soumission
                </h3>

                <div className="grid gap-5 sm:grid-cols-2">

                  <div>
                    <label className={labelClass}>
                      Format du fichier
                    </label>

                    <select
                      name="fileType"
                      value={form.fileType}
                      onChange={handleChange}
                      className={inputClass}
                    >
                      <option value="PDF">PDF</option>
                    </select>
                  </div>

                  <div>
                    <label className={labelClass}>
                      Taille maximale (MB)
                    </label>

                    <input
                      type="number"
                      min="1"
                      name="maxFileSizeMB"
                      value={form.maxFileSizeMB}
                      onChange={handleChange}
                      className={inputClass}
                    />
                  </div>

                  <div>
                    <label className={labelClass}>
                      Nombre minimum de pages
                    </label>

                    <input
                      type="number"
                      min="1"
                      name="minPages"
                      value={form.minPages}
                      onChange={handleChange}
                      className={inputClass}
                    />
                  </div>

                  <div>
                    <label className={labelClass}>
                      Nombre maximum de pages
                    </label>

                    <input
                      type="number"
                      min="1"
                      name="maxPages"
                      value={form.maxPages}
                      onChange={handleChange}
                      className={inputClass}
                    />
                  </div>

                </div>
              </div>

              {/* Instructions */}
              <div>
                <label className={labelClass}>
                  Instructions aux auteurs
                </label>

                <textarea
                  name="instructions"
                  rows={5}
                  value={form.instructions}
                  onChange={handleChange}
                  placeholder="Précisez les consignes de rédaction et de soumission..."
                  className={`${inputClass} resize-y leading-7`}
                />
              </div>

            </div>
          </section>

          {/* Actions CO-01 */}
          <section className="rounded-2xl border border-[#DCE8F5] bg-[#F0F5FB] p-6 sm:p-8">

            <div>
              <h3 className="font-bold text-[#142B4A]">
                Enregistrement de l'annonce
              </h3>

              <p className="mt-2 text-sm leading-6 text-gray-500">
                Enregistrez les informations de l'appel à communications.
                Elles seront conservées dans la base de données.
              </p>
            </div>

            {message && (
              <div className="mt-5 rounded-xl border border-blue-100 bg-white px-5 py-3 text-sm text-[#2864A6]">
                {message}
              </div>
            )}

            <div className="mt-6 flex flex-wrap gap-3">
              <button
                type="submit"
                disabled={saving}
                className="rounded-xl bg-[#2864A6] px-6 py-3.5 text-sm font-bold text-white transition hover:bg-[#1e4f86] disabled:cursor-not-allowed disabled:opacity-60"
              >
                {saving ? "Enregistrement..." : "Enregistrer l'annonce"}
              </button>

              <button
                type="button"
                onClick={() => router.back()}
                className="rounded-xl border border-gray-200 bg-white px-6 py-3.5 text-sm font-bold text-[#142B4A] transition hover:bg-gray-50"
              >
                Retour
              </button>
            </div>
          </section>
        </form>

        {/* CO-02 à CO-04 */}
        <section className="mt-8 rounded-2xl border border-gray-100 bg-white p-6 shadow-sm sm:p-8">
          <h2 className="mb-5 text-xl font-bold text-[#142B4A]">
            Autres étapes
          </h2>

          <div className="grid gap-4 sm:grid-cols-3">
            <ModuleCard
              number="CO-02"
              title="Soumission des articles"
              description="Gestion des articles soumis par les auteurs."
            />
            <ModuleCard
              number="CO-03"
              title="Évaluation"
              description="Suivi de l'évaluation des communications."
            />
            <ModuleCard
              number="CO-04"
              title="Décision"
              description="Suivi des décisions et notifications."
            />
          </div>
        </section>

        {/* Register */}
        <section className="mt-8 flex flex-col items-start justify-between gap-5 rounded-2xl bg-[#142B4A] p-7 sm:flex-row sm:items-center sm:p-9">
          <div>
            <h2 className="text-xl font-bold text-white">
              Inscription à la manifestation
            </h2>

            <p className="mt-2 max-w-xl text-sm leading-6 text-blue-100">
              Accédez à la page d'inscription des personnes souhaitant
              participer et assister à cet événement.
            </p>
          </div>

          <button
            type="button"
            onClick={handleRegister}
            className="shrink-0 rounded-xl bg-white px-8 py-3.5 text-sm font-bold text-[#2864A6] transition hover:bg-blue-50"
          >
           Dashboard
          </button>
        </section>

        <footer className="py-10 text-center text-xs text-gray-400">
          © {new Date().getFullYear()} ANNOVA
        </footer>
      </div>
    </main>
  );
}

function InfoItem({ label, value }) {
  return (
    <div>
      <p className="mb-2 text-xs font-semibold uppercase tracking-wide text-gray-400">
        {label}
      </p>
      <p className="break-words text-sm font-semibold text-[#142B4A]">
        {value || "Non renseigné"}
      </p>
    </div>
  );
}

function ModuleCard({ number, title, description }) {
  return (
    <div className="rounded-xl border border-gray-100 bg-[#FAFBFD] p-5">
      <p className="text-xs font-bold text-[#2864A6]">{number}</p>
      <h3 className="mt-3 text-sm font-bold text-[#142B4A]">{title}</h3>
      <p className="mt-2 text-xs leading-6 text-gray-500">{description}</p>
    </div>
  );
}
