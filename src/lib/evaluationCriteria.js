export const DEFAULT_EVALUATION_CRITERIA = [
  {
    id: "originality",
    fr: "Originalité et pertinence",
    en: "Originality and relevance",
    weight: 20,
  },
  {
    id: "methodology",
    fr: "Rigueur méthodologique",
    en: "Methodological rigour",
    weight: 25,
  },
  {
    id: "results",
    fr: "Résultats et contribution",
    en: "Results and contribution",
    weight: 25,
  },
  {
    id: "writing",
    fr: "Qualité de rédaction",
    en: "Writing quality",
    weight: 15,
  },
  {
    id: "relevance",
    fr: "Adéquation au thème de l'appel",
    en: "Fit with the call topic",
    weight: 15,
  },
];

export const EVALUATION_RECOMMENDATIONS = [
  { id: "accept", fr: "Accepter", en: "Accept" },
  { id: "minor_revision", fr: "Révision mineure", en: "Minor revision" },
  { id: "major_revision", fr: "Révision majeure", en: "Major revision" },
  { id: "reject", fr: "Refuser", en: "Reject" },
];

export function computeWeightedScore(scores, criteria = DEFAULT_EVALUATION_CRITERIA) {
  let total = 0;
  let weightSum = 0;

  for (const criterion of criteria) {
    const raw = Number(scores?.[criterion.id]);

    if (!Number.isFinite(raw)) continue;

    total += Math.min(Math.max(raw, 0), 20) * criterion.weight;
    weightSum += criterion.weight;
  }

  if (weightSum === 0) return 0;

  return Math.round((total / weightSum) * 100) / 100;
}

export function getCriteriaForEvent(event) {
  const configured = event?.evaluationCriteria;

  if (Array.isArray(configured) && configured.length > 0) {
    const normalized = configured
      .filter((criterion) => criterion && criterion.id && criterion.weight)
      .map((criterion) => ({
        id: String(criterion.id),
        fr: criterion.fr || criterion.label || criterion.id,
        en: criterion.en || criterion.label || criterion.id,
        weight: Number(criterion.weight) || 0,
      }));

    if (normalized.length > 0) {
      return normalized;
    }
  }

  return DEFAULT_EVALUATION_CRITERIA;
}
