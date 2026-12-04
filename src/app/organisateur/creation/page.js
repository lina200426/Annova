
"use client";

import { useEffect, useState } from "react";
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

// Components
import Header from "@/components/layout/Header";
import Button from "@/components/ui/Button";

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

  // Référence du document Firestore
  const [eventId, setEventId] = useState(null);

  // Authentification et chargement du profil
  useEffect(() => {
    const unsubscribe = onAuthStateChanged(
      auth,
      async (currentUser) => {
        if (!currentUser) {
          router.push("/auth");
          setLoading(false);
          return;
        }

        setUser(currentUser);

        try {
          const userDoc = await getDoc(
            doc(db, "users", currentUser.uid)
          );

          const userData = userDoc.exists()
            ? userDoc.data()
            : {};

          setForm((previous) => ({
            ...previous,
            organizer:
              userData.fullName ||
              currentUser.displayName ||
              currentUser.email ||
              "",
          }));
        } catch (error) {
          console.error(
            "Erreur de chargement du profil :",
            error
          );
        } finally {
          setLoading(false);
        }
      }
    );

    return () => unsubscribe();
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

  // Fonction commune pour enregistrer dans Firestore
  const saveEvent = async (status) => {
    if (!user) {
      setSaveMessage(
        "Vous devez être connecté pour continuer."
      );
      return false;
    }

    try {
      setSaving(true);
      setSaveMessage("");

      // Créer un document uniquement la première fois
      const currentEventRef = eventId
        ? doc(db, "events", eventId)
        : doc(collection(db, "events"));

      const eventData = {
        ...form,

        estimatedBudget:
          form.estimatedBudget === ""
            ? null
            : Number(form.estimatedBudget),

        createdBy: user.uid,
        organizerEmail: user.email || "",

        status: status,
        updatedAt: serverTimestamp(),
      };

      // Ajouter la date de création uniquement au premier enregistrement
      if (!eventId) {
        eventData.createdAt = serverTimestamp();
      }

      // Ajouter la date d'envoi lors de la demande
      if (status === "pending_n2") {
        eventData.submittedAt = serverTimestamp();
      }

      await setDoc(
        currentEventRef,
        eventData,
        { merge: true }
      );

      // Conserver le même ID pour les prochains enregistrements
      if (!eventId) {
        setEventId(currentEventRef.id);
      }

      return true;

    } catch (error) {
      console.error(
        "Erreur d'enregistrement :",
        error
      );

      setSaveMessage(
        "Une erreur est survenue. Veuillez réessayer."
      );

      return false;

    } finally {
      setSaving(false);
    }
  };

  // Bouton : Enregistrer le brouillon
  const handleSaveDraft = async () => {
    const success = await saveEvent("draft");

    if (success) {
      setSaveMessage(
        "Votre brouillon a été enregistré avec succès."
      );
    }
  };

  // Bouton : Envoyer la demande
  const handleSendRequest = async (e) => {
    e.preventDefault();

    const validationErrors = validateForm(form);

    setErrors(validationErrors);

    if (Object.keys(validationErrors).length > 0) {
      setSaveMessage(
        "Veuillez corriger les champs obligatoires avant l'envoi."
      );

      return;
    }

    const success = await saveEvent("pending_n2");

    if (success) {
      setSaveMessage(
        "Votre demande a été envoyée au Doyen (N2) pour validation."
      );
    }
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

  const sectionClass =
    "w-full rounded-2xl border border-gray-100 bg-white p-8 shadow-sm sm:p-10 lg:p-14";

  const sectionHeaderClass =
    "mb-10 flex items-start gap-5 border-b border-gray-100 pb-8";

  const gridClass =
    "grid w-full grid-cols-1 gap-x-12 gap-y-9 md:grid-cols-2";

  return (
    <main className="min-h-screen w-full overflow-x-hidden bg-[#F5F7FA]">

      {/* Header réutilisable */}
      <Header onBack={() => router.back()} />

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
              une nouvelle manifestation scientifique.
              Vous pouvez enregistrer votre brouillon ou envoyer
              directement votre demande pour validation.
            </p>

          </div>

          {/* Formulaire */}
          <form
            onSubmit={handleSendRequest}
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
                    <p className={errorClass}>
                      {errors.type}
                    </p>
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
                    <p className={errorClass}>
                      {errors.title}
                    </p>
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

            {/* ACTIONS */}
            <section className="w-full rounded-2xl border border-[#DCE8F5] bg-[#F0F5FB] p-8 sm:p-10 lg:p-12">

              <div className="flex flex-col gap-6">

                <div className="flex min-w-0 items-start gap-4">

                  <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-white text-[#18A999] shadow-sm">
                    ✓
                  </div>

                  <div className="min-w-0 pt-1">
                    <h3 className="text-sm font-bold text-[#142B4A]">
                      Enregistrement et envoi
                    </h3>

                    <p className="mt-2 max-w-2xl text-xs leading-6 text-gray-500">
                      Enregistrez votre proposition comme brouillon
                      pour la modifier plus tard, ou envoyez-la au
                      Doyen (N2) pour validation.
                    </p>
                  </div>

                </div>

                {/* Message */}
                {saveMessage && (
                  <div className="rounded-xl border border-blue-100 bg-white px-5 py-3 text-sm text-[#2864A6]">
                    {saveMessage}
                  </div>
                )}

                {/* Deux boutons */}
                <div className="flex flex-col justify-end gap-4 sm:flex-row">

                  <Button
                    type="button"
                    variant="outline"
                    onClick={handleSaveDraft}
                    disabled={saving}
                    className="w-full sm:w-auto"
                  >
                    {saving
                      ? "Enregistrement..."
                      : "Enregistrer le brouillon"}
                  </Button>

                  <Button
                    type="submit"
                    variant="primary"
                    disabled={saving}
                    className="w-full sm:w-auto"
                  >
                    {saving
                      ? "Envoi en cours..."
                      : "Envoyer la demande"}
                  </Button>

                </div>

              </div>
            </section>

          </form>

          {/* Footer */}
          <footer className="py-10 text-center text-xs leading-6 text-gray-400">
            © {new Date().getFullYear()} UBMA NOVA — Plateforme de gestion
            des manifestations scientifiques
          </footer>

        </div>
      </div>
    </main>
  );
}
