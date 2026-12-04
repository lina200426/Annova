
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
import Button from "@/components/ui/Button";

// Même statut que celui utilisé dans la page de validation N3.
const N3_APPROVED_STATUS = "validation_final";

const statusLabels = {
  draft: "Brouillon",
  pending_n2: "En attente N2",
  validation1: "Validée par le Doyen (N2)",
  validation_final: "Validée par le Rectorat (N3)",
  refused: "Refusée par le Rectorat",
  revision: "Révision demandée",
};

const statusStyles = {
  draft: "bg-gray-100 text-gray-600",
  pending_n2: "bg-amber-50 text-amber-700",
  validation1: "bg-emerald-50 text-emerald-700",
  validation_final: "bg-emerald-100 text-emerald-800",
  refused: "bg-red-50 text-red-700",
  revision: "bg-purple-50 text-purple-700",
};

const initialCallForm = {
  themes: "",
  openingDate: "",
  submissionDeadline: "",
  notificationDate: "",
  fileType: "PDF",
  maxFileSizeMB: "",
  minPages: "",
  maxPages: "",
  instructions: "",
};

export default function ManifestationDetails() {
  const router = useRouter();
  const params = useParams();
  const eventId = params.eventId;

  const [event, setEvent] = useState(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [publishing, setPublishing] = useState(false);
  const [message, setMessage] = useState("");
  const [messageType, setMessageType] = useState("info");

  const [callForm, setCallForm] = useState(initialCallForm);

  // Récupérer la manifestation après vérification de l'utilisateur.
  useEffect(() => {
    let cancelled = false;

    const loadEvent = async (currentUser) => {
      try {
        setLoading(true);
        setEvent(null);
        setMessage("");

        // Connexion obligatoire.
        if (!currentUser) {
          if (!cancelled) {
            setMessage("Vous devez vous connecter pour accéder à cette manifestation.");
            setMessageType("error");
          }
          return;
        }

        const eventRef = doc(db, "events", eventId);
        const eventSnapshot = await getDoc(eventRef);

        if (!eventSnapshot.exists()) {
          if (!cancelled) {
            setMessage("Cette manifestation n'existe pas.");
            setMessageType("error");
          }
          return;
        }

        const eventData = {
          id: eventSnapshot.id,
          ...eventSnapshot.data(),
        };

        // Vérifier que l'utilisateur connecté est bien le créateur.
        if (
          !eventData.createdBy ||
          eventData.createdBy !== currentUser.uid
        ) {
          if (!cancelled) {
            setMessage("Vous n'avez pas accès à cette manifestation.");
            setMessageType("error");
          }
          return;
        }

        const savedCall = eventData.callForPapers || {};

        if (!cancelled) {
          setEvent(eventData);

          setCallForm({
            themes: Array.isArray(savedCall.themes)
              ? savedCall.themes.join("\n")
              : "",
            openingDate: savedCall.openingDate || "",
            submissionDeadline: savedCall.submissionDeadline || "",
            notificationDate: savedCall.notificationDate || "",
            fileType: savedCall.fileType || "PDF",
            maxFileSizeMB:
              savedCall.maxFileSizeMB != null
                ? String(savedCall.maxFileSizeMB)
                : "",
            minPages:
              savedCall.minPages != null
                ? String(savedCall.minPages)
                : "",
            maxPages:
              savedCall.maxPages != null
                ? String(savedCall.maxPages)
                : "",
            instructions: savedCall.instructions || "",
          });
        }
      } catch (error) {
        console.error("Erreur de chargement :", error);

        if (!cancelled) {
          setMessage(
            "Impossible de charger la manifestation. Vérifiez les règles Firestore."
          );
          setMessageType("error");
        }
      } finally {
        if (!cancelled) {
          setLoading(false);
        }
      }
    };

    const unsubscribeAuth = onAuthStateChanged(auth, (currentUser) => {
      loadEvent(currentUser);
    });

    return () => {
      cancelled = true;
      unsubscribeAuth();
    };
  }, [eventId]);

  // Vérifier la validation finale N3.
  const isN3Approved = event?.status === N3_APPROVED_STATUS;

  // Vérifier si l'appel est déjà publié.
  const isCallPublished =
    event?.callForPapers?.status === "published";

  // Modifier les champs du formulaire.
  const handleChange = (e) => {
    const { name, value } = e.target;

    setCallForm((previous) => ({
      ...previous,
      [name]: value,
    }));
  };

  // Préparer les données de l'appel.
  const getCallData = () => {
    const themes = callForm.themes
      .split("\n")
      .map((theme) => theme.trim())
      .filter(Boolean);

    return {
      themes,
      openingDate: callForm.openingDate,
      submissionDeadline: callForm.submissionDeadline,
      notificationDate: callForm.notificationDate,
      fileType: callForm.fileType,
      maxFileSizeMB:
        callForm.maxFileSizeMB.trim() === ""
          ? null
          : Number(callForm.maxFileSizeMB),
      minPages:
        callForm.minPages.trim() === ""
          ? null
          : Number(callForm.minPages),
      maxPages:
        callForm.maxPages.trim() === ""
          ? null
          : Number(callForm.maxPages),
      instructions: callForm.instructions.trim(),
    };
  };

  // Validation des champs.
  const validateCallForm = () => {
    const themes = callForm.themes
      .split("\n")
      .map((theme) => theme.trim())
      .filter(Boolean);

    if (themes.length === 0) {
      return "Veuillez ajouter au moins une thématique scientifique.";
    }

    if (!callForm.openingDate || !callForm.submissionDeadline) {
      return "Veuillez renseigner la date d'ouverture et la date limite.";
    }

    if (callForm.submissionDeadline < callForm.openingDate) {
      return "La date limite doit être après la date d'ouverture.";
    }

    if (
      callForm.notificationDate &&
      callForm.notificationDate < callForm.submissionDeadline
    ) {
      return "La date de notification doit être après la date limite.";
    }

    const maxSize = callForm.maxFileSizeMB.trim();
    const minPages = callForm.minPages.trim();
    const maxPages = callForm.maxPages.trim();

    if (
      maxSize !== "" &&
      (!Number.isFinite(Number(maxSize)) || Number(maxSize) <= 0)
    ) {
      return "La taille maximale du fichier doit être un nombre positif.";
    }

    if (
      minPages !== "" &&
      (!Number.isInteger(Number(minPages)) || Number(minPages) <= 0)
    ) {
      return "Le nombre minimum de pages doit être un entier positif.";
    }

    if (
      maxPages !== "" &&
      (!Number.isInteger(Number(maxPages)) || Number(maxPages) <= 0)
    ) {
      return "Le nombre maximum de pages doit être un entier positif.";
    }

    if (
      minPages !== "" &&
      maxPages !== "" &&
      Number(maxPages) < Number(minPages)
    ) {
      return "Le nombre maximum de pages doit être supérieur au minimum.";
    }

    return null;
  };

  // Enregistrer l'appel comme brouillon.
  const handleSave = async (e) => {
    e.preventDefault();

    if (saving || publishing) return;

    const currentUser = auth.currentUser;

    if (!currentUser || currentUser.uid !== event?.createdBy) {
      setMessage("Vous n'êtes pas autorisé à modifier cette manifestation.");
      setMessageType("error");
      return;
    }

    const validationError = validateCallForm();

    if (validationError) {
      setMessage(validationError);
      setMessageType("error");
      return;
    }

    try {
      setSaving(true);
      setMessage("");

      const callData = getCallData();

      // Un appel déjà publié reste publié uniquement si N3 est validé.
      const nextCallStatus =
        isCallPublished && isN3Approved ? "published" : "draft";

      await updateDoc(doc(db, "events", eventId), {
        callForPapers: {
          ...callData,
          status: nextCallStatus,
          updatedAt: serverTimestamp(),
          ...(nextCallStatus === "published"
            ? {
                publishedAt:
                  event.callForPapers?.publishedAt || serverTimestamp(),
              }
            : {}),
        },
        updatedAt: serverTimestamp(),
      });

      setEvent((previous) => ({
        ...previous,
        callForPapers: {
          ...callData,
          status: nextCallStatus,
          ...(nextCallStatus === "published"
            ? {
                publishedAt: previous.callForPapers?.publishedAt || null,
              }
            : {}),
        },
      }));

      setMessage(
        nextCallStatus === "published"
          ? "L'appel à communications a été mis à jour."
          : "L'appel à communications a été enregistré comme brouillon."
      );
      setMessageType("success");
    } catch (error) {
      console.error("Erreur d'enregistrement :", error);

      setMessage(
        "Impossible d'enregistrer l'appel. Vérifiez les règles Firestore."
      );
      setMessageType("error");
    } finally {
      setSaving(false);
    }
  };

  // Publier l'appel uniquement après validation finale N3.
  const handlePublish = async () => {
    if (saving || publishing) return;

    const currentUser = auth.currentUser;

    if (!currentUser || currentUser.uid !== event?.createdBy) {
      setMessage("Vous n'êtes pas autorisé à publier cet appel.");
      setMessageType("error");
      return;
    }

    try {
      setPublishing(true);
      setMessage("");

      // Relire le document pour vérifier le statut actuel dans Firestore.
      const eventRef = doc(db, "events", eventId);
      const freshSnapshot = await getDoc(eventRef);

      if (!freshSnapshot.exists()) {
        throw new Error("EVENT_NOT_FOUND");
      }

      const freshEvent = freshSnapshot.data();

      if (freshEvent.createdBy !== currentUser.uid) {
        throw new Error("NOT_EVENT_OWNER");
      }

      if (freshEvent.status !== N3_APPROVED_STATUS) {
        setEvent((previous) => ({
          ...previous,
          ...freshEvent,
        }));

        setMessage(
          "Publication impossible : la validation finale du Rectorat (N3) n'a pas encore été accordée."
        );
        setMessageType("error");
        return;
      }

      const validationError = validateCallForm();

      if (validationError) {
        setMessage(validationError);
        setMessageType("error");
        return;
      }

      const callData = getCallData();

      await updateDoc(eventRef, {
        callForPapers: {
          ...callData,
          status: "published",
          publishedAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        },
        updatedAt: serverTimestamp(),
      });

      setEvent((previous) => ({
        ...previous,
        status: freshEvent.status,
        callForPapers: {
          ...callData,
          status: "published",
        },
      }));

      setMessage("L'appel à communications a été publié avec succès.");
      setMessageType("success");
    } catch (error) {
      console.error("Erreur de publication :", error);

      if (error.message === "NOT_EVENT_OWNER") {
        setMessage("Vous n'êtes pas autorisé à publier cette manifestation.");
      } else if (error.message === "EVENT_NOT_FOUND") {
        setMessage("Cette manifestation n'existe plus.");
      } else {
        setMessage(
          "Impossible de publier l'appel. Vérifiez les règles Firestore."
        );
      }

      setMessageType("error");
    } finally {
      setPublishing(false);
    }
  };

  // État de chargement.
  if (loading) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-[#F5F7FA]">
        <p className="font-semibold text-[#142B4A]">
          Chargement de la manifestation...
        </p>
      </main>
    );
  }

  // Manifestation introuvable ou accès refusé.
  if (!event) {
    return (
      <main className="min-h-screen bg-[#F5F7FA]">
        <Header onBack={() => router.back()} />

        <div className="mx-auto max-w-3xl px-5 py-20 text-center">
          <div className="rounded-2xl border border-gray-100 bg-white p-10 shadow-sm">
            <h1 className="text-2xl font-extrabold text-[#142B4A]">
              Manifestation indisponible
            </h1>

            <p className="mt-3 text-sm text-gray-500">
              {message || "Impossible de trouver cette manifestation."}
            </p>

            <div className="mt-6">
              <Button
                onClick={() => router.push("/organisateur/mes-manifestations")}
              >
                Retour à mes manifestations
              </Button>
            </div>
          </div>
        </div>
      </main>
    );
  }

  return (
    <main className="min-h-screen bg-[#F5F7FA]">
      <Header onBack={() => router.back()} />

      <div className="mx-auto w-full max-w-[1400px] px-5 py-10 sm:px-8 lg:px-12">

        {/* Retour */}
        <button
          type="button"
          onClick={() => router.push("/organisateur/mes-manifestations")}
          className="mb-6 text-sm font-semibold text-[#2864A6] hover:underline"
        >
          ← Retour à mes manifestations
        </button>

        {/* En-tête de la manifestation */}
        <section className="mb-8 rounded-2xl border border-gray-100 bg-white p-6 shadow-sm sm:p-8">
          <div className="flex flex-col gap-5 md:flex-row md:items-start md:justify-between">
            <div>
              <div className="mb-4 inline-flex items-center gap-2 rounded-full bg-[#EAF1FA] px-4 py-2 text-xs font-bold text-[#2864A6]">
                <span className="h-2 w-2 rounded-full bg-[#18A999]" />
                ESPACE ORGANISATEUR
              </div>

              <p className="text-sm font-semibold text-gray-400">
                {event.type || "Manifestation scientifique"}
              </p>

              <h1 className="mt-2 text-3xl font-extrabold text-[#142B4A] sm:text-4xl">
                {event.title || "Manifestation sans titre"}
              </h1>

              <p className="mt-3 max-w-3xl text-sm leading-7 text-gray-500">
                {event.objectives || "Aucun objectif scientifique renseigné."}
              </p>
            </div>

            <span
              className={`inline-flex w-fit whitespace-nowrap rounded-full px-4 py-2 text-xs font-bold ${
                statusStyles[event.status] || "bg-gray-100 text-gray-600"
              }`}
            >
              {statusLabels[event.status] || event.status || "Statut inconnu"}
            </span>
          </div>

          <div className="mt-8 grid gap-4 border-t border-gray-100 pt-6 sm:grid-cols-2 lg:grid-cols-4">
            <InfoItem
              label="Date de début"
              value={event.startDate}
            />

            <InfoItem
              label="Date de fin"
              value={event.endDate}
            />

            <InfoItem
              label="Lieu"
              value={event.location}
            />

            <InfoItem
              label="Budget prévisionnel"
              value={
                event.estimatedBudget != null
                  ? `${Number(event.estimatedBudget).toLocaleString("fr-FR")} DZD`
                  : "Non renseigné"
              }
            />
          </div>
        </section>

        {/* Navigation des modules */}
        <section className="mb-8">
          <div className="mb-5">
            <h2 className="text-xl font-extrabold text-[#142B4A]">
              Gestion de l'appel à communications
            </h2>

            <p className="mt-2 text-sm text-gray-500">
              Gérez les différentes étapes scientifiques de cette manifestation.
            </p>
          </div>

          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
            <ModuleCard
              number="CO-01"
              title="Appel à communications"
              description="Définir les thématiques, les dates clés et le format des soumissions."
              active
              status={isCallPublished ? "Publié" : "À compléter"}
            />

            <ModuleCard
              number="CO-02"
              title="Soumission en ligne"
              description="Réceptionner les articles, résumés et fichiers PDF des auteurs."
              status="Étape suivante"
            />

            <ModuleCard
              number="CO-03"
              title="Assignation des évaluateurs"
              description="Affecter les évaluateurs aux soumissions en tenant compte des conflits d'intérêt."
              status="Étape suivante"
            />

            <ModuleCard
              number="CO-04"
              title="Double aveugle"
              description="Protéger l'identité des auteurs et des évaluateurs pendant l'évaluation."
              status="Étape suivante"
            />
          </div>
        </section>

        {/* Message */}
        {message && (
          <div
            className={`mb-6 rounded-xl border px-5 py-4 text-sm ${
              messageType === "success"
                ? "border-emerald-100 bg-emerald-50 text-emerald-700"
                : messageType === "error"
                  ? "border-red-100 bg-red-50 text-red-700"
                  : "border-blue-100 bg-white text-[#2864A6]"
            }`}
          >
            {message}
          </div>
        )}

        {/* CO-01 */}
        <section className="overflow-hidden rounded-2xl border border-gray-100 bg-white shadow-sm">
          <div className="border-b border-gray-100 p-6 sm:p-8">
            <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <p className="text-xs font-bold text-[#2864A6]">
                  MODULE M3 — CO-01
                </p>

                <h2 className="mt-2 text-2xl font-extrabold text-[#142B4A]">
                  Publication de l'appel à communications
                </h2>

                <p className="mt-2 text-sm leading-6 text-gray-500">
                  Configurez les informations que les auteurs consulteront
                  avant de soumettre leurs travaux.
                </p>
              </div>

              <span
                className={`w-fit rounded-full px-3 py-2 text-xs font-bold ${
                  isCallPublished
                    ? "bg-emerald-50 text-emerald-700"
                    : "bg-amber-50 text-amber-700"
                }`}
              >
                {isCallPublished ? "Appel publié" : "Brouillon"}
              </span>
            </div>
          </div>

          <form onSubmit={handleSave} className="space-y-8 p-6 sm:p-8">

            {/* Thématiques */}
            <div>
              <div className="mb-3">
                <h3 className="text-lg font-bold text-[#142B4A]">
                  1. Thématiques scientifiques
                </h3>

                <p className="mt-1 text-sm text-gray-500">
                  Saisissez une thématique par ligne.
                </p>
              </div>

              <textarea
                name="themes"
                rows={5}
                value={callForm.themes}
                onChange={handleChange}
                placeholder={"Intelligence artificielle\nCybersécurité\nRéseaux et systèmes distribués"}
                className="w-full resize-y rounded-xl border border-gray-200 px-4 py-3 text-sm leading-7 outline-none transition focus:border-[#2864A6] focus:ring-4 focus:ring-blue-50"
              />
            </div>

            {/* Dates */}
            <div>
              <div className="mb-4">
                <h3 className="text-lg font-bold text-[#142B4A]">
                  2. Dates importantes
                </h3>

                <p className="mt-1 text-sm text-gray-500">
                  Définissez le calendrier de l'appel à communications.
                </p>
              </div>

              <div className="grid gap-5 md:grid-cols-3">
                <FormField label="Ouverture de l'appel *">
                  <input
                    type="date"
                    name="openingDate"
                    value={callForm.openingDate}
                    onChange={handleChange}
                    required
                    className="form-input"
                  />
                </FormField>

                <FormField label="Date limite de soumission *">
                  <input
                    type="date"
                    name="submissionDeadline"
                    value={callForm.submissionDeadline}
                    onChange={handleChange}
                    min={callForm.openingDate || undefined}
                    required
                    className="form-input"
                  />
                </FormField>

                <FormField label="Notification des décisions">
                  <input
                    type="date"
                    name="notificationDate"
                    value={callForm.notificationDate}
                    onChange={handleChange}
                    min={callForm.submissionDeadline || undefined}
                    className="form-input"
                  />
                </FormField>
              </div>
            </div>

            {/* Format des soumissions */}
            <div>
              <div className="mb-4">
                <h3 className="text-lg font-bold text-[#142B4A]">
                  3. Format des soumissions
                </h3>

                <p className="mt-1 text-sm text-gray-500">
                  Définissez les contraintes des fichiers envoyés par les auteurs.
                </p>
              </div>

              <div className="grid gap-5 md:grid-cols-3">
                <FormField label="Format du fichier">
                  <select
                    name="fileType"
                    value={callForm.fileType}
                    onChange={handleChange}
                    className="form-input"
                  >
                    <option value="PDF">PDF</option>
                  </select>
                </FormField>

                <FormField label="Taille maximale (Mo)">
                  <input
                    type="number"
                    name="maxFileSizeMB"
                    min="1"
                    value={callForm.maxFileSizeMB}
                    onChange={handleChange}
                    placeholder="Ex. 10"
                    className="form-input"
                  />
                </FormField>

                <FormField label="Nombre minimum de pages">
                  <input
                    type="number"
                    name="minPages"
                    min="1"
                    value={callForm.minPages}
                    onChange={handleChange}
                    placeholder="Ex. 4"
                    className="form-input"
                  />
                </FormField>

                <FormField label="Nombre maximum de pages">
                  <input
                    type="number"
                    name="maxPages"
                    min="1"
                    value={callForm.maxPages}
                    onChange={handleChange}
                    placeholder="Ex. 12"
                    className="form-input"
                  />
                </FormField>
              </div>
            </div>

            {/* Consignes */}
            <div>
              <h3 className="mb-3 text-lg font-bold text-[#142B4A]">
                4. Consignes aux auteurs
              </h3>

              <textarea
                name="instructions"
                rows={5}
                value={callForm.instructions}
                onChange={handleChange}
                placeholder="Précisez les règles de rédaction, le modèle à respecter et les consignes de dépôt..."
                className="w-full resize-y rounded-xl border border-gray-200 px-4 py-3 text-sm leading-7 outline-none transition focus:border-[#2864A6] focus:ring-4 focus:ring-blue-50"
              />
            </div>

            {/* Conditions de publication */}
            {!isN3Approved && (
              <div className="rounded-xl border border-amber-100 bg-amber-50 p-5">
                <p className="text-sm font-bold text-amber-800">
                  Publication non disponible
                </p>

                <p className="mt-2 text-sm leading-6 text-amber-700">
                  Vous pouvez préparer et enregistrer l'appel comme brouillon.
                  Sa publication sera activée uniquement après la validation
                  finale du Rectorat (N3).
                </p>

                <p className="mt-2 text-sm font-semibold text-amber-800">
                  Statut actuel : {statusLabels[event.status] || event.status}
                </p>
              </div>
            )}

            {isN3Approved && (
              <div className="rounded-xl border border-emerald-100 bg-emerald-50 p-5">
                <p className="text-sm font-bold text-emerald-800">
                  Manifestation validée par le Rectorat (N3).
                </p>

                <p className="mt-1 text-sm text-emerald-700">
                  Vous pouvez maintenant publier l'appel à communications.
                </p>
              </div>
            )}

            {isCallPublished && (
              <div className="rounded-xl border border-emerald-100 bg-emerald-50 p-5">
                <p className="text-sm font-bold text-emerald-800">
                  Cet appel à communications est publié.
                </p>

                <p className="mt-1 text-sm text-emerald-700">
                  Les informations enregistrées sont conservées dans Firestore.
                </p>
              </div>
            )}

            {/* Boutons */}
            <div className="flex flex-wrap justify-end gap-3 border-t border-gray-100 pt-6">
              <Button
                type="button"
                variant="outline"
                onClick={() => router.push("/organisateur/mes-manifestations")}
                disabled={saving || publishing}
              >
                Retour
              </Button>

              <Button
                type="submit"
                disabled={saving || publishing}
              >
                {saving ? "Enregistrement..." : "Enregistrer le brouillon"}
              </Button>

              <Button
                type="button"
                onClick={handlePublish}
                disabled={!isN3Approved || saving || publishing}
              >
                {publishing
                  ? "Publication..."
                  : isCallPublished
                    ? "Mettre à jour l'appel publié"
                    : "Publier l'appel"}
              </Button>
            </div>
          </form>
        </section>

        <footer className="py-10 text-center text-xs text-gray-400">
          © {new Date().getFullYear()} ANNOVA — Espace Organisateur
        </footer>
      </div>
    </main>
  );
}

// Petit composant pour afficher une information.
function InfoItem({ label, value }) {
  return (
    <div className="rounded-xl bg-[#F8FAFC] p-4">
      <p className="text-xs font-semibold text-gray-400">{label}</p>
      <p className="mt-2 break-words text-sm font-bold text-[#142B4A]">
        {value || "Non renseigné"}
      </p>
    </div>
  );
}

// Champ de formulaire.
function FormField({ label, children }) {
  return (
    <div>
      <label className="mb-2 block text-sm font-semibold text-[#142B4A]">
        {label}
      </label>
      {children}
    </div>
  );
}

// Carte de module.
function ModuleCard({ number, title, description, active, status }) {
  return (
    <div
      className={`rounded-2xl border bg-white p-5 shadow-sm ${
        active ? "border-[#2864A6]" : "border-gray-100"
      }`}
    >
      <div className="flex items-center justify-between gap-2">
        <span className="text-xs font-extrabold text-[#2864A6]">
          {number}
        </span>

        {active && (
          <span className="rounded-full bg-blue-50 px-2.5 py-1 text-[10px] font-bold text-[#2864A6]">
            En cours
          </span>
        )}
      </div>

      <h3 className="mt-4 text-base font-bold text-[#142B4A]">
        {title}
      </h3>

      <p className="mt-2 min-h-[60px] text-xs leading-6 text-gray-500">
        {description}
      </p>

      <div className="mt-4 border-t border-gray-100 pt-3">
        <span className="text-xs font-semibold text-gray-400">
          {status}
        </span>
      </div>
    </div>
  );
}
