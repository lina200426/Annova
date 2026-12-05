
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

export default function EditCommitteeMemberPage() {
  const { eventId, comiteId } = useParams();
  const router = useRouter();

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

    const unsubscribe = onAuthStateChanged(auth, async (currentUser) => {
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
          setError("Cet événement n'existe pas.");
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
          setError("Ce membre n'existe pas.");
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
          setError("Impossible de charger les informations du membre.");
          setLoading(false);
        }
      }
    });

    return () => {
      cancelled = true;
      unsubscribe();
    };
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
      setError("Impossible de modifier ce membre.");
      return;
    }

    const fullName = form.fullName.trim();
    const email = form.email.trim().toLowerCase();
    const affiliation = form.affiliation.trim();
    const speciality = form.speciality.trim();

    if (!fullName || !email || !affiliation || !speciality) {
      setError("Veuillez remplir tous les champs obligatoires.");
      return;
    }

    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

    if (!emailRegex.test(email)) {
      setError("Veuillez saisir une adresse email valide.");
      return;
    }

    try {
      setSaving(true);

      // Vérifier à nouveau que l'utilisateur est propriétaire de l'événement
      const eventRef = doc(db, "events", eventId);
      const eventSnap = await getDoc(eventRef);

      if (!eventSnap.exists()) {
        throw new Error("Événement introuvable.");
      }

      if (eventSnap.data().createdBy !== user.uid) {
        throw new Error("Vous n'êtes pas autorisé à modifier ce comité.");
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
        throw new Error("Ce membre n'existe plus.");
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

      setSuccess("Les informations du membre ont été mises à jour.");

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
      setError(err.message || "Impossible de modifier ce membre.");
    } finally {
      setSaving(false);
    }
  };

  // 4. Suppression du membre
  const handleDelete = async () => {
    if (!user || !member) return;

    const confirmed = window.confirm(
      `Voulez-vous vraiment supprimer ${member.fullName} du comité scientifique ?`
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
        throw new Error("Événement introuvable.");
      }

      if (eventSnap.data().createdBy !== user.uid) {
        throw new Error("Vous n'êtes pas autorisé à supprimer ce membre.");
      }

      const memberRef = doc(
        db,
        "events",
        eventId,
        "committee",
        comiteId
      );

      await deleteDoc(memberRef);

      router.push(
        `/organisateur/manifestations/${eventId}/comite`
      );
    } catch (err) {
      console.error("Erreur suppression membre:", err);
      setError(err.message || "Impossible de supprimer ce membre.");
      setDeleting(false);
    }
  };

  if (loading) {
    return (
      <main className="committee-page">
        <div className="committee-container">
          <div className="committee-loading">
            Chargement des informations du membre...
          </div>
        </div>
      </main>
    );
  }

  if (!member) {
    return (
      <main className="committee-page">
        <div className="committee-container">
          <div className="committee-alert committee-alert-error">
            {error || "Membre introuvable ou accès non autorisé."}
          </div>

          <Link
            href={`/organisateur/manifestations/${eventId}/comite`}
            className="committee-back-link"
          >
            ← Retour au comité
          </Link>
        </div>
      </main>
    );
  }

  return (
    <main className="committee-page">
      <div className="committee-container">

        {/* Navigation */}
        <div className="committee-topbar">
          <Link
            href={`/organisateur/manifestations/${eventId}/comite`}
            className="committee-back-link"
          >
            ← Retour au comité scientifique
          </Link>

          <span className="committee-page-label">
            MODIFICATION D'UN MEMBRE
          </span>
        </div>

        {/* Title */}
        <section className="committee-event-card">
          <div>
            <span className="committee-small-label">
              GESTION DU COMITÉ SCIENTIFIQUE
            </span>

            <h1>Modifier un membre</h1>

            <p>
              Modifiez les informations et les responsabilités de ce membre
              au sein du comité scientifique.
            </p>
          </div>

          <div className="committee-event-icon">
            <span>✎</span>
          </div>
        </section>

        {/* Member form */}
        <section className="committee-panel committee-edit-panel">
          <div className="committee-section-heading">
            <div>
              <span className="committee-small-label">INFORMATIONS</span>
              <h2>{member.fullName}</h2>
              <p>Modifiez les champs nécessaires puis enregistrez.</p>
            </div>

            <span
              className={`committee-status ${
                form.status === "active" ? "is-active" : "is-inactive"
              }`}
            >
              {form.status === "active" ? "Actif" : "Inactif"}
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
                <label htmlFor="fullName">Nom complet *</label>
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
                <label htmlFor="email">Adresse email *</label>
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
                <label htmlFor="affiliation">Université / Institution *</label>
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
                <label htmlFor="speciality">Spécialité scientifique *</label>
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
                <label htmlFor="role">Rôle dans le comité *</label>
                <select
                  id="role"
                  name="role"
                  value={form.role}
                  onChange={handleChange}
                >
                  <option value="evaluateur">Évaluateur</option>
                  <option value="president">Président</option>
                  <option value="rapporteur">Rapporteur</option>
                  <option value="membre">Membre</option>
                </select>
              </div>

              <div className="committee-field">
                <label htmlFor="status">Statut *</label>
                <select
                  id="status"
                  name="status"
                  value={form.status}
                  onChange={handleChange}
                >
                  <option value="active">Actif</option>
                  <option value="inactive">Inactif</option>
                </select>
              </div>

            </div>

            <div className="committee-form-actions">
              <button
                type="submit"
                className="committee-primary-button"
                disabled={saving || deleting}
              >
                {saving ? "Enregistrement..." : "Enregistrer les modifications"}
              </button>

              <button
                type="button"
                className="committee-danger-button"
                onClick={handleDelete}
                disabled={saving || deleting}
              >
                {deleting ? "Suppression..." : "Supprimer ce membre"}
              </button>
            </div>
          </form>
        </section>

      </div>
    </main>
  );
}
