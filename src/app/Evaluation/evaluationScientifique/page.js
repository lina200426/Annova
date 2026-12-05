
"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";

import Header from "@/components/layout/Header";
import Sidebar from "@/components/layout/Sidebar";

import {
  FileText,
  CalendarDays,
  Download,
  ShieldCheck,
  AlertTriangle,
  Save,
  Send,
  CheckCircle2,
  Clock,
  ArrowLeft,
  Info,
  X,
} from "lucide-react";

// =====================================
// DONNEES DEMO DE L'ARTICLE
// =====================================

const article = {
  reference: "SCI-2026-041",
  title: "Apprentissage fédéré pour les villes intelligentes",
  abstract:
    "Cet article présente une approche innovante basée sur l'apprentissage fédéré pour améliorer la gestion intelligente des villes. Il propose une architecture permettant de traiter les données distribuées tout en préservant la confidentialité.",
  keywords: [
    "Intelligence artificielle",
    "Smart Cities",
    "Apprentissage fédéré",
  ],
  event: "Conférence internationale des sciences et de l'innovation",
  deadline: "30 Avril 2026",
};

// =====================================
// CRITERES D'EVALUATION
// =====================================

const criteria = [
  {
    id: "originality",
    label: "Originalité",
    weight: 30,
    description: "Innovation et contribution scientifique de l'article.",
  },
  {
    id: "methodology",
    label: "Méthodologie",
    weight: 30,
    description: "Pertinence et rigueur de la méthode utilisée.",
  },
  {
    id: "results",
    label: "Résultats",
    weight: 25,
    description: "Qualité, validité et interprétation des résultats.",
  },
  {
    id: "clarity",
    label: "Clarté",
    weight: 15,
    description: "Organisation, rédaction et présentation scientifique.",
  },
];

const initialScores = {
  originality: "",
  methodology: "",
  results: "",
  clarity: "",
};

// =====================================
// PAGE
// =====================================

export default function EvaluationScientifique() {

  const [scores, setScores] = useState(initialScores);

  const [authorComments, setAuthorComments] = useState("");
  const [confidentialComments, setConfidentialComments] = useState("");

  const [recommendation, setRecommendation] = useState("");

  const [draftStatus, setDraftStatus] = useState("idle");
  const [submitStatus, setSubmitStatus] = useState(false);

  // MODALES
  const [confirmation, setConfirmation] = useState(false);
  const [draftConfirmation, setDraftConfirmation] = useState(false);

  const [submissionSuccess, setSubmissionSuccess] = useState(false);
  const [draftSuccess, setDraftSuccess] = useState(false);

  const [validationModal, setValidationModal] = useState({
    open: false,
    title: "",
    message: "",
    type: "warning",
  });

  // =====================================
  // CALCUL AUTOMATIQUE
  // =====================================

  const globalScore = useMemo(() => {

    const allCompleted = criteria.every(
      (item) => scores[item.id] !== ""
    );

    if (!allCompleted) return null;

    const total = criteria.reduce((sum, item) => {
      return sum + Number(scores[item.id]) * (item.weight / 100);
    }, 0);

    return total.toFixed(2);

  }, [scores]);

  // =====================================
  // SAUVEGARDE AUTOMATIQUE - DEMO
  // =====================================

  useEffect(() => {

    const timer = setTimeout(() => {
      setDraftStatus("saved");
    }, 1200);

    return () => clearTimeout(timer);

  }, [
    scores,
    authorComments,
    confidentialComments,
    recommendation,
  ]);

  // =====================================
  // FENETRE DE VALIDATION
  // =====================================

  function showValidation(title, message, type = "warning") {

    setValidationModal({
      open: true,
      title,
      message,
      type,
    });

  }

  function closeValidation() {

    setValidationModal({
      open: false,
      title: "",
      message: "",
      type: "warning",
    });

  }

  // =====================================
  // MODIFICATION DES NOTES
  // =====================================

  function handleScoreChange(id, value) {

    setScores((previous) => ({
      ...previous,
      [id]: value,
    }));

    setSubmitStatus(false);

  }

  // =====================================
  // BROUILLON
  // =====================================

  function handleSaveDraft() {

    if (submitStatus) return;

    setDraftConfirmation(true);

  }

  function confirmDraft() {

    setDraftConfirmation(false);

    setDraftStatus("saved");

    setDraftSuccess(true);

  }

  // =====================================
  // VALIDATION DE LA SOUMISSION
  // =====================================

  function handleSubmit() {

    if (submitStatus) return;

    // Vérifier les critères non remplis

    const missingCriteria = criteria.filter(
      (item) => scores[item.id] === ""
    );

    if (missingCriteria.length > 0) {

      const missingNames = missingCriteria
        .map((item) => item.label)
        .join(", ");

      showValidation(
        "Évaluation incomplète",
        `Veuillez attribuer une note aux critères suivants : ${missingNames}.`,
        "warning"
      );

      return;
    }

    // Vérifier les commentaires destinés aux auteurs

    if (!authorComments.trim()) {

      showValidation(
        "Commentaire manquant",
        "Veuillez ajouter un commentaire destiné aux auteurs avant de soumettre votre évaluation.",
        "warning"
      );

      return;
    }

    // Vérifier la recommandation

    if (!recommendation) {

      showValidation(
        "Recommandation manquante",
        "Veuillez sélectionner une recommandation scientifique : Acceptation, Révision mineure ou Refus.",
        "warning"
      );

      return;
    }

    // Toutes les vérifications sont réussies

    setConfirmation(true);

  }

  // =====================================
  // CONFIRMATION DE SOUMISSION
  // =====================================

  function confirmSubmission() {

    setConfirmation(false);

    setSubmitStatus(true);

    setDraftStatus("saved");

    setSubmissionSuccess(true);

  }

  // =====================================
  // RENDU
  // =====================================

  return (
    <>
      <Header />

      <div className="eval-layout">

        <Sidebar profile="external_evaluator" />

        <main className="review-main">

          {/* PAGE HEADER */}

          <div className="review-page-header">

            <div>

              <Link
                href="/Evaluation/dashboardEvaluation"
                className="review-back-link"
              >
                <ArrowLeft size={16} />
                Retour au dashboard
              </Link>

              <h1>Évaluation scientifique</h1>

              <p>
                Analysez l'article et soumettez votre
                recommandation au comité scientifique.
              </p>

            </div>

            <div className="review-status">
              <Clock size={16} />
              {submitStatus ? "Évaluation terminée" : "Évaluation en cours"}
            </div>

          </div>

          {/* ARTICLE INFORMATION */}

          <section className="review-card">

            <div className="review-section-title">

              <div className="review-icon">
                <FileText size={20} />
              </div>

              <div>
                <h2>Informations de l'article</h2>
                <p>Document scientifique à examiner</p>
              </div>

            </div>

            <div className="review-article-reference">
              Référence : {article.reference}
            </div>

            <h3 className="review-article-title">
              {article.title}
            </h3>

            <div className="review-article-meta">

              <span>
                <CalendarDays size={15} />
                {article.event}
              </span>

              <span>
                <Clock size={15} />
                Deadline : {article.deadline}
              </span>

            </div>

            <div className="review-abstract">

              <h4>Résumé</h4>

              <p>{article.abstract}</p>

            </div>

            <div className="review-keywords">

              <strong>Mots-clés :</strong>

              <div>
                {article.keywords.map((keyword) => (
                  <span key={keyword}>{keyword}</span>
                ))}
              </div>

            </div>

            <div className="review-pdf">

              <div className="review-pdf-icon">
                <FileText size={24} />
              </div>

              <div>
                <strong>Article scientifique</strong>
                <p>Document PDF anonymisé</p>
              </div>

              <button type="button" disabled>
                <Download size={16} />
                PDF à connecter
              </button>

            </div>

            <div className="review-anonymity">
              <ShieldCheck size={18} />
              Identité de l'auteur masquée conformément
              au principe du Double Blind.
            </div>

          </section>

          {/* EVALUATION CRITERIA */}

          <section className="review-card">

            <div className="review-section-title">

              <div className="review-icon">
                <CheckCircle2 size={20} />
              </div>

              <div>
                <h2>Grille d'évaluation</h2>

                <p>
                  Attribuez une note de 1 à 5 pour chaque critère.
                </p>
              </div>

            </div>

            <div className="review-scale-info">
              <Info size={17} />

              <span>
                1 = Insuffisant · 2 = Faible · 3 = Moyen ·
                4 = Bien · 5 = Excellent
              </span>
            </div>

            <div className="review-criteria-list">

              {criteria.map((item) => (

                <div className="review-criterion" key={item.id}>

                  <div className="review-criterion-info">

                    <strong>{item.label}</strong>

                    <p>{item.description}</p>

                    <span>Pondération : {item.weight}%</span>

                  </div>

                  <div className="review-score-select">

                    <label htmlFor={item.id}>
                      Note
                    </label>

                    <select
                      id={item.id}
                      value={scores[item.id]}
                      disabled={submitStatus}
                      onChange={(e) =>
                        handleScoreChange(item.id, e.target.value)
                      }
                    >

                      <option value="">-- /5 --</option>

                      {[1, 2, 3, 4, 5].map((number) => (
                        <option key={number} value={number}>
                          {number} / 5
                        </option>
                      ))}

                    </select>

                  </div>

                </div>

              ))}

            </div>

            <div className="review-total">

              <div>
                <span>Note globale pondérée</span>
                <p>Calcul automatique sur 5</p>
              </div>

              <strong>
                {globalScore !== null
                  ? `${globalScore} / 5`
                  : "-- / 5"}
              </strong>

            </div>

          </section>

          {/* COMMENTS */}

          <section className="review-card">

            <div className="review-section-title">

              <div className="review-icon">
                <FileText size={20} />
              </div>

              <div>
                <h2>Commentaires</h2>
                <p>Vos observations sur le travail scientifique</p>
              </div>

            </div>

            <div className="review-field">

              <label htmlFor="authorComments">
                Commentaires destinés aux auteurs
                <span className="required">*</span>
              </label>

              <p>
                Ces commentaires seront transmis aux auteurs
                de manière anonymisée.
              </p>

              <textarea
                id="authorComments"
                value={authorComments}
                disabled={submitStatus}
                onChange={(e) => setAuthorComments(e.target.value)}
                placeholder="Présentez les points forts, les points faibles et les suggestions d'amélioration..."
                maxLength={2000}
              />

              <span className="review-char-count">
                {authorComments.length} / 2000
              </span>

            </div>

            <div className="review-field">

              <label htmlFor="confidentialComments">
                Commentaires confidentiels au comité
              </label>

              <div className="review-private-info">
                <ShieldCheck size={15} />
                Visible uniquement par les membres autorisés
                du comité scientifique.
              </div>

              <textarea
                id="confidentialComments"
                value={confidentialComments}
                disabled={submitStatus}
                onChange={(e) =>
                  setConfidentialComments(e.target.value)
                }
                placeholder="Ajoutez vos observations confidentielles..."
                maxLength={2000}
              />

              <span className="review-char-count">
                {confidentialComments.length} / 2000
              </span>

            </div>

          </section>

          {/* RECOMMENDATION */}

          <section className="review-card">

            <div className="review-section-title">

              <div className="review-icon">
                <CheckCircle2 size={20} />
              </div>

              <div>
                <h2>Recommandation</h2>

                <p>
                  Sélectionnez votre recommandation scientifique.
                  La décision finale appartient au comité.
                </p>
              </div>

            </div>

            <div className="review-recommendations">

              <label className={recommendation === "accept" ? "selected" : ""}>

                <input
                  type="radio"
                  name="recommendation"
                  value="accept"
                  disabled={submitStatus}
                  checked={recommendation === "accept"}
                  onChange={(e) => setRecommendation(e.target.value)}
                />

                <CheckCircle2 size={21} />

                <div>
                  <strong>Acceptation</strong>
                  <p>Article recommandé pour acceptation.</p>
                </div>

              </label>

              <label className={recommendation === "revision" ? "selected" : ""}>

                <input
                  type="radio"
                  name="recommendation"
                  value="revision"
                  disabled={submitStatus}
                  checked={recommendation === "revision"}
                  onChange={(e) => setRecommendation(e.target.value)}
                />

                <Clock size={21} />

                <div>
                  <strong>Révision mineure</strong>
                  <p>Des corrections sont nécessaires.</p>
                </div>

              </label>

              <label className={recommendation === "reject" ? "selected" : ""}>

                <input
                  type="radio"
                  name="recommendation"
                  value="reject"
                  disabled={submitStatus}
                  checked={recommendation === "reject"}
                  onChange={(e) => setRecommendation(e.target.value)}
                />

                <AlertTriangle size={21} />

                <div>
                  <strong>Refus</strong>
                  <p>Article non recommandé pour acceptation.</p>
                </div>

              </label>

            </div>

          </section>

          {/* FINAL ACTIONS */}

          <div className="review-footer">

            <div className="review-save-status">

              <Save size={16} />

              {draftStatus === "saved"
                ? "Modifications prises en compte (démo)"
                : "Modifications en cours..."}

            </div>

            <div className="review-actions">

              <button
                type="button"
                className="review-draft-btn"
                onClick={handleSaveDraft}
                disabled={submitStatus}
              >
                <Save size={17} />
                Enregistrer comme brouillon
              </button>

              <button
                type="button"
                className="review-submit-btn"
                onClick={handleSubmit}
                disabled={submitStatus}
              >
                <Send size={17} />
                Soumettre l'évaluation
              </button>

            </div>

          </div>

          {/* =====================================
              MODAL DE VALIDATION
          ===================================== */}

          {validationModal.open && (

            <div className="review-modal-overlay">

              <div className="review-modal">

                <div className="review-modal-icon">
                  <AlertTriangle size={26} />
                </div>

                <h2>{validationModal.title}</h2>

                <p>{validationModal.message}</p>

                <div className="review-modal-actions">

                  <button
                    type="button"
                    className="review-submit-btn"
                    onClick={closeValidation}
                  >
                    Compris
                  </button>

                </div>

              </div>

            </div>

          )}

          {/* =====================================
              MODAL CONFIRMATION BROUILLON
          ===================================== */}

          {draftConfirmation && (

            <div className="review-modal-overlay">

              <div className="review-modal">

                <div className="review-modal-icon">
                  <Save size={25} />
                </div>

                <h2>Enregistrer le brouillon ?</h2>

                <p>
                  Voulez-vous enregistrer votre évaluation
                  comme brouillon ? Vous pourrez la compléter
                  ultérieurement.
                </p>

                <div className="review-modal-actions">

                  <button
                    type="button"
                    className="review-draft-btn"
                    onClick={() => setDraftConfirmation(false)}
                  >
                    Annuler
                  </button>

                  <button
                    type="button"
                    className="review-submit-btn"
                    onClick={confirmDraft}
                  >
                    <Save size={16} />
                    Confirmer
                  </button>

                </div>

              </div>

            </div>

          )}

          {/* =====================================
              MODAL SUCCES BROUILLON
          ===================================== */}

          {draftSuccess && (

            <div className="review-modal-overlay">

              <div className="review-modal">

                <div className="review-modal-icon">
                  <CheckCircle2 size={28} />
                </div>

                <h2>Brouillon enregistré !</h2>

                <p>
                  Votre évaluation a été enregistrée
                  comme brouillon avec succès.
                  Vous pourrez la compléter ultérieurement.
                </p>

                <div className="review-modal-actions">

                  <button
                    type="button"
                    className="review-submit-btn"
                    onClick={() => setDraftSuccess(false)}
                  >
                    Terminer
                  </button>

                </div>

              </div>

            </div>

          )}

          {/* =====================================
              MODAL CONFIRMATION SOUMISSION
          ===================================== */}

          {confirmation && (

            <div className="review-modal-overlay">

              <div className="review-modal">

                <div className="review-modal-icon">
                  <Send size={25} />
                </div>

                <h2>Confirmer la soumission ?</h2>

                <p>
                  Vous êtes sur le point de soumettre votre
                  évaluation au comité scientifique.

                  Vérifiez vos notes et vos commentaires
                  avant de confirmer.
                </p>

                <div className="review-modal-actions">

                  <button
                    type="button"
                    className="review-draft-btn"
                    onClick={() => setConfirmation(false)}
                  >
                    Annuler
                  </button>

                  <button
                    type="button"
                    className="review-submit-btn"
                    onClick={confirmSubmission}
                  >
                    <Send size={16} />
                    Confirmer
                  </button>

                </div>

              </div>

            </div>

          )}

          {/* =====================================
              MODAL SUCCES SOUMISSION
          ===================================== */}

          {submissionSuccess && (

            <div className="review-modal-overlay">

              <div className="review-modal">

                <div className="review-modal-icon">
                  <CheckCircle2 size={28} />
                </div>

                <h2>Évaluation soumise !</h2>

                <p>
                  Votre évaluation a été soumise avec succès
                  au comité scientifique.

                  Merci pour votre contribution à
                  l'évaluation scientifique.
                </p>

                <div className="review-modal-actions">

                  <button
                    type="button"
                    className="review-submit-btn"
                    onClick={() => setSubmissionSuccess(false)}
                  >
                    Terminer
                  </button>

                </div>

              </div>

            </div>

          )}

        </main>

      </div>
    </>
  );
}
