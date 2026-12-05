
"use client";

import { useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import Link from "next/link";

import { onAuthStateChanged } from "firebase/auth";
import {
  addDoc,
  collection,
  doc,
  getDoc,
  onSnapshot,
  orderBy,
  query,
  serverTimestamp,
} from "firebase/firestore";

import { auth, db } from "@/lib/firebase";

export default function CommitteePage() {
  const { eventId } = useParams();
  const router = useRouter();

  const [user, setUser] = useState(null);
  const [event, setEvent] = useState(null);
  const [members, setMembers] = useState([]);

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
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

  // 1. Vérification de l'authentification et du propriétaire de l'événement
  useEffect(() => {
    if (!eventId) return;

    let unsubscribeMembers = null;
    let cancelled = false;

    const unsubscribeAuth = onAuthStateChanged(auth, async (currentUser) => {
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

        const eventData = eventSnap.data();

        if (eventData.createdBy !== currentUser.uid) {
          router.replace("/unauthorized");
          return;
        }

        setEvent({
          id: eventSnap.id,
          ...eventData,
        });

        // 2. Récupération en temps réel des membres du comité
        const membersRef = collection(
          db,
          "events",
          eventId,
          "committee"
        );

        const membersQuery = query(
          membersRef,
          orderBy("createdAt", "desc")
        );

        unsubscribeMembers = onSnapshot(
          membersQuery,
          (snapshot) => {
            setMembers(
              snapshot.docs.map((memberDoc) => ({
                id: memberDoc.id,
                ...memberDoc.data(),
              }))
            );

            setLoading(false);
          },
          (err) => {
            console.error("Erreur chargement comité:", err);
            setError("Impossible de charger les membres du comité.");
            setLoading(false);
          }
        );
      } catch (err) {
        console.error(err);
        setError("Une erreur est survenue lors du chargement.");
        setLoading(false);
      }
    });

    return () => {
      cancelled = true;
      unsubscribeAuth();
      if (unsubscribeMembers) unsubscribeMembers();
    };
  }, [eventId, router]);

  // 3. Mise à jour des champs du formulaire
  const handleChange = (e) => {
    const { name, value } = e.target;

    setForm((previous) => ({
      ...previous,
      [name]: value,
    }));
  };

  // 4. Ajout d'un membre
  const handleSubmit = async (e) => {
    e.preventDefault();

    setError("");
    setSuccess("");

    if (!user || !event) {
      setError("Vous devez être connecté pour effectuer cette opération.");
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

      // Vérification supplémentaire avant l'écriture
      const eventSnap = await getDoc(doc(db, "events", eventId));

      if (!eventSnap.exists()) {
        throw new Error("Événement introuvable.");
      }

      if (eventSnap.data().createdBy !== user.uid) {
        throw new Error("Vous n'êtes pas autorisé à gérer ce comité.");
      }

      const membersRef = collection(
        db,
        "events",
        eventId,
        "committee"
      );

      // Éviter d'ajouter deux fois le même email
      const existingMember = members.find(
        (member) => member.email?.toLowerCase() === email
      );

      if (existingMember) {
        throw new Error("Cette adresse email existe déjà dans le comité.");
      }

      await addDoc(membersRef, {
        fullName,
        email,
        affiliation,
        speciality,
        role: form.role,
        status: form.status,
        createdBy: user.uid,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });

      setForm({
        fullName: "",
        email: "",
        affiliation: "",
        speciality: "",
        role: "evaluateur",
        status: "active",
      });

      setSuccess("Le membre a été ajouté avec succès.");
    } catch (err) {
      console.error("Erreur ajout membre:", err);
      setError(err.message || "Impossible d'ajouter ce membre.");
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <main className="committee-page">
        <div className="committee-container">
          <div className="committee-loading">
            Chargement du comité scientifique...
          </div>
        </div>
      </main>
    );
  }

  if (!event) {
    return (
      <main className="committee-page">
        <div className="committee-container">
          <div className="committee-alert committee-alert-error">
            {error || "Événement introuvable ou accès non autorisé."}
          </div>

          <Link
            href="/organisateur/manifestations"
            className="committee-back-link"
          >
            ← Retour aux manifestations
          </Link>
        </div>
      </main>
    );
  }

  return (
    <main className="committee-page">
      <div className="committee-container">

        {/* Header */}
        <div className="committee-topbar">
          <Link
            href={`/organisateur/manifestations/${eventId}`}
            className="committee-back-link"
          >
            ← Retour à l'événement
          </Link>

          <span className="committee-page-label">
            GESTION DU COMITÉ SCIENTIFIQUE
          </span>
        </div>

        {/* Event information */}
        <section className="committee-event-card">
          <div>
            <span className="committee-small-label">
              MANIFESTATION SCIENTIFIQUE
            </span>

            <h1>{event.title || "Événement sans titre"}</h1>

            <p>
              Gérez les membres responsables de l'évaluation scientifique
              des soumissions de cet événement.
            </p>
          </div>

          <div className="committee-event-icon">
            <span>✦</span>
          </div>
        </section>

        {/* Statistics */}
        <section className="committee-stats">
          <div className="committee-stat-card">
            <span className="committee-stat-icon">👥</span>
            <div>
              <strong>{members.length}</strong>
              <p>Total des membres</p>
            </div>
          </div>

          <div className="committee-stat-card">
            <span className="committee-stat-icon">✓</span>
            <div>
              <strong>
                {members.filter((member) => member.status === "active").length}
              </strong>
              <p>Membres actifs</p>
            </div>
          </div>

          <div className="committee-stat-card">
            <span className="committee-stat-icon">📋</span>
            <div>
              <strong>
                {members.filter((member) => member.role === "president").length}
              </strong>
              <p>Présidents</p>
            </div>
          </div>
        </section>

        {/* Add member form */}
        <section className="committee-panel">
          <div className="committee-section-heading">
            <div>
              <span className="committee-small-label">NOUVEAU MEMBRE</span>
              <h2>Ajouter un membre</h2>
              <p>
                Saisissez les informations du membre à intégrer au comité.
              </p>
            </div>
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

          <form onSubmit={handleSubmit} className="committee-form">
            <div className="committee-form-grid">

              <div className="committee-field">
                <label htmlFor="fullName">Nom complet *</label>
                <input
                  id="fullName"
                  name="fullName"
                  type="text"
                  value={form.fullName}
                  onChange={handleChange}
                  placeholder="Ex : Ahmed Benali"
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
                  placeholder="exemple@universite.dz"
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
                  placeholder="Ex : Université Badji Mokhtar"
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
                  placeholder="Ex : Informatique, Réseaux..."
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
                disabled={saving}
              >
                {saving ? "Ajout en cours..." : "+ Ajouter le membre"}
              </button>
            </div>
          </form>
        </section>

        {/* Members list */}
        <section className="committee-panel">
          <div className="committee-section-heading committee-list-heading">
            <div>
              <span className="committee-small-label">ÉQUIPE SCIENTIFIQUE</span>
              <h2>Les membres du comité</h2>
              <p>Liste des membres associés à cette manifestation.</p>
            </div>

            <span className="committee-count">
              {members.length} membre(s)
            </span>
          </div>

          {members.length === 0 ? (
            <div className="committee-empty">
              <div className="committee-empty-icon">♧</div>
              <h3>Aucun membre pour le moment</h3>
              <p>
                Ajoutez les premiers membres du comité scientifique avec
                le formulaire ci-dessus.
              </p>
            </div>
          ) : (
            <div className="committee-members-grid">
              {members.map((member) => (
                <article className="committee-member-card" key={member.id}>
                  <div className="committee-member-top">
                    <div className="committee-avatar">
                      {member.fullName?.charAt(0)?.toUpperCase() || "M"}
                    </div>

                    <span
                      className={`committee-status ${
                        member.status === "active"
                          ? "is-active"
                          : "is-inactive"
                      }`}
                    >
                      {member.status === "active" ? "Actif" : "Inactif"}
                    </span>
                  </div>

                  <h3>{member.fullName}</h3>
                  <p className="committee-member-email">{member.email}</p>

                  <div className="committee-member-details">
                    <p>
                      <strong>Institution :</strong>{" "}
                      {member.affiliation}
                    </p>

                    <p>
                      <strong>Spécialité :</strong>{" "}
                      {member.speciality}
                    </p>

                    <p>
                      <strong>Rôle :</strong>{" "}
                      {member.role}
                    </p>
                  </div>

                  <Link
                    href={`/organisateur/manifestations/${eventId}/comite/${member.id}`}
                    className="committee-edit-button"
                  >
                    Modifier le membre →
                  </Link>
                </article>
              ))}
            </div>
          )}
        </section>

      </div>
    </main>
  );
}
