
"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { onAuthStateChanged } from "firebase/auth";

import {
  collection,
  doc,
  getDoc,
  setDoc,
  serverTimestamp,
} from "firebase/firestore";

import { auth, db } from "@/lib/firebase";

// Informations initiales
const initialForm = {
  type: "",
  title: "",
  organizer: "",
  startDate: "",
  endDate: "",
  location: "",
  objectives: "",
  estimatedBudget: "",
};

// Types de manifestations
const eventTypes = [
  "Conférence nationale",
  "Conférence internationale",
  "Journée d'étude",
  "Workshop",
  "Séminaire",
];

export default function CreationManifestation() {
  const router = useRouter();

  const [form, setForm] = useState(initialForm);
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [saveMessage, setSaveMessage] = useState("");
  const [errors, setErrors] = useState({});

  const draftRef = useRef(null);
  const saveTimeout = useRef(null);
  const readyToSave = useRef(false);

  // Authentification et chargement du profil
  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (currentUser) => {
      if (!currentUser) {
        router.push("/auth");
        setLoading(false);
        return;
      }

      setUser(currentUser);

      try {
        const userDoc = await getDoc(doc(db, "users", currentUser.uid));
        const userData = userDoc.exists() ? userDoc.data() : {};

        setForm((previous) => ({
          ...previous,
          organizer:
            userData.fullName ||
            currentUser.displayName ||
            currentUser.email ||
            "",
        }));
      } catch (error) {
        console.error("Erreur de chargement du profil :", error);
      } finally {
        readyToSave.current = true;
        setLoading(false);
      }
    });

    return () => {
      unsubscribe();
      clearTimeout(saveTimeout.current);
    };
  }, [router]);

  // Validation du formulaire
  const validateForm = (data) => {
    const newErrors = {};

    if (!data.type) {
      newErrors.type =
        "Veuillez sélectionner un type de manifestation.";
    }

    if (!data.title.trim()) {
      newErrors.title = "Le titre est obligatoire.";
    } else if (data.title.trim().length < 5) {
      newErrors.title =
        "Le titre doit contenir au moins 5 caractères.";
    }

    if (!data.organizer.trim()) {
      newErrors.organizer =
        "Le nom de l'organisateur est obligatoire.";
    }

    if (!data.startDate) {
      newErrors.startDate =
        "La date de début est obligatoire.";
    }

    if (!data.endDate) {
      newErrors.endDate =
        "La date de fin est obligatoire.";
    } else if (
      data.startDate &&
      data.endDate < data.startDate
    ) {
      newErrors.endDate =
        "La date de fin doit être après la date de début.";
    }

    if (!data.location.trim()) {
      newErrors.location = "Le lieu est obligatoire.";
    }

    if (!data.objectives.trim()) {
      newErrors.objectives =
        "Veuillez préciser les objectifs scientifiques.";
    }

    if (
      data.estimatedBudget !== "" &&
      (!Number.isFinite(Number(data.estimatedBudget)) ||
        Number(data.estimatedBudget) < 0)
    ) {
      newErrors.estimatedBudget =
        "Veuillez saisir un budget valide.";
    }

    return newErrors;
  };

  // Modification des champs
  const handleChange = (e) => {
    const { name, value } = e.target;

    setForm((previous) => ({
      ...previous,
      [name]: value,
    }));

    setErrors((previous) => ({
      ...previous,
      [name]: "",
    }));

    setSaveMessage("");
  };

  // Sauvegarde du brouillon dans Firestore
  const saveDraft = useCallback(
    async (data) => {
      if (!user) return;

      try {
        setSaving(true);
        setSaveMessage("");

        const isNewDraft = !draftRef.current;

        if (isNewDraft) {
          draftRef.current = doc(collection(db, "events"));
        }

        const draftData = {
          ...data,
          estimatedBudget:
            data.estimatedBudget === ""
              ? null
              : Number(data.estimatedBudget),
          createdBy: user.uid,
          organizerEmail: user.email || "",
          status: "draft",
          updatedAt: serverTimestamp(),
        };

        if (isNewDraft) {
          draftData.createdAt = serverTimestamp();
        }

        await setDoc(
          draftRef.current,
          draftData,
          { merge: true }
        );

        setSaveMessage(
          "Brouillon enregistré automatiquement."
        );
      } catch (error) {
        console.error("Erreur de sauvegarde :", error);

        setSaveMessage(
          "Erreur lors de la sauvegarde. Veuillez réessayer."
        );
      } finally {
        setSaving(false);
      }
    },
    [user]
  );

  // Sauvegarde automatique après modification
  useEffect(() => {
    if (!user || loading || !readyToSave.current) return;

    clearTimeout(saveTimeout.current);

    saveTimeout.current = setTimeout(() => {
      saveDraft(form);
    }, 1200);

    return () => clearTimeout(saveTimeout.current);
  }, [form, user, loading, saveDraft]);

  // Validation et enregistrement manuel
  const handleSubmit = async (e) => {
    e.preventDefault();

    const validationErrors = validateForm(form);
    setErrors(validationErrors);

    if (Object.keys(validationErrors).length > 0) {
      setSaveMessage(
        "Veuillez corriger les champs obligatoires."
      );
      return;
    }

    clearTimeout(saveTimeout.current);
    await saveDraft(form);
  };

  // Écran de chargement
  if (loading) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-[#F5F7FA]">
        <p className="font-semibold text-[#142B4A]">
          Chargement de votre espace...
        </p>
      </main>
    );
  }

  // Styles communs
  const inputClass =
    "block w-full min-w-0 rounded-xl border border-gray-200 bg-[#FAFBFD] px-4 py-3.5 text-sm text-[#142B4A] outline-none transition-all duration-200 placeholder:text-gray-400 hover:border-gray-300 focus:border-[#2864A6] focus:bg-white focus:ring-4 focus:ring-blue-50";

  const labelClass =
    "mb-3 block text-sm font-semibold text-[#142B4A]";

  const errorClass =
    "mt-2.5 text-xs font-medium text-red-500";

  // Espacement intérieur des cartes
  const sectionClass =
    "w-full rounded-2xl border border-gray-100 bg-white p-8 shadow-sm sm:p-10 lg:p-14";

  // Espacement entre le titre et les champs
  const sectionHeaderClass =
    "mb-10 flex items-start gap-5 border-b border-gray-100 pb-8";

  // Espacement horizontal et vertical entre les champs
  const gridClass =
    "grid w-full grid-cols-1 gap-x-12 gap-y-9 md:grid-cols-2";

  return (
    <main className="min-h-screen w-full overflow-x-hidden bg-[#F5F7FA]">

      {/* Header */}
      <header className="w-full border-b border-gray-100 bg-white">
        <div className="mx-auto flex w-full max-w-[1400px] items-center justify-between px-5 py-5 sm:px-8 lg:px-12">

          <a
            href="/"
            className="text-2xl font-extrabold tracking-tight text-[#142B4A]"
          >
            ANNOVA<span className="text-[#18A999]">.</span>
          </a>

          <button
            type="button"
            onClick={() => router.back()}
            className="rounded-xl border border-gray-200 px-5 py-2.5 text-sm font-semibold text-[#142B4A] transition hover:border-[#2864A6] hover:bg-blue-50"
          >
            ← Retour
          </button>

        </div>
      </header>

      {/* Contenu principal centré */}
      <div className="mx-auto flex w-full justify-center px-4 py-10 sm:px-8 md:py-14 lg:px-12">

        <div className="w-full max-w-[1200px]">

          {/* Introduction */}
          <div className="mb-11">

            <div className="mb-5 inline-flex items-center gap-2 rounded-full bg-[#EAF1FA] px-4 py-2 text-xs font-bold tracking-wide text-[#2864A6]">
              <span className="h-2 w-2 rounded-full bg-[#18A999]" />
              MODULE M1
            </div>

            <h1 className="text-3xl font-extrabold leading-tight text-[#142B4A] sm:text-4xl">
              Création d'une manifestation
            </h1>

            <p className="mt-4 max-w-2xl text-sm leading-7 text-gray-500">
              Remplissez les informations nécessaires pour proposer
              une nouvelle manifestation scientifique. Votre
              progression est sauvegardée automatiquement.
            </p>

          </div>

          {/* Formulaire */}
          <form
            onSubmit={handleSubmit}
            className="flex w-full flex-col gap-8"
          >

            {/* SECTION 01 */}
            <section className={sectionClass}>

              <div className={sectionHeaderClass}>

                <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-blue-50 text-lg font-bold text-[#2864A6]">
                  01
                </div>

                <div className="min-w-0 pt-1">
                  <h2 className="text-lg font-bold text-[#142B4A]">
                    Informations générales
                  </h2>

                  <p className="mt-2 text-sm leading-6 text-gray-500">
                    Présentez votre manifestation scientifique.
                  </p>
                </div>

              </div>

              <div className={gridClass}>

                {/* Type */}
                <div className="min-w-0">
                  <label className={labelClass}>
                    Type de manifestation{" "}
                    <span className="text-red-500">*</span>
                  </label>

                  <select
                    name="type"
                    value={form.type}
                    onChange={handleChange}
                    className={inputClass}
                  >
                    <option value="">
                      Sélectionner un type
                    </option>

                    {eventTypes.map((type) => (
                      <option key={type} value={type}>
                        {type}
                      </option>
                    ))}
                  </select>

                  {errors.type && (
                    <p className={errorClass}>{errors.type}</p>
                  )}
                </div>

                {/* Titre */}
                <div className="min-w-0">
                  <label className={labelClass}>
                    Titre de la manifestation{" "}
                    <span className="text-red-500">*</span>
                  </label>

                  <input
                    type="text"
                    name="title"
                    value={form.title}
                    onChange={handleChange}
                    placeholder="Ex : Conférence internationale sur l'IA"
                    className={inputClass}
                  />

                  {errors.title && (
                    <p className={errorClass}>{errors.title}</p>
                  )}
                </div>

                {/* Organisateur */}
                <div className="min-w-0 md:col-span-2">
                  <label className={labelClass}>
                    Organisateur{" "}
                    <span className="text-red-500">*</span>
                  </label>

                  <input
                    type="text"
                    name="organizer"
                    value={form.organizer}
                    onChange={handleChange}
                    placeholder="Nom complet de l'organisateur"
                    className={inputClass}
                  />

                  {errors.organizer && (
                    <p className={errorClass}>
                      {errors.organizer}
                    </p>
                  )}
                </div>

              </div>
            </section>

            {/* SECTION 02 */}
            <section className={sectionClass}>

              <div className={sectionHeaderClass}>

                <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-blue-50 text-lg font-bold text-[#2864A6]">
                  02
                </div>

                <div className="min-w-0 pt-1">
                  <h2 className="text-lg font-bold text-[#142B4A]">
                    Dates et localisation
                  </h2>

                  <p className="mt-2 text-sm leading-6 text-gray-500">
                    Définissez la période et le lieu de l'événement.
                  </p>
                </div>

              </div>

              <div className={gridClass}>

                {/* Date de début */}
                <div className="min-w-0">
                  <label className={labelClass}>
                    Date de début{" "}
                    <span className="text-red-500">*</span>
                  </label>

                  <input
                    type="date"
                    name="startDate"
                    value={form.startDate}
                    onChange={handleChange}
                    className={inputClass}
                  />

                  {errors.startDate && (
                    <p className={errorClass}>
                      {errors.startDate}
                    </p>
                  )}
                </div>

                {/* Date de fin */}
                <div className="min-w-0">
                  <label className={labelClass}>
                    Date de fin{" "}
                    <span className="text-red-500">*</span>
                  </label>

                  <input
                    type="date"
                    name="endDate"
                    min={form.startDate || undefined}
                    value={form.endDate}
                    onChange={handleChange}
                    className={inputClass}
                  />

                  {errors.endDate && (
                    <p className={errorClass}>
                      {errors.endDate}
                    </p>
                  )}
                </div>

                {/* Lieu */}
                <div className="min-w-0 md:col-span-2">
                  <label className={labelClass}>
                    Lieu de la manifestation{" "}
                    <span className="text-red-500">*</span>
                  </label>

                  <input
                    type="text"
                    name="location"
                    value={form.location}
                    onChange={handleChange}
                    placeholder="Université, faculté, ville..."
                    className={inputClass}
                  />

                  {errors.location && (
                    <p className={errorClass}>
                      {errors.location}
                    </p>
                  )}
                </div>

              </div>
            </section>

            {/* SECTION 03 */}
            <section className={sectionClass}>

              <div className={sectionHeaderClass}>

                <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-blue-50 text-lg font-bold text-[#2864A6]">
                  03
                </div>

                <div className="min-w-0 pt-1">
                  <h2 className="text-lg font-bold text-[#142B4A]">
                    Objectifs et budget
                  </h2>

                  <p className="mt-2 text-sm leading-6 text-gray-500">
                    Décrivez les objectifs scientifiques et les
                    ressources prévues.
                  </p>
                </div>

              </div>

              <div className="flex w-full flex-col gap-10">

                {/* Objectifs */}
                <div className="min-w-0">
                  <label className={labelClass}>
                    Objectifs scientifiques{" "}
                    <span className="text-red-500">*</span>
                  </label>

                  <textarea
                    name="objectives"
                    value={form.objectives}
                    onChange={handleChange}
                    rows={6}
                    placeholder="Décrivez les objectifs scientifiques de la manifestation..."
                    className={`${inputClass} min-h-40 resize-y leading-7`}
                  />

                  {errors.objectives && (
                    <p className={errorClass}>
                      {errors.objectives}
                    </p>
                  )}
                </div>

                {/* Budget */}
                <div className="w-full max-w-md">
                  <label className={labelClass}>
                    Budget prévisionnel
                  </label>

                  <div className="relative">
                    <input
                      type="number"
                      name="estimatedBudget"
                      min="0"
                      step="0.01"
                      value={form.estimatedBudget}
                      onChange={handleChange}
                      placeholder="Ex : 250000"
                      className={`${inputClass} pr-16`}
                    />

                    <span className="absolute right-4 top-1/2 -translate-y-1/2 text-xs font-semibold text-gray-400">
                      DZD
                    </span>
                  </div>

                  {errors.estimatedBudget && (
                    <p className={errorClass}>
                      {errors.estimatedBudget}
                    </p>
                  )}
                </div>

              </div>
            </section>

            {/* SAUVEGARDE */}
            <section className="w-full rounded-2xl border border-[#DCE8F5] bg-[#F0F5FB] p-8 sm:p-10 lg:p-12">

              <div className="flex flex-col gap-6 sm:flex-row sm:items-center sm:justify-between">

                <div className="flex min-w-0 items-start gap-4">

                  <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-white text-[#18A999] shadow-sm">
                    ✓
                  </div>

                  <div className="min-w-0 pt-1">
                    <h3 className="text-sm font-bold text-[#142B4A]">
                      Sauvegarde du brouillon
                    </h3>

                    <p className="mt-2 max-w-md text-xs leading-6 text-gray-500">
                      {saving
                        ? "Enregistrement en cours..."
                        : saveMessage ||
                          "Vos modifications sont sauvegardées automatiquement."}
                    </p>
                  </div>

                </div>

                <button
                  type="submit"
                  disabled={saving}
                  className="w-full shrink-0 rounded-xl bg-[#2864A6] px-7 py-3.5 text-sm font-bold text-white shadow-md transition duration-200 hover:-translate-y-0.5 hover:bg-[#1D4F88] hover:shadow-lg disabled:cursor-not-allowed disabled:opacity-60 sm:w-auto"
                >
                  {saving
                    ? "Enregistrement..."
                    : "Enregistrer le brouillon"}
                </button>

              </div>
            </section>

          </form>

          {/* Footer */}
          <footer className="py-10 text-center text-xs leading-6 text-gray-400">
            © {new Date().getFullYear()} ANNOVA — Plateforme de gestion
            des manifestations scientifiques
          </footer>

        </div>
      </div>
    </main>
  );
}
