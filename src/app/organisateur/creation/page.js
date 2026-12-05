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
import useLanguage from "@/lib/useLanguage";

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
    labelFr: "Laboratoire",
    labelEn: "Laboratory",
  },
  {
    value: "departement",
    labelFr: "Département",
    labelEn: "Department",
  },
  {
    value: "faculte",
    labelFr: "Faculté",
    labelEn: "Faculty",
  },
  {
    value: "rectorat",
    labelFr: "Rectorat",
    labelEn: "Rectorate",
  },
];

// Formats
const eventFormats = [
  {
    value: "presentiel",
    labelFr: "Présentiel",
    labelEn: "On-site",
  },
  {
    value: "hybride",
    labelFr: "Hybride",
    labelEn: "Hybrid",
  },
  {
    value: "en_ligne",
    labelFr: "En ligne",
    labelEn: "Online",
  },
];

const copy = {
  fr: {
    loading: "Chargement de votre espace...",
    mustLogin: "Vous devez être connecté pour continuer.",
    saveError: "Une erreur est survenue. Veuillez réessayer.",
    draftSaved: "Votre brouillon a été enregistré avec succès.",
    fixRequired:
      "Veuillez corriger les champs obligatoires avant l'envoi.",
    noCircuit: "Impossible de déterminer le circuit de validation.",
    sent: (level) =>
      `Votre demande a été envoyée à ${level} pour validation.`,
    module: "MODULE M1",
    pageTitle: "Création d'une manifestation",
    pageText:
      "Remplissez les informations nécessaires pour proposer une nouvelle manifestation scientifique. Vous pouvez enregistrer votre brouillon ou envoyer directement votre demande pour validation.",
    section1Title: "Informations générales",
    section1Text: "Présentez votre manifestation scientifique.",
    section2Title: "Entité organisatrice et format",
    section2Text:
      "Précisez l'entité responsable et le mode d'organisation de la manifestation.",
    section3Title: "Dates et localisation",
    section3Text: "Définissez la période et le lieu de l'événement.",
    section4Title: "Objectifs et budget",
    section4Text:
      "Décrivez les objectifs scientifiques et détaillez les ressources prévues.",
    type: "Type de manifestation",
    selectType: "Sélectionner un type",
    scope: "Portée de la manifestation",
    selectScope: "Sélectionner la portée",
    chooseTypeFirst: "Choisir d'abord le type",
    scopeLocale: "Locale",
    scopeNational: "Nationale",
    scopeInternational: "Internationale",
    minDelay: "Délai minimal de dépôt :",
    days: "jours",
    title: "Titre de la manifestation",
    titlePlaceholder: "Ex : Conférence internationale sur l'IA",
    organizer: "Organisateur",
    organizerPlaceholder: "Nom complet de l'organisateur",
    entityType: "Type d'entité organisatrice",
    chooseEntity: "Choisir une entité",
    entityName: "Nom de l'entité organisatrice",
    entityPlaceholder: "Ex : Faculté des sciences",
    format: "Format de la manifestation",
    chooseFormat: "Choisir le format",
    circuitTitle: "Circuit de validation prévu",
    levels: {
      N1: "Chef de département",
      N2: "Doyen",
      N3: "Rectorat",
      N4: "Directeur de laboratoire",
    },
    levelLong: {
      N1: "Chef de département (N1)",
      N2: "Doyen (N2)",
      N3: "Rectorat (N3)",
      N4: "Directeur de laboratoire (N4)",
    },
    startDate: "Date de début",
    endDate: "Date de fin",
    location: "Lieu de la manifestation",
    locationPlaceholder: "Université, faculté, ville...",
    delayReminder: "Rappel du délai minimal de dépôt",
    delayText:
      "Locale : 30 jours — Nationale : 60 jours — Internationale : 90 jours. Le contrôle est effectué lors de l'envoi de la demande.",
    objectives: "Objectifs scientifiques",
    objectivesPlaceholder:
      "Décrivez les objectifs scientifiques de la manifestation...",
    budgetTitle: "Budget prévisionnel par poste",
    budgetText: "Ajoutez les différentes dépenses prévues.",
    addBudget: "+ Ajouter un poste",
    budgetItem: "Poste budgétaire",
    budgetItemPlaceholder:
      "Ex : Transport, hébergement, matériel...",
    amount: "Montant (DZD)",
    remove: "Supprimer",
    total: "Budget prévisionnel total",
    saveSectionTitle: "Enregistrement et envoi",
    saveSectionText:
      "Enregistrez votre proposition comme brouillon pour la modifier plus tard, ou envoyez-la au niveau de validation correspondant à votre entité organisatrice.",
    saving: "Enregistrement...",
    sending: "Envoi en cours...",
    saveDraft: "Enregistrer le brouillon",
    sendRequest: "Envoyer la demande",
    footer: `© ${new Date().getFullYear()} UBMA NOVA — Plateforme de gestion des manifestations scientifiques`,
    errors: {
      type: "Veuillez sélectionner un type de manifestation.",
      scope: "Veuillez sélectionner la portée de la manifestation.",
      title: "Le titre est obligatoire.",
      titleShort: "Le titre doit contenir au moins 5 caractères.",
      organizer: "Le nom de l'organisateur est obligatoire.",
      entityType: "Veuillez choisir l'entité organisatrice.",
      entityName: "Veuillez préciser le nom de l'entité.",
      format: "Veuillez choisir le format de la manifestation.",
      startDate: "La date de début est obligatoire.",
      endDate: "La date de fin est obligatoire.",
      endBeforeStart:
        "La date de fin doit être après la date de début.",
      location: "Le lieu est obligatoire.",
      objectives: "Veuillez préciser les objectifs scientifiques.",
      delay: (days, scope, remaining) =>
        `Le dépôt doit être effectué au moins ${days} jours avant une manifestation ${scope.toLowerCase()}. Il reste actuellement ${remaining} jours.`,
      budgetAmount: "Veuillez saisir le montant de ce poste.",
      budgetInvalid: "Veuillez saisir un montant valide.",
      budgetLabel: "Veuillez préciser le poste budgétaire.",
    },
    typeLabels: {
      "Conférence internationale": "Conférence internationale",
      "Conférence nationale": "Conférence nationale",
      "Colloque international": "Colloque international",
      "Colloque national": "Colloque national",
      "École thématique ou école d'été":
        "École thématique ou école d'été",
      "Journée d'étude": "Journée d'étude",
      "Séminaire": "Séminaire",
      "Workshop ou atelier": "Workshop ou atelier",
      "Journée doctorale": "Journée doctorale",
      "Table ronde ou conférence-débat":
        "Table ronde ou conférence-débat",
    },
    scopeLabels: {
      Locale: "Locale",
      Nationale: "Nationale",
      Internationale: "Internationale",
    },
    locale: "fr-FR",
  },
  en: {
    loading: "Loading your workspace...",
    mustLogin: "You must be signed in to continue.",
    saveError: "Something went wrong. Please try again.",
    draftSaved: "Your draft was saved successfully.",
    fixRequired: "Please correct the required fields before sending.",
    noCircuit: "Unable to determine the validation circuit.",
    sent: (level) =>
      `Your request has been sent to ${level} for validation.`,
    module: "MODULE M1",
    pageTitle: "Create an event",
    pageText:
      "Fill in the information needed to propose a new scientific event. You can save your draft or send your request directly for validation.",
    section1Title: "General information",
    section1Text: "Introduce your scientific event.",
    section2Title: "Organizing entity and format",
    section2Text:
      "Specify the responsible entity and how the event will be organized.",
    section3Title: "Dates and location",
    section3Text: "Define the period and location of the event.",
    section4Title: "Objectives and budget",
    section4Text:
      "Describe the scientific objectives and the planned resources.",
    type: "Event type",
    selectType: "Select a type",
    scope: "Event scope",
    selectScope: "Select the scope",
    chooseTypeFirst: "Choose the type first",
    scopeLocale: "Local",
    scopeNational: "National",
    scopeInternational: "International",
    minDelay: "Minimum submission lead time:",
    days: "days",
    title: "Event title",
    titlePlaceholder: "E.g. International conference on AI",
    organizer: "Organizer",
    organizerPlaceholder: "Full name of the organizer",
    entityType: "Organizing entity type",
    chooseEntity: "Choose an entity",
    entityName: "Organizing entity name",
    entityPlaceholder: "E.g. Faculty of Sciences",
    format: "Event format",
    chooseFormat: "Choose the format",
    circuitTitle: "Planned validation circuit",
    levels: {
      N1: "Department head",
      N2: "Dean",
      N3: "Rectorate",
      N4: "Laboratory director",
    },
    levelLong: {
      N1: "Department head (N1)",
      N2: "Dean (N2)",
      N3: "Rectorate (N3)",
      N4: "Laboratory director (N4)",
    },
    startDate: "Start date",
    endDate: "End date",
    location: "Event location",
    locationPlaceholder: "University, faculty, city...",
    delayReminder: "Minimum submission lead time reminder",
    delayText:
      "Local: 30 days — National: 60 days — International: 90 days. The check is performed when the request is sent.",
    objectives: "Scientific objectives",
    objectivesPlaceholder:
      "Describe the scientific objectives of the event...",
    budgetTitle: "Estimated budget by item",
    budgetText: "Add the various planned expenses.",
    addBudget: "+ Add an item",
    budgetItem: "Budget item",
    budgetItemPlaceholder:
      "E.g. Transport, accommodation, equipment...",
    amount: "Amount (DZD)",
    remove: "Remove",
    total: "Total estimated budget",
    saveSectionTitle: "Save and send",
    saveSectionText:
      "Save your proposal as a draft to edit it later, or send it to the validation level matching your organizing entity.",
    saving: "Saving...",
    sending: "Sending...",
    saveDraft: "Save draft",
    sendRequest: "Send request",
    footer: `© ${new Date().getFullYear()} UBMA NOVA — Scientific events management platform`,
    errors: {
      type: "Please select an event type.",
      scope: "Please select the event scope.",
      title: "The title is required.",
      titleShort: "The title must contain at least 5 characters.",
      organizer: "The organizer name is required.",
      entityType: "Please choose the organizing entity.",
      entityName: "Please specify the entity name.",
      format: "Please choose the event format.",
      startDate: "The start date is required.",
      endDate: "The end date is required.",
      endBeforeStart: "The end date must be after the start date.",
      location: "The location is required.",
      objectives: "Please specify the scientific objectives.",
      delay: (days, scope, remaining) =>
        `The request must be submitted at least ${days} days before a ${scope.toLowerCase()} event. There are currently ${remaining} days left.`,
      budgetAmount: "Please enter the amount for this item.",
      budgetInvalid: "Please enter a valid amount.",
      budgetLabel: "Please specify the budget item.",
    },
    typeLabels: {
      "Conférence internationale": "International conference",
      "Conférence nationale": "National conference",
      "Colloque international": "International symposium",
      "Colloque national": "National symposium",
      "École thématique ou école d'été": "Thematic school or summer school",
      "Journée d'étude": "Study day",
      "Séminaire": "Seminar",
      "Workshop ou atelier": "Workshop",
      "Journée doctorale": "Doctoral day",
      "Table ronde ou conférence-débat": "Round table or debate",
    },
    scopeLabels: {
      Locale: "Local",
      Nationale: "National",
      Internationale: "International",
    },
    locale: "en-GB",
  },
};

export default function CreationManifestation() {
  const router = useRouter();
  const { language } = useLanguage();
  const currentLanguage = language === "en" ? "en" : "fr";
  const t = copy[currentLanguage];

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
      newErrors.type = t.errors.type;
    }

    if (!data.scope) {
      newErrors.scope = t.errors.scope;
    }

    if (!data.title.trim()) {
      newErrors.title = t.errors.title;
    } else if (data.title.trim().length < 5) {
      newErrors.title = t.errors.titleShort;
    }

    if (!data.organizer.trim()) {
      newErrors.organizer = t.errors.organizer;
    }

    if (!data.organizerEntityType) {
      newErrors.organizerEntityType = t.errors.entityType;
    }

    if (!data.organizerEntity.trim()) {
      newErrors.organizerEntity = t.errors.entityName;
    }

    if (!data.format) {
      newErrors.format = t.errors.format;
    }

    if (!data.startDate) {
      newErrors.startDate = t.errors.startDate;
    }

    if (!data.endDate) {
      newErrors.endDate = t.errors.endDate;
    } else if (
      data.startDate &&
      data.endDate < data.startDate
    ) {
      newErrors.endDate = t.errors.endBeforeStart;
    }

    if (!data.location.trim()) {
      newErrors.location = t.errors.location;
    }

    if (!data.objectives.trim()) {
      newErrors.objectives = t.errors.objectives;
    }

    // Vérification du délai minimal RG-14
    if (data.startDate && data.scope) {
      const requiredDays = getRequiredDays(data.scope);

      const remainingDays = getDaysUntilEvent(
        data.startDate
      );

      if (remainingDays < requiredDays) {
        newErrors.startDate = t.errors.delay(
          requiredDays,
          t.scopeLabels[data.scope] || data.scope,
          remainingDays
        );
      }
    }

    // Vérification du budget par poste
    data.budgetItems.forEach((item, index) => {
      if (
        item.label.trim() &&
        item.amount === ""
      ) {
        newErrors[`budget-${index}`] =
          t.errors.budgetAmount;
      }

      if (
        item.amount !== "" &&
        (!Number.isFinite(Number(item.amount)) ||
          Number(item.amount) < 0)
      ) {
        newErrors[`budget-${index}`] =
          t.errors.budgetInvalid;
      }

      if (
        item.amount !== "" &&
        !item.label.trim()
      ) {
        newErrors[`budget-${index}`] =
          t.errors.budgetLabel;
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
      setSaveMessage(t.mustLogin);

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

      setSaveMessage(t.saveError);

      return false;

    } finally {
      setSaving(false);
    }
  };

  // Bouton : Enregistrer le brouillon
  const handleSaveDraft = async () => {
    const success = await saveEvent("draft");

    if (success) {
      setSaveMessage(t.draftSaved);
    }
  };

  // Bouton : Envoyer la demande
  const handleSendRequest = async (e) => {
    e.preventDefault();

    const validationErrors = validateForm(form);

    setErrors(validationErrors);

    if (Object.keys(validationErrors).length > 0) {
      setSaveMessage(t.fixRequired);

      return;
    }

    const circuit = getValidationCircuit(form);

    if (circuit.length === 0) {
      setSaveMessage(t.noCircuit);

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
      setSaveMessage(
        t.sent(t.levelLong[firstLevel])
      );
    }
  };

  // Écran de chargement
  if (loading) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-[#F7F6FC]">
        <p className="font-semibold text-[#1E1B4B]">{t.loading}</p>
      </main>
    );
  }

  // Styles communs
  const inputClass =
    "block w-full min-w-0 rounded-xl border border-gray-200 bg-[#FAFBFD] px-4 py-3.5 text-sm text-[#1E1B4B] outline-none transition-all duration-200 placeholder:text-gray-400 hover:border-gray-300 focus:border-[#4F46E5] focus:bg-white focus:ring-4 focus:ring-blue-50";

  const labelClass =
    "mb-3 block text-sm font-semibold text-[#1E1B4B]";

  const errorClass =
    "mt-2.5 text-xs font-medium text-red-500";

  const sectionClass =
    "w-full rounded-2xl border border-gray-100 bg-white p-8 shadow-sm sm:p-10 lg:p-14";

  const sectionHeaderClass =
    "mb-10 flex items-start gap-5 border-b border-gray-100 pb-8";

  const gridClass =
    "grid w-full grid-cols-1 gap-x-12 gap-y-9 md:grid-cols-2";

  return (
    <main className="min-h-screen w-full overflow-x-hidden bg-[#F7F6FC]">

      <Header variant="dashboard" onBack={() => router.back()} />

      <div className="mx-auto flex w-full justify-center px-4 py-10 sm:px-8 md:py-14 lg:px-12">

        <div className="w-full max-w-[1200px]">

          {/* Introduction */}
          <div className="mb-11">

            <div className="mb-5 inline-flex items-center gap-2 rounded-full bg-[#EAF1FA] px-4 py-2 text-xs font-bold tracking-wide text-[#4F46E5]">
              <span className="h-2 w-2 rounded-full bg-[#0D9488]" />
              {t.module}
            </div>

            <h1 className="text-3xl font-extrabold leading-tight text-[#1E1B4B] sm:text-4xl">
              {t.pageTitle}
            </h1>

            <p className="mt-4 max-w-2xl text-sm leading-7 text-gray-500">
              {t.pageText}
            </p>

          </div>

          <form
            onSubmit={handleSendRequest}
            className="flex w-full flex-col gap-8"
          >

            {/* SECTION 01 */}
            <section className={sectionClass}>

              <div className={sectionHeaderClass}>

                <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-blue-50 text-lg font-bold text-[#4F46E5]">
                  01
                </div>

                <div className="min-w-0 pt-1">
                  <h2 className="text-lg font-bold text-[#1E1B4B]">
                    {t.section1Title}
                  </h2>

                  <p className="mt-2 text-sm leading-6 text-gray-500">
                    {t.section1Text}
                  </p>
                </div>

              </div>

              <div className={gridClass}>

                {/* Type */}
                <div className="min-w-0">
                  <label className={labelClass}>
                    {t.type}{" "}
                    <span className="text-red-500">*</span>
                  </label>

                  <select
                    name="type"
                    value={form.type}
                    onChange={handleChange}
                    className={inputClass}
                  >
                    <option value="">{t.selectType}</option>

                    {eventTypes.map((item) => (
                      <option
                        key={item.value}
                        value={item.value}
                      >
                        {t.typeLabels[item.value] || item.value}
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
                    {t.scope}{" "}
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
                        ? t.selectScope
                        : t.chooseTypeFirst}
                    </option>

                    <option value="Locale">
                      {t.scopeLocale}
                    </option>

                    <option value="Nationale">
                      {t.scopeNational}
                    </option>

                    <option value="Internationale">
                      {t.scopeInternational}
                    </option>
                  </select>

                  {errors.scope && (
                    <p className={errorClass}>
                      {errors.scope}
                    </p>
                  )}

                  {form.scope && (
                    <p className="mt-2 text-xs text-gray-500">
                      {t.minDelay}{" "}
                      <strong>
                        {getRequiredDays(form.scope)} {t.days}
                      </strong>
                    </p>
                  )}
                </div>

                {/* Titre */}
                <div className="min-w-0 md:col-span-2">
                  <label className={labelClass}>
                    {t.title}{" "}
                    <span className="text-red-500">*</span>
                  </label>

                  <input
                    type="text"
                    name="title"
                    value={form.title}
                    onChange={handleChange}
                    placeholder={t.titlePlaceholder}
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
                    {t.organizer}{" "}
                    <span className="text-red-500">*</span>
                  </label>

                  <input
                    type="text"
                    name="organizer"
                    value={form.organizer}
                    onChange={handleChange}
                    placeholder={t.organizerPlaceholder}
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

                <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-blue-50 text-lg font-bold text-[#4F46E5]">
                  02
                </div>

                <div className="min-w-0 pt-1">
                  <h2 className="text-lg font-bold text-[#1E1B4B]">
                    {t.section2Title}
                  </h2>

                  <p className="mt-2 text-sm leading-6 text-gray-500">
                    {t.section2Text}
                  </p>
                </div>

              </div>

              <div className={gridClass}>

                {/* Entité */}
                <div className="min-w-0">
                  <label className={labelClass}>
                    {t.entityType}{" "}
                    <span className="text-red-500">*</span>
                  </label>

                  <select
                    name="organizerEntityType"
                    value={form.organizerEntityType}
                    onChange={handleChange}
                    className={inputClass}
                  >
                    <option value="">{t.chooseEntity}</option>

                    {organizerEntities.map((entity) => (
                      <option
                        key={entity.value}
                        value={entity.value}
                      >
                        {currentLanguage === "fr"
                          ? entity.labelFr
                          : entity.labelEn}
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
                    {t.entityName}{" "}
                    <span className="text-red-500">*</span>
                  </label>

                  <input
                    type="text"
                    name="organizerEntity"
                    value={form.organizerEntity}
                    onChange={handleChange}
                    placeholder={t.entityPlaceholder}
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
                    {t.format}{" "}
                    <span className="text-red-500">*</span>
                  </label>

                  <select
                    name="format"
                    value={form.format}
                    onChange={handleChange}
                    className={inputClass}
                  >
                    <option value="">{t.chooseFormat}</option>

                    {eventFormats.map((item) => (
                      <option
                        key={item.value}
                        value={item.value}
                      >
                        {currentLanguage === "fr"
                          ? item.labelFr
                          : item.labelEn}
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

                    <h3 className="text-sm font-bold text-[#1E1B4B]">
                      {t.circuitTitle}
                    </h3>

                    <div className="mt-4 flex flex-wrap items-center gap-2">

                      {getValidationCircuit(form).map(
                        (level, index) => {
                          const labels = t.levels;

                          return (
                            <div
                              key={level}
                              className="flex items-center gap-2"
                            >
                              <span className="rounded-lg bg-white px-3 py-2 text-xs font-semibold text-[#4F46E5] shadow-sm">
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

                <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-blue-50 text-lg font-bold text-[#4F46E5]">
                  03
                </div>

                <div className="min-w-0 pt-1">
                  <h2 className="text-lg font-bold text-[#1E1B4B]">
                    {t.section3Title}
                  </h2>

                  <p className="mt-2 text-sm leading-6 text-gray-500">
                    {t.section3Text}
                  </p>
                </div>

              </div>

              <div className={gridClass}>

                {/* Date début */}
                <div className="min-w-0">
                  <label className={labelClass}>
                    {t.startDate}{" "}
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
                    {t.endDate}{" "}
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
                    {t.location}{" "}
                    <span className="text-red-500">*</span>
                  </label>

                  <input
                    type="text"
                    name="location"
                    value={form.location}
                    onChange={handleChange}
                    placeholder={t.locationPlaceholder}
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
                <p className="text-sm font-semibold text-[#4F46E5]">
                  {t.delayReminder}
                </p>

                <p className="mt-2 text-xs leading-6 text-gray-600">
                  {t.delayText}
                </p>
              </div>

            </section>

            {/* SECTION 04 — OBJECTIFS ET BUDGET */}
            <section className={sectionClass}>

              <div className={sectionHeaderClass}>

                <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-blue-50 text-lg font-bold text-[#4F46E5]">
                  04
                </div>

                <div className="min-w-0 pt-1">
                  <h2 className="text-lg font-bold text-[#1E1B4B]">
                    {t.section4Title}
                  </h2>

                  <p className="mt-2 text-sm leading-6 text-gray-500">
                    {t.section4Text}
                  </p>
                </div>

              </div>

              <div className="flex w-full flex-col gap-10">

                {/* Objectifs */}
                <div className="min-w-0">
                  <label className={labelClass}>
                    {t.objectives}{" "}
                    <span className="text-red-500">*</span>
                  </label>

                  <textarea
                    name="objectives"
                    value={form.objectives}
                    onChange={handleChange}
                    rows={6}
                    placeholder={t.objectivesPlaceholder}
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
                      <label className="block text-sm font-semibold text-[#1E1B4B]">
                        {t.budgetTitle}
                      </label>

                      <p className="mt-2 text-xs text-gray-500">
                        {t.budgetText}
                      </p>
                    </div>

                    <button
                      type="button"
                      onClick={addBudgetItem}
                      className="rounded-xl border border-[#4F46E5] px-4 py-2.5 text-sm font-semibold text-[#4F46E5] transition hover:bg-blue-50"
                    >
                      {t.addBudget}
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
                            {t.budgetItem}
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
                            placeholder={t.budgetItemPlaceholder}
                            className={inputClass}
                          />
                        </div>

                        <div>
                          <label className="mb-2 block text-xs font-semibold text-gray-600">
                            {t.amount}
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
                            {t.remove}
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

                    <span className="text-sm font-bold text-[#1E1B4B]">
                      {t.total}
                    </span>

                    <span className="text-xl font-extrabold text-[#4F46E5]">
                      {calculateTotalBudget().toLocaleString(t.locale)} DZD
                    </span>

                  </div>

                </div>

              </div>
            </section>

            {/* ACTIONS */}
            <section className="w-full rounded-2xl border border-[#DCE8F5] bg-[#F0F5FB] p-8 sm:p-10 lg:p-12">

              <div className="flex flex-col gap-6">

                <div className="flex min-w-0 items-start gap-4">

                  <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-white text-[#0D9488] shadow-sm">
                    ✓
                  </div>

                  <div className="min-w-0 pt-1">
                    <h3 className="text-sm font-bold text-[#1E1B4B]">
                      {t.saveSectionTitle}
                    </h3>

                    <p className="mt-2 max-w-2xl text-xs leading-6 text-gray-500">
                      {t.saveSectionText}
                    </p>
                  </div>

                </div>

                {/* Message */}
                {saveMessage && (
                  <div className="rounded-xl border border-blue-100 bg-white px-5 py-3 text-sm text-[#4F46E5]">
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
                    {saving ? t.saving : t.saveDraft}
                  </Button>

                  <Button
                    type="submit"
                    variant="primary"
                    disabled={saving}
                    className="w-full sm:w-auto"
                  >
                    {saving ? t.sending : t.sendRequest}
                  </Button>

                </div>

              </div>
            </section>

          </form>

          {/* Footer */}
          <footer className="py-10 text-center text-xs leading-6 text-gray-400">
            {t.footer}
          </footer>

        </div>
      </div>
    </main>
  );
}
