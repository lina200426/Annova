
"use client";

import { useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";

import { onAuthStateChanged } from "firebase/auth";

import {
  doc,
  getDoc,
  collection,
  setDoc,
  serverTimestamp,
} from "firebase/firestore";

import {
  ref,
  uploadBytes,
  getDownloadURL,
  deleteObject,
} from "firebase/storage";

import { auth, db, storage } from "@/lib/firebase";

function getToday() {
  return new Date().toLocaleDateString("en-CA");
}

function getDateValue(value) {
  if (!value) return "";
  if (typeof value === "string") return value.slice(0, 10);
  if (value?.toDate) return value.toDate().toLocaleDateString("en-CA");
  return "";
}

export default function SubmissionPage() {
  const { eventId } = useParams();
  const router = useRouter();

  const [user, setUser] = useState(null);
  const [event, setEvent] = useState(null);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);

  const [error, setError] = useState("");
  const [receipt, setReceipt] = useState(null);

  const [form, setForm] = useState({
    theme: "",
    title: "",
    abstract: "",
    keywords: "",
  });

  const [authors, setAuthors] = useState([
    {
      name: "",
      email: "",
      affiliation: "",
    },
  ]);

  const [pdfFile, setPdfFile] = useState(null);

  // Authentification et chargement de l'événement
  useEffect(() => {
    if (!eventId) return;

    const unsubscribe = onAuthStateChanged(auth, async (currentUser) => {
      setUser(currentUser);

      if (!currentUser) {
        setLoading(false);
        return;
      }

      try {
        const eventRef = doc(db, "events", eventId);
        const eventSnapshot = await getDoc(eventRef);

        if (!eventSnapshot.exists()) {
          setError("Cette manifestation n'existe pas.");
          return;
        }

        const eventData = {
          id: eventSnapshot.id,
          ...eventSnapshot.data(),
        };

        const call = eventData.callForPapers;

        if (
          eventData.status !== "validation_final" ||
          !call ||
          call.status !== "published"
        ) {
          setError("L'appel à communications n'est pas disponible.");
          return;
        }

        const today = getToday();
        const openingDate = getDateValue(call.openingDate);
        const deadline = getDateValue(call.submissionDeadline);

        if (openingDate && today < openingDate) {
          setError("La période de soumission n'a pas encore commencé.");
          return;
        }

        if (deadline && today > deadline) {
          setError("La date limite de soumission est dépassée.");
          return;
        }

        setEvent(eventData);

        setAuthors([
          {
            name: currentUser.displayName || "",
            email: currentUser.email || "",
            affiliation: "",
          },
        ]);
      } catch (err) {
        console.error(err);
        setError("Erreur lors du chargement de la manifestation.");
      } finally {
        setLoading(false);
      }
    });

    return () => unsubscribe();
  }, [eventId]);

  function handleChange(e) {
    const { name, value } = e.target;

    setForm((previous) => ({
      ...previous,
      [name]: value,
    }));
  }

  function handleAuthorChange(index, field, value) {
    setAuthors((previous) =>
      previous.map((author, i) =>
        i === index ? { ...author, [field]: value } : author
      )
    );
  }

  function addAuthor() {
    setAuthors((previous) => [
      ...previous,
      {
        name: "",
        email: "",
        affiliation: "",
      },
    ]);
  }

  function removeAuthor(index) {
    if (authors.length === 1) return;

    setAuthors((previous) =>
      previous.filter((_, i) => i !== index)
    );
  }

  function handleFileChange(e) {
    setError("");

    const file = e.target.files?.[0];

    if (!file) {
      setPdfFile(null);
      return;
    }

    const call = event?.callForPapers;
    const maxSizeMB = Number(call?.maxFileSizeMB) || 10;
    const maxSizeBytes = maxSizeMB * 1024 * 1024;

    if (
      file.type !== "application/pdf" &&
      !file.name.toLowerCase().endsWith(".pdf")
    ) {
      setError("Veuillez sélectionner un fichier PDF.");
      e.target.value = "";
      setPdfFile(null);
      return;
    }

    if (file.size > maxSizeBytes) {
      setError(`La taille maximale autorisée est ${maxSizeMB} MB.`);
      e.target.value = "";
      setPdfFile(null);
      return;
    }

    setPdfFile(file);
  }

  async function handleSubmit(e) {
    e.preventDefault();
    setError("");

    if (!user) {
      setError("Vous devez être connecté pour soumettre une communication.");
      return;
    }

    if (!event) {
      setError("Manifestation introuvable.");
      return;
    }

    const call = event.callForPapers;

    // Vérification de la période au moment du Submit
    const today = getToday();
    const openingDate = getDateValue(call.openingDate);
    const deadline = getDateValue(call.submissionDeadline);

    if (
      call.status !== "published" ||
      (openingDate && today < openingDate) ||
      (deadline && today > deadline)
    ) {
      setError("La période de soumission est fermée.");
      return;
    }

    if (!form.theme) {
      setError("Veuillez choisir un thème.");
      return;
    }

    if (!form.title.trim()) {
      setError("Le titre est obligatoire.");
      return;
    }

    if (!form.abstract.trim()) {
      setError("Le résumé est obligatoire.");
      return;
    }

    if (!form.keywords.trim()) {
      setError("Les mots-clés sont obligatoires.");
      return;
    }

    if (
      authors.some(
        (author) =>
          !author.name.trim() ||
          !author.affiliation.trim()
      )
    ) {
      setError("Chaque auteur doit avoir un nom et une affiliation.");
      return;
    }

    if (!pdfFile) {
      setError("Veuillez joindre le PDF complet.");
      return;
    }

    setSubmitting(true);

    let uploadedFileRef = null;

    try {
      // Création d'un ID Firestore unique
      const submissionRef = doc(collection(db, "submissions"));
      const submissionId = submissionRef.id;

      // Numéro unique de soumission
      const submissionNumber =
        `SUB-${new Date().getFullYear()}-${submissionId
          .slice(0, 8)
          .toUpperCase()}`;

      // Upload du PDF dans Firebase Storage
      const filePath =
        `submissions/${eventId}/${user.uid}/${submissionId}.pdf`;

      uploadedFileRef = ref(storage, filePath);

      await uploadBytes(uploadedFileRef, pdfFile, {
        contentType: "application/pdf",
      });

      const fileURL = await getDownloadURL(uploadedFileRef);

      // Sauvegarde des informations dans Firestore
      await setDoc(submissionRef, {
        submissionId,
        submissionNumber,

        eventId,
        eventTitle: event.title,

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

        file: {
          name: pdfFile.name,
          path: filePath,
          url: fileURL,
          contentType: "application/pdf",
          size: pdfFile.size,
        },

        version: 1,
        status: "submitted",
        decision: null,

        submittedAt: serverTimestamp(),
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });

      // Afficher l'accusé de réception
      setReceipt({
        submissionNumber,
        title: form.title,
        eventTitle: event.title,
        submittedAt: new Date().toLocaleString("fr-FR"),
      });
    } catch (err) {
      console.error(err);

      // Supprimer le fichier si l'enregistrement Firestore échoue
      if (uploadedFileRef) {
        try {
          await deleteObject(uploadedFileRef);
        } catch (deleteError) {
          console.error("Erreur suppression fichier:", deleteError);
        }
      }

      setError(
        "Une erreur est survenue pendant la soumission. Veuillez réessayer."
      );
    } finally {
      setSubmitting(false);
    }
  }

  if (loading) {
    return (
      <main className="submission-page">
        <div className="submission-container">
          Chargement...
        </div>
      </main>
    );
  }

  if (!user) {
    return (
      <main className="submission-page">
        <div className="submission-container">
          <div className="submission-card">
            <h1>Connexion requise</h1>
            <p>Connectez-vous à votre espace auteur pour continuer.</p>
          </div>
        </div>
      </main>
    );
  }

  if (receipt) {
    return (
      <main className="submission-page">
        <div className="submission-container">
          <div className="submission-receipt">
            <div className="receipt-icon">✓</div>

            <span className="submission-eyebrow">
              SOUMISSION ENREGISTRÉE
            </span>

            <h1>Accusé de réception</h1>

            <p>
              Votre communication a été soumise avec succès.
              Votre numéro de soumission est :
            </p>

            <div className="receipt-number">
              {receipt.submissionNumber}
            </div>

            <div className="receipt-details">
              <p>
                <strong>Manifestation :</strong> {receipt.eventTitle}
              </p>

              <p>
                <strong>Titre :</strong> {receipt.title}
              </p>

              <p>
                <strong>Date de soumission :</strong>{" "}
                {receipt.submittedAt}
              </p>

              <p>
                <strong>Statut :</strong> Soumise
              </p>
            </div>

            <button
              className="submission-primary-btn"
              onClick={() => router.push("/profile")}
            >
              Retour à mon espace
            </button>

            <button
              className="submission-secondary-btn"
              onClick={() => window.print()}
            >
              Imprimer l'accusé de réception
            </button>
          </div>
        </div>
      </main>
    );
  }

  if (error && !event) {
    return (
      <main className="submission-page">
        <div className="submission-container">
          <div className="submission-card">
            <div className="submission-error">{error}</div>
            <button
              className="submission-secondary-btn"
              onClick={() => router.push("/auteur/soumission")}
            >
              Retour aux appels
            </button>
          </div>
        </div>
      </main>
    );
  }

  const themes = event?.callForPapers?.themes || [];

  return (
    <main className="submission-page">
      <div className="submission-container">
        <div className="submission-header">
          <span className="submission-eyebrow">ESPACE AUTEUR · CO-02</span>
          <h1>Soumission d'une communication</h1>
          <p>
            Complétez les informations de votre travail scientifique
            et joignez le document PDF complet.
          </p>
        </div>

        <div className="submission-event-banner">
          <span>Manifestation scientifique</span>
          <h2>{event.title}</h2>
          <p>
            Date limite :{" "}
            {event.callForPapers.submissionDeadline || "Non précisée"}
          </p>
        </div>

        <form className="submission-form" onSubmit={handleSubmit}>
          {error && (
            <div className="submission-error">{error}</div>
          )}

          <section className="submission-section">
            <h2>01. Informations de la communication</h2>

            <div className="submission-field">
              <label htmlFor="theme">Thème scientifique *</label>

              <select
                id="theme"
                name="theme"
                className="form-input"
                value={form.theme}
                onChange={handleChange}
                required
              >
                <option value="">Sélectionnez un thème</option>

                {themes.map((theme, index) => {
                  const value =
                    typeof theme === "string"
                      ? theme
                      : theme.title || theme.name || theme.label;

                  return (
                    <option key={index} value={value}>
                      {value}
                    </option>
                  );
                })}
              </select>
            </div>

            <div className="submission-field">
              <label htmlFor="title">Titre de la communication *</label>

              <input
                id="title"
                name="title"
                className="form-input"
                value={form.title}
                onChange={handleChange}
                placeholder="Saisissez le titre de votre communication"
                maxLength={300}
                required
              />
            </div>

            <div className="submission-field">
              <label htmlFor="abstract">Résumé *</label>

              <textarea
                id="abstract"
                name="abstract"
                className="form-input submission-textarea"
                value={form.abstract}
                onChange={handleChange}
                placeholder="Présentez le contexte, les objectifs, la méthodologie et les résultats..."
                rows={7}
                required
              />
            </div>

            <div className="submission-field">
              <label htmlFor="keywords">
                Mots-clés *
              </label>

              <input
                id="keywords"
                name="keywords"
                className="form-input"
                value={form.keywords}
                onChange={handleChange}
                placeholder="Ex : Intelligence artificielle, Sécurité, Réseaux"
                required
              />

              <small>Séparez les mots-clés par des virgules.</small>
            </div>
          </section>

          <section className="submission-section">
            <div className="submission-section-heading">
              <div>
                <h2>02. Auteurs et affiliations</h2>
                <p>
                  Ajoutez tous les auteurs de la communication et
                  leurs établissements.
                </p>
              </div>

              <button
                type="button"
                className="submission-add-btn"
                onClick={addAuthor}
              >
                + Ajouter un auteur
              </button>
            </div>

            {authors.map((author, index) => (
              <div className="author-form-card" key={index}>
                <div className="author-form-heading">
                  <strong>Auteur {index + 1}</strong>

                  {authors.length > 1 && (
                    <button
                      type="button"
                      className="author-remove-btn"
                      onClick={() => removeAuthor(index)}
                    >
                      Supprimer
                    </button>
                  )}
                </div>

                <div className="submission-field">
                  <label>Nom complet *</label>

                  <input
                    className="form-input"
                    value={author.name}
                    onChange={(e) =>
                      handleAuthorChange(index, "name", e.target.value)
                    }
                    placeholder="Nom et prénom"
                    required
                  />
                </div>

                <div className="submission-field">
                  <label>Email</label>

                  <input
                    type="email"
                    className="form-input"
                    value={author.email}
                    onChange={(e) =>
                      handleAuthorChange(index, "email", e.target.value)
                    }
                    placeholder="email@example.com"
                  />
                </div>

                <div className="submission-field">
                  <label>Affiliation *</label>

                  <input
                    className="form-input"
                    value={author.affiliation}
                    onChange={(e) =>
                      handleAuthorChange(
                        index,
                        "affiliation",
                        e.target.value
                      )
                    }
                    placeholder="Université, laboratoire, établissement..."
                    required
                  />
                </div>
              </div>
            ))}
          </section>

          <section className="submission-section">
            <h2>03. Document scientifique complet</h2>

            <div className="submission-upload">
              <div className="upload-symbol">PDF</div>

              <div>
                <strong>Déposer le PDF complet *</strong>
                <p>
                  Format accepté : PDF
                  {" · "}
                  Taille maximale :{" "}
                  {event.callForPapers.maxFileSizeMB || 10} MB
                </p>
              </div>

              <input
                type="file"
                accept=".pdf,application/pdf"
                onChange={handleFileChange}
                required
              />

              {pdfFile && (
                <div className="selected-file">
                  ✓ {pdfFile.name}
                  {" · "}
                  {(pdfFile.size / (1024 * 1024)).toFixed(2)} MB
                </div>
              )}
            </div>

            {event.callForPapers.instructions && (
              <div className="submission-instructions">
                <strong>Instructions de soumission</strong>
                <p>{event.callForPapers.instructions}</p>
              </div>
            )}
          </section>

          <div className="submission-footer">
            <p>
              Vérifiez toutes les informations avant de confirmer
              votre soumission.
            </p>

            <button
              type="submit"
              className="submission-primary-btn"
              disabled={submitting}
            >
              {submitting
                ? "Enregistrement en cours..."
                : "Soumettre ma communication"}
            </button>
          </div>
        </form>
      </div>
    </main>
  );
}
