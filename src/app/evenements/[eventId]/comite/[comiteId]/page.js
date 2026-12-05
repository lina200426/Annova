"use client";

import { useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import Link from "next/link";

import { onAuthStateChanged } from "firebase/auth";
import {
  deleteDoc,
  doc,
  getDoc,
  serverTimestamp,
  updateDoc,
} from "firebase/firestore";

import { auth, db } from "@/lib/firebase";
import Header from "@/components/layout/Header";
import Sidebar from "@/components/layout/Sidebar";
import useLanguage from "@/lib/useLanguage";

const copy = {
  fr: {
    loading: "Chargement des informations du membre...",
    eventMissing: "Cet événement n'existe pas.",
    memberMissing: "Ce membre n'existe pas.",
    loadError:
      "Impossible de charger les informations du membre.",
    updateError: "Impossible de modifier ce membre.",
    required: "Veuillez remplir tous les champs obligatoires.",
    invalidEmail: "Veuillez saisir une adresse email valide.",
    eventNotFound: "Événement introuvable.",
    notAllowedUpdate:
      "Vous n'êtes pas autorisé à modifier ce comité.",
    memberGone: "Ce membre n'existe plus.",
    updated:
      "Les informations du membre ont été mises à jour.",
    notAllowedDelete:
      "Vous n'êtes pas autorisé à supprimer ce membre.",
    deleteError: "Impossible de supprimer ce membre.",
    confirmDelete: (name) =>
      `Voulez-vous vraiment supprimer ${name} du comité scientifique ?`,
    notFoundOrUnauthorized:
      "Membre introuvable ou accès non autorisé.",
    backCommittee: "← Retour au comité",
    backCommitteeLong: "← Retour au comité scientifique",
    pageLabel: "MODIFICATION D'UN MEMBRE",
    smallLabel: "GESTION DU COMITÉ SCIENTIFIQUE",
    title: "Modifier un membre",
    intro:
      "Modifiez les informations et les responsabilités de ce membre au sein du comité scientifique.",
    information: "INFORMATIONS",
    editHint:
      "Modifiez les champs nécessaires puis enregistrez.",
    statusActive: "Actif",
    statusInactive: "Inactif",
    fullName: "Nom complet *",
    email: "Adresse email *",
    affiliation: "Université / Institution *",
    speciality: "Spécialité scientifique *",
    role: "Rôle dans le comité *",
    roleOptions: {
      evaluateur: "Évaluateur",
      president: "Président",
      rapporteur: "Rapporteur",
      membre: "Membre",
    },
    status: "Statut *",
    saving: "Enregistrement...",
    save: "Enregistrer les modifications",
    deleting: "Suppression...",
    delete: "Supprimer ce membre",
  },
  en: {
    loading: "Loading the member information...",
    eventMissing: "This event does not exist.",
    memberMissing: "This member does not exist.",
    loadError: "Unable to load the member information.",
    updateError: "Unable to edit this member.",
    required: "Please fill in all required fields.",
    invalidEmail: "Please enter a valid email address.",
    eventNotFound: "Event not found.",
    notAllowedUpdate:
      "You are not allowed to edit this committee.",
    memberGone: "This member no longer exists.",
    updated: "The member information was updated.",
    notAllowedDelete:
      "You are not allowed to delete this member.",
    deleteError: "Unable to delete this member.",
    confirmDelete: (name) =>
      `Do you really want to remove ${name} from the scientific committee?`,
    notFoundOrUnauthorized: "Member not found or unauthorized access.",
    backCommittee: "← Back to the committee",
    backCommitteeLong: "← Back to the scientific committee",
    pageLabel: "EDIT A MEMBER",
    smallLabel: "SCIENTIFIC COMMITTEE MANAGEMENT",
    title: "Edit a member",
    intro:
      "Edit the information and responsibilities of this member within the scientific committee.",
    information: "INFORMATION",
    editHint: "Edit the necessary fields then save.",
    statusActive: "Active",
    statusInactive: "Inactive",
    fullName: "Full name *",
    email: "Email address *",
    affiliation: "University / Institution *",
    speciality: "Scientific speciality *",
    role: "Committee role *",
    roleOptions: {
      evaluateur: "Evaluator",
      president: "President",
      rapporteur: "Rapporteur",
      membre: "Member",
    },
    status: "Status *",
    saving: "Saving...",
    save: "Save changes",
    deleting: "Deleting...",
    delete: "Delete this member",
  },
};

export default function EditCommitteeMemberPage() {
  const { eventId, comiteId } = useParams();
  const router = useRouter();
  const { language } = useLanguage();
  const t = copy[language === "en" ? "en" : "fr"];

  const [user, setUser] = useState(null);
  const [member, setMember] = useState(null);

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [deleting, setDeleting] = useState(false);

  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const [form, setForm] = useState({
    fullName: "",
    email: "",
    affiliation: "",
    speciality: "",
    role: "evaluateur",
    status: "active",
  });

  // 1. Authentification + vérification du propriétaire + chargement du membre
  useEffect(() => {
    if (!eventId || !comiteId) return;

    let cancelled = false;

    const unsubscribe = onAuthStateChanged(
      auth,
      async (currentUser) => {
        if (!currentUser) {
          router.replace("/auth");
          return;
        }

        setUser(currentUser);

        try {
          const eventRef = doc(db, "events", eventId);
          const eventSnap = await getDoc(eventRef);

          if (cancelled) return;

          if (!eventSnap.exists()) {
            setError(t.eventMissing);
            setLoading(false);
            return;
          }

          if (eventSnap.data().createdBy !== currentUser.uid) {
            router.replace("/unauthorized");
            return;
          }

          const memberRef = doc(
            db,
            "events",
            eventId,
            "committee",
            comiteId
          );

          const memberSnap = await getDoc(memberRef);

          if (cancelled) return;

          if (!memberSnap.exists()) {
            setError(t.memberMissing);
            setLoading(false);
            return;
          }

          const memberData = memberSnap.data();

          setMember({
            id: memberSnap.id,
            ...memberData,
          });

          setForm({
            fullName: memberData.fullName || "",
            email: memberData.email || "",
            affiliation: memberData.affiliation || "",
            speciality: memberData.speciality || "",
            role: memberData.role || "evaluateur",
            status: memberData.status || "active",
          });

          setLoading(false);
        } catch (err) {
          console.error("Erreur chargement membre:", err);
          if (!cancelled) {
            setError(t.loadError);
            setLoading(false);
          }
        }
      }
    );

    return () => {
      cancelled = true;
      unsubscribe();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [eventId, comiteId, router]);

  // 2. Modification des champs
  const handleChange = (e) => {
    const { name, value } = e.target;

    setForm((previous) => ({
      ...previous,
      [name]: value,
    }));
  };

  // 3. Enregistrement des modifications
  const handleUpdate = async (e) => {
    e.preventDefault();

    setError("");
    setSuccess("");

    if (!user || !member) {
      setError(t.updateError);
      return;
    }

    const fullName = form.fullName.trim();
    const email = form.email.trim().toLowerCase();
    const affiliation = form.affiliation.trim();
    const speciality = form.speciality.trim();

    if (!fullName || !email || !affiliation || !speciality) {
      setError(t.required);
      return;
    }

    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

    if (!emailRegex.test(email)) {
      setError(t.invalidEmail);
      return;
    }

    try {
      setSaving(true);

      // Vérifier à nouveau que l'utilisateur est propriétaire de l'événement
      const eventRef = doc(db, "events", eventId);
      const eventSnap = await getDoc(eventRef);

      if (!eventSnap.exists()) {
        throw new Error(t.eventNotFound);
      }

      if (eventSnap.data().createdBy !== user.uid) {
        throw new Error(t.notAllowedUpdate);
      }

      const memberRef = doc(
        db,
        "events",
        eventId,
        "committee",
        comiteId
      );

      const memberSnap = await getDoc(memberRef);

      if (!memberSnap.exists()) {
        throw new Error(t.memberGone);
      }

      await updateDoc(memberRef, {
        fullName,
        email,
        affiliation,
        speciality,
        role: form.role,
        status: form.status,
        updatedAt: serverTimestamp(),
      });

      setSuccess(t.updated);

      setMember((previous) => ({
        ...previous,
        fullName,
        email,
        affiliation,
        speciality,
        role: form.role,
        status: form.status,
      }));
    } catch (err) {
      console.error("Erreur modification membre:", err);
      setError(err.message || t.updateError);
    } finally {
      setSaving(false);
    }
  };

  // 4. Suppression du membre
  const handleDelete = async () => {
    if (!user || !member) return;

    const confirmed = window.confirm(
      t.confirmDelete(member.fullName)
    );

    if (!confirmed) return;

    setError("");
    setSuccess("");

    try {
      setDeleting(true);

      // Vérification du propriétaire avant suppression
      const eventRef = doc(db, "events", eventId);
      const eventSnap = await getDoc(eventRef);

      if (!eventSnap.exists()) {
        throw new Error(t.eventNotFound);
      }

      if (eventSnap.data().createdBy !== user.uid) {
        throw new Error(t.notAllowedDelete);
      }

      const memberRef = doc(
        db,
        "events",
        eventId,
        "committee",
        comiteId
      );

      await deleteDoc(memberRef);

      router.push(`/evenements/${eventId}/comite`);
    } catch (err) {
      console.error("Erreur suppression membre:", err);
      setError(err.message || t.deleteError);
      setDeleting(false);
    }
  };

  if (loading) {
    return (
      <main className="committee-page">
        <div className="committee-container">
          <div className="committee-loading">{t.loading}</div>
        </div>
      </main>
    );
  }

  if (!member) {
    return (
      <main className="committee-page">
        <Header variant="dashboard" onBack={() => router.back()} />
        <Sidebar />

        <div className="committee-container">
          <div className="committee-alert committee-alert-error">
            {error || t.notFoundOrUnauthorized}
          </div>

          <Link
            href={`/evenements/${eventId}/comite`}
            className="committee-back-link"
          >
            {t.backCommittee}
          </Link>
        </div>
      </main>
    );
  }

  return (
    <main className="committee-page">
      <Header variant="dashboard" onBack={() => router.back()} />
      <Sidebar />

      <div className="committee-container">

        {/* Navigation */}
        <div className="committee-topbar">
          <Link
            href={`/evenements/${eventId}/comite`}
            className="committee-back-link"
          >
            {t.backCommitteeLong}
          </Link>

          <span className="committee-page-label">{t.pageLabel}</span>
        </div>

        {/* Title */}
        <section className="committee-event-card">
          <div>
            <span className="committee-small-label">
              {t.smallLabel}
            </span>

            <h1>{t.title}</h1>

            <p>{t.intro}</p>
          </div>

          <div className="committee-event-icon">
            <span>✎</span>
          </div>
        </section>

        {/* Member form */}
        <section className="committee-panel committee-edit-panel">
          <div className="committee-section-heading">
            <div>
              <span className="committee-small-label">
                {t.information}
              </span>
              <h2>{member.fullName}</h2>
              <p>{t.editHint}</p>
            </div>

            <span
              className={`committee-status ${
                form.status === "active"
                  ? "is-active"
                  : "is-inactive"
              }`}
            >
              {form.status === "active"
                ? t.statusActive
                : t.statusInactive}
            </span>
          </div>

          {error && (
            <div className="committee-alert committee-alert-error">
              {error}
            </div>
          )}

          {success && (
            <div className="committee-alert committee-alert-success">
              {success}
            </div>
          )}

          <form onSubmit={handleUpdate} className="committee-form">
            <div className="committee-form-grid">

              <div className="committee-field">
                <label htmlFor="fullName">{t.fullName}</label>
                <input
                  id="fullName"
                  name="fullName"
                  type="text"
                  value={form.fullName}
                  onChange={handleChange}
                  required
                />
              </div>

              <div className="committee-field">
                <label htmlFor="email">{t.email}</label>
                <input
                  id="email"
                  name="email"
                  type="email"
                  value={form.email}
                  onChange={handleChange}
                  required
                />
              </div>

              <div className="committee-field">
                <label htmlFor="affiliation">{t.affiliation}</label>
                <input
                  id="affiliation"
                  name="affiliation"
                  type="text"
                  value={form.affiliation}
                  onChange={handleChange}
                  required
                />
              </div>

              <div className="committee-field">
                <label htmlFor="speciality">{t.speciality}</label>
                <input
                  id="speciality"
                  name="speciality"
                  type="text"
                  value={form.speciality}
                  onChange={handleChange}
                  required
                />
              </div>

              <div className="committee-field">
                <label htmlFor="role">{t.role}</label>
                <select
                  id="role"
                  name="role"
                  value={form.role}
                  onChange={handleChange}
                >
                  {Object.entries(t.roleOptions).map(([value, label]) => (
                    <option key={value} value={value}>
                      {label}
                    </option>
                  ))}
                </select>
              </div>

              <div className="committee-field">
                <label htmlFor="status">{t.status}</label>
                <select
                  id="status"
                  name="status"
                  value={form.status}
                  onChange={handleChange}
                >
                  <option value="active">{t.statusActive}</option>
                  <option value="inactive">{t.statusInactive}</option>
                </select>
              </div>

            </div>

            <div className="committee-form-actions">
              <button
                type="submit"
                className="committee-primary-button"
                disabled={saving || deleting}
              >
                {saving ? t.saving : t.save}
              </button>

              <button
                type="button"
                className="committee-danger-button"
                onClick={handleDelete}
                disabled={saving || deleting}
              >
                {deleting ? t.deleting : t.delete}
              </button>
            </div>
          </form>
        </section>

      </div>
    </main>
  );
}
