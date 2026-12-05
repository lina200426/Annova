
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

import Header from "@/components/layout/Header";
import Button from "@/components/ui/Button";

// Informations initiales
const initialForm = {
  type: "",
  scope: "",
  title: "",
  organizer: "",
  organizerEntityType: "",
  organizerEntity: "",
  format: "",
  startDate: "",
  endDate: "",
  location: "",
  objectives: "",
  estimatedBudget: "",
  budgetItems: [
    { label: "", amount: "" },
  ],
};

// Liste fixe des types selon le CDC
const eventTypes = [
  {
    value: "Conférence internationale",
    scope: "Internationale",
  },
  {
    value: "Conférence nationale",
    scope: "Nationale",
  },
  {
    value: "Colloque international",
    scope: "Internationale",
  },
  {
    value: "Colloque national",
    scope: "Nationale",
  },
  {
    value: "École thématique ou école d'été",
    scope: "",
  },
  {
    value: "Journée d'étude",
    scope: "Locale",
  },
  {
    value: "Séminaire",
    scope: "Locale",
  },
  {
    value: "Workshop ou atelier",
    scope: "Locale",
  },
  {
    value: "Journée doctorale",
    scope: "Locale",
  },
  {
    value: "Table ronde ou conférence-débat",
    scope: "Locale",
  },
];

// Entités organisatrices
const organizerEntities = [
  {
    value: "laboratoire",
    label: "Laboratoire",
  },
  {
    value: "departement",
    label: "Département",
  },
  {
    value: "faculte",
    label: "Faculté",
  },
  {
    value: "rectorat",
    label: "Rectorat",
  },
];

// Formats
const eventFormats = [
  {
    value: "presentiel",
    label: "Présentiel",
  },
  {
    value: "hybride",
    label: "Hybride",
  },
  {
    value: "en_ligne",
    label: "En ligne",
  },
];

export default function CreationManifestation() {
  const router = useRouter();

  const [form, setForm] = useState(initialForm);

  const [user, setUser] = useState(null);

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  const [saveMessage, setSaveMessage] = useState("");
  const [errors, setErrors] = useState({});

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

  // Déterminer automatiquement la portée
  const getEventScope = (type) => {
    const selectedType = eventTypes.find(
      (item) => item.value === type
    );

    return selectedType?.scope || "";
  };

  // Délai minimal selon la portée
  const getRequiredDays = (scope) => {
    if (scope === "Internationale") return 90;

    if (scope === "Nationale") return 60;

    if (scope === "Locale") return 30;

    return 0;
  };

  // Calculer le délai entre aujourd'hui et la date de début
  const getDaysUntilEvent = (startDate) => {
    if (!startDate) return 0;

    const today = new Date();

    today.setHours(0, 0, 0, 0);

    const eventDate = new Date(
      `${startDate}T00:00:00`
    );

    return Math.ceil(
      (eventDate - today) / (1000 * 60 * 60 * 24)
    );
  };

  // Déterminer automatiquement le circuit de validation
  const getValidationCircuit = (data) => {
    const { organizerEntityType, scope } = data;

    let circuit = [];

    if (organizerEntityType === "departement") {
      circuit = ["N1", "N2"];
    }

    else if (organizerEntityType === "laboratoire") {
      circuit = ["N4", "N2"];
    }

    else if (organizerEntityType === "faculte") {
      circuit = ["N2"];
    }

    else if (organizerEntityType === "rectorat") {
      circuit = ["N3"];
    }

    // Les événements nationaux et internationaux
    // passent au Rectorat après la Faculté.
    if (
      (scope === "Nationale" ||
        scope === "Internationale") &&
      organizerEntityType !== "rectorat" &&
      !circuit.includes("N3")
    ) {
      circuit.push("N3");
    }

    return circuit;
  };

  // Calculer le budget total
  const calculateTotalBudget = () => {
    return form.budgetItems.reduce((total, item) => {
      const amount = Number(item.amount);

      return total +
        (Number.isFinite(amount) ? amount : 0);
    }, 0);
  };

  // Validation du formulaire
  const validateForm = (data) => {
    const newErrors = {};

    if (!data.type) {
      newErrors.type =
        "Veuillez sélectionner un type de manifestation.";
    }

    if (!data.scope) {
      newErrors.scope =
        "Veuillez sélectionner la portée de la manifestation.";
    }

    if (!data.title.trim()) {
      newErrors.title =
        "Le titre est obligatoire.";
    } else if (data.title.trim().length < 5) {
      newErrors.title =
        "Le titre doit contenir au moins 5 caractères.";
    }

    if (!data.organizer.trim()) {
      newErrors.organizer =
        "Le nom de l'organisateur est obligatoire.";
    }

    if (!data.organizerEntityType) {
      newErrors.organizerEntityType =
        "Veuillez choisir l'entité organisatrice.";
    }

    if (!data.organizerEntity.trim()) {
      newErrors.organizerEntity =
        "Veuillez préciser le nom de l'entité.";
    }

    if (!data.format) {
      newErrors.format =
        "Veuillez choisir le format de la manifestation.";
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
      newErrors.location =
        "Le lieu est obligatoire.";
    }

    if (!data.objectives.trim()) {
      newErrors.objectives =
        "Veuillez préciser les objectifs scientifiques.";
    }

    // Vérification du délai minimal RG-14
    if (data.startDate && data.scope) {
      const requiredDays = getRequiredDays(data.scope);

      const remainingDays = getDaysUntilEvent(
        data.startDate
      );

      if (remainingDays < requiredDays) {
        newErrors.startDate =
          `Le dépôt doit être effectué au moins ${requiredDays} jours avant une manifestation ${data.scope.toLowerCase()}. Il reste actuellement ${remainingDays} jours.`;
      }
    }

    // Vérification du budget par poste
    data.budgetItems.forEach((item, index) => {
      if (
        item.label.trim() &&
        item.amount === ""
      ) {
        newErrors[`budget-${index}`] =
          "Veuillez saisir le montant de ce poste.";
      }

      if (
        item.amount !== "" &&
        (!Number.isFinite(Number(item.amount)) ||
          Number(item.amount) < 0)
      ) {
        newErrors[`budget-${index}`] =
          "Veuillez saisir un montant valide.";
      }

      if (
        item.amount !== "" &&
        !item.label.trim()
      ) {
        newErrors[`budget-${index}`] =
          "Veuillez préciser le poste budgétaire.";
      }
    });

    return newErrors;
  };

  // Modification des champs
  const handleChange = (e) => {
    const { name, value } = e.target;

    setForm((previous) => {
      const updated = {
        ...previous,
        [name]: value,
      };

      // Portée automatique selon le type
      if (name === "type") {
        updated.scope = getEventScope(value);
      }

      return updated;
    });

    setErrors((previous) => ({
      ...previous,
      [name]: "",
      ...(name === "type" ? { scope: "" } : {}),
    }));

    setSaveMessage("");
  };

  // Modification de la portée
  const handleScopeChange = (e) => {
    setForm((previous) => ({
      ...previous,
      scope: e.target.value,
    }));

    setErrors((previous) => ({
      ...previous,
      scope: "",
      startDate: "",
    }));

    setSaveMessage("");
  };

  // Modification des postes budgétaires
  const handleBudgetChange = (index, field, value) => {
    setForm((previous) => {
      const updatedItems = [...previous.budgetItems];

      updatedItems[index] = {
        ...updatedItems[index],
        [field]: value,
      };

      return {
        ...previous,
        budgetItems: updatedItems,
      };
    });

    setErrors((previous) => ({
      ...previous,
      [`budget-${index}`]: "",
    }));

    setSaveMessage("");
  };

  // Ajouter un poste budgétaire
  const addBudgetItem = () => {
    setForm((previous) => ({
      ...previous,
      budgetItems: [
        ...previous.budgetItems,
        { label: "", amount: "" },
      ],
    }));
  };

  // Supprimer un poste budgétaire
  const removeBudgetItem = (index) => {
    setForm((previous) => ({
      ...previous,
      budgetItems: previous.budgetItems.filter(
        (_, i) => i !== index
      ),
    }));

    setErrors({});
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

      const currentEventRef = eventId
        ? doc(db, "events", eventId)
        : doc(collection(db, "events"));

      const validationCircuit =
        getValidationCircuit(form);

      const totalBudget = calculateTotalBudget();

      const cleanBudgetItems = form.budgetItems
        .filter(
          (item) =>
            item.label.trim() !== "" &&
            item.amount !== ""
        )
        .map((item) => ({
          label: item.label.trim(),
          amount: Number(item.amount),
        }));

      const eventData = {
        ...form,

        // Informations de portée et d'organisation
        scope: form.scope,

        organizerEntityType:
          form.organizerEntityType,

        organizerEntity:
          form.organizerEntity.trim(),

        format: form.format,

        // Budget détaillé
        budgetItems: cleanBudgetItems,

        estimatedBudget: totalBudget,

        // Circuit de validation
        validationCircuit: validationCircuit,

        currentValidationLevel:
          validationCircuit[0] || "",

        // Informations du propriétaire
        createdBy: user.uid,

        organizerEmail: user.email || "",

        status: status,

        updatedAt: serverTimestamp(),
      };

      // Création initiale
      if (!eventId) {
        eventData.createdAt = serverTimestamp();
      }

      // Envoi de la demande
      if (status !== "draft") {
        eventData.submittedAt = serverTimestamp();
      }

      await setDoc(
        currentEventRef,
        eventData,
        { merge: true }
      );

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

    const circuit = getValidationCircuit(form);

    if (circuit.length === 0) {
      setSaveMessage(
        "Impossible de déterminer le circuit de validation."
      );

      return;
    }

    const firstLevel = circuit[0];

    const initialStatus = {
      N1: "pending_n1",
      N2: "pending_n2",
      N3: "pending_n3",
      N4: "pending_n4",
    };

    const success = await saveEvent(
      initialStatus[firstLevel]
    );

    if (success) {
      const levelLabels = {
        N1: "Chef de département (N1)",
        N2: "Doyen (N2)",
        N3: "Rectorat (N3)",
        N4: "Directeur de laboratoire (N4)",
      };

      setSaveMessage(
        `Votre demande a été envoyée à ${levelLabels[firstLevel]} pour validation.`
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

                    {eventTypes.map((item) => (
                      <option
                        key={item.value}
                        value={item.value}
                      >
                        {item.value}
                      </option>
                    ))}
                  </select>

                  {errors.type && (
                    <p className={errorClass}>
                      {errors.type}
                    </p>
                  )}
                </div>

                {/* Portée */}
                <div className="min-w-0">
                  <label className={labelClass}>
                    Portée de la manifestation{" "}
                    <span className="text-red-500">*</span>
                  </label>

                  <select
                    value={form.scope}
                    onChange={handleScopeChange}
                    disabled={
                      form.type !==
                      "École thématique ou école d'été"
                    }
                    className={inputClass}
                  >
                    <option value="">
                      {form.type
                        ? "Sélectionner la portée"
                        : "Choisir d'abord le type"}
                    </option>

                    <option value="Locale">
                      Locale
                    </option>

                    <option value="Nationale">
                      Nationale
                    </option>

                    <option value="Internationale">
                      Internationale
                    </option>
                  </select>

                  {errors.scope && (
                    <p className={errorClass}>
                      {errors.scope}
                    </p>
                  )}

                  {form.scope && (
                    <p className="mt-2 text-xs text-gray-500">
                      Délai minimal de dépôt :{" "}
                      <strong>
                        {getRequiredDays(form.scope)} jours
                      </strong>
                    </p>
                  )}
                </div>

                {/* Titre */}
                <div className="min-w-0 md:col-span-2">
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

            {/* SECTION 02 — ORGANISATION */}
            <section className={sectionClass}>

              <div className={sectionHeaderClass}>

                <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-blue-50 text-lg font-bold text-[#2864A6]">
                  02
                </div>

                <div className="min-w-0 pt-1">
                  <h2 className="text-lg font-bold text-[#142B4A]">
                    Entité organisatrice et format
                  </h2>

                  <p className="mt-2 text-sm leading-6 text-gray-500">
                    Précisez l'entité responsable et le mode
                    d'organisation de la manifestation.
                  </p>
                </div>

              </div>

              <div className={gridClass}>

                {/* Entité */}
                <div className="min-w-0">
                  <label className={labelClass}>
                    Type d'entité organisatrice{" "}
                    <span className="text-red-500">*</span>
                  </label>

                  <select
                    name="organizerEntityType"
                    value={form.organizerEntityType}
                    onChange={handleChange}
                    className={inputClass}
                  >
                    <option value="">
                      Choisir une entité
                    </option>

                    {organizerEntities.map((entity) => (
                      <option
                        key={entity.value}
                        value={entity.value}
                      >
                        {entity.label}
                      </option>
                    ))}
                  </select>

                  {errors.organizerEntityType && (
                    <p className={errorClass}>
                      {errors.organizerEntityType}
                    </p>
                  )}
                </div>

                {/* Nom de l'entité */}
                <div className="min-w-0">
                  <label className={labelClass}>
                    Nom de l'entité organisatrice{" "}
                    <span className="text-red-500">*</span>
                  </label>

                  <input
                    type="text"
                    name="organizerEntity"
                    value={form.organizerEntity}
                    onChange={handleChange}
                    placeholder="Ex : Faculté des sciences"
                    className={inputClass}
                  />

                  {errors.organizerEntity && (
                    <p className={errorClass}>
                      {errors.organizerEntity}
                    </p>
                  )}
                </div>

                {/* Format */}
                <div className="min-w-0 md:col-span-2">
                  <label className={labelClass}>
                    Format de la manifestation{" "}
                    <span className="text-red-500">*</span>
                  </label>

                  <select
                    name="format"
                    value={form.format}
                    onChange={handleChange}
                    className={inputClass}
                  >
                    <option value="">
                      Choisir le format
                    </option>

                    {eventFormats.map((item) => (
                      <option
                        key={item.value}
                        value={item.value}
                      >
                        {item.label}
                      </option>
                    ))}
                  </select>

                  {errors.format && (
                    <p className={errorClass}>
                      {errors.format}
                    </p>
                  )}
                </div>

              </div>

              {/* Circuit automatique */}
              {form.organizerEntityType &&
                form.scope && (
                  <div className="mt-8 rounded-xl border border-[#DCE8F5] bg-[#F5F8FC] p-5">

                    <h3 className="text-sm font-bold text-[#142B4A]">
                      Circuit de validation prévu
                    </h3>

                    <div className="mt-4 flex flex-wrap items-center gap-2">

                      {getValidationCircuit(form).map(
                        (level, index) => {
                          const labels = {
                            N1: "Chef de département",
                            N2: "Doyen",
                            N3: "Rectorat",
                            N4: "Directeur de laboratoire",
                          };

                          return (
                            <div
                              key={level}
                              className="flex items-center gap-2"
                            >
                              <span className="rounded-lg bg-white px-3 py-2 text-xs font-semibold text-[#2864A6] shadow-sm">
                                {labels[level]}
                              </span>

                              {index <
                                getValidationCircuit(form).length - 1 && (
                                <span className="text-gray-400">
                                  →
                                </span>
                              )}
                            </div>
                          );
                        }
                      )}

                    </div>
                  </div>
                )}

            </section>

            {/* SECTION 03 — DATES */}
            <section className={sectionClass}>

              <div className={sectionHeaderClass}>

                <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-blue-50 text-lg font-bold text-[#2864A6]">
                  03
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

                {/* Date début */}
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

                {/* Date fin */}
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

              <div className="mt-8 rounded-xl border border-blue-100 bg-blue-50/60 p-5">
                <p className="text-sm font-semibold text-[#2864A6]">
                  Rappel du délai minimal de dépôt
                </p>

                <p className="mt-2 text-xs leading-6 text-gray-600">
                  Locale : 30 jours — Nationale : 60 jours —
                  Internationale : 90 jours.
                  Le contrôle est effectué lors de l'envoi
                  de la demande.
                </p>
              </div>

            </section>

            {/* SECTION 04 — OBJECTIFS ET BUDGET */}
            <section className={sectionClass}>

              <div className={sectionHeaderClass}>

                <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-blue-50 text-lg font-bold text-[#2864A6]">
                  04
                </div>

                <div className="min-w-0 pt-1">
                  <h2 className="text-lg font-bold text-[#142B4A]">
                    Objectifs et budget
                  </h2>

                  <p className="mt-2 text-sm leading-6 text-gray-500">
                    Décrivez les objectifs scientifiques et
                    détaillez les ressources prévues.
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

                {/* Budget par poste */}
                <div className="w-full">

                  <div className="mb-5 flex flex-col justify-between gap-4 sm:flex-row sm:items-center">

                    <div>
                      <label className="block text-sm font-semibold text-[#142B4A]">
                        Budget prévisionnel par poste
                      </label>

                      <p className="mt-2 text-xs text-gray-500">
                        Ajoutez les différentes dépenses prévues.
                      </p>
                    </div>

                    <button
                      type="button"
                      onClick={addBudgetItem}
                      className="rounded-xl border border-[#2864A6] px-4 py-2.5 text-sm font-semibold text-[#2864A6] transition hover:bg-blue-50"
                    >
                      + Ajouter un poste
                    </button>

                  </div>

                  <div className="flex flex-col gap-4">

                    {form.budgetItems.map((item, index) => (
                      <div
                        key={index}
                        className="grid grid-cols-1 gap-4 rounded-xl border border-gray-100 bg-[#FAFBFD] p-5 md:grid-cols-[1fr_180px_auto]"
                      >

                        <div>
                          <label className="mb-2 block text-xs font-semibold text-gray-600">
                            Poste budgétaire
                          </label>

                          <input
                            type="text"
                            value={item.label}
                            onChange={(e) =>
                              handleBudgetChange(
                                index,
                                "label",
                                e.target.value
                              )
                            }
                            placeholder="Ex : Transport, hébergement, matériel..."
                            className={inputClass}
                          />
                        </div>

                        <div>
                          <label className="mb-2 block text-xs font-semibold text-gray-600">
                            Montant (DZD)
                          </label>

                          <input
                            type="number"
                            min="0"
                            step="0.01"
                            value={item.amount}
                            onChange={(e) =>
                              handleBudgetChange(
                                index,
                                "amount",
                                e.target.value
                              )
                            }
                            placeholder="0"
                            className={inputClass}
                          />
                        </div>

                        <div className="flex items-end">
                          <button
                            type="button"
                            onClick={() =>
                              removeBudgetItem(index)
                            }
                            disabled={
                              form.budgetItems.length === 1
                            }
                            className="w-full rounded-xl border border-red-100 px-4 py-3 text-sm font-semibold text-red-500 transition hover:bg-red-50 disabled:cursor-not-allowed disabled:opacity-40 md:w-auto"
                          >
                            Supprimer
                          </button>
                        </div>

                        {errors[`budget-${index}`] && (
                          <p className={errorClass}>
                            {errors[`budget-${index}`]}
                          </p>
                        )}

                      </div>
                    ))}

                  </div>

                  {/* Total */}
                  <div className="mt-6 flex flex-col justify-between gap-3 rounded-xl bg-[#EAF1FA] p-5 sm:flex-row sm:items-center">

                    <span className="text-sm font-bold text-[#142B4A]">
                      Budget prévisionnel total
                    </span>

                    <span className="text-xl font-extrabold text-[#2864A6]">
                      {calculateTotalBudget().toLocaleString("fr-FR")} DZD
                    </span>

                  </div>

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
                      pour la modifier plus tard, ou envoyez-la
                      au niveau de validation correspondant à
                      votre entité organisatrice.
                    </p>
                  </div>

                </div>

                {/* Message */}
                {saveMessage && (
                  <div className="rounded-xl border border-blue-100 bg-white px-5 py-3 text-sm text-[#2864A6]">
                    {saveMessage}
                  </div>
                )}

                {/* Boutons */}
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
