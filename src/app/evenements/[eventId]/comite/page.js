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
import Header from "@/components/layout/Header";
import Sidebar from "@/components/layout/Sidebar";
import useLanguage from "@/lib/useLanguage";

const copy = {
  fr: {
    loading: "Chargement du comité scientifique...",
    eventMissing: "Cet événement n'existe pas.",
    membersLoadError: "Impossible de charger les membres du comité.",
    genericLoadError: "Une erreur est survenue lors du chargement.",
    mustLogin:
      "Vous devez être connecté pour effectuer cette opération.",
    required: "Veuillez remplir tous les champs obligatoires.",
    invalidEmail: "Veuillez saisir une adresse email valide.",
    eventNotFound: "Événement introuvable.",
    notOwner: "Vous n'êtes pas autorisé à gérer ce comité.",
    duplicate: "Cette adresse email existe déjà dans le comité.",
    added: "Le membre a été ajouté avec succès.",
    addError: "Impossible d'ajouter ce membre.",
    notFoundOrUnauthorized:
      "Événement introuvable ou accès non autorisé.",
    backEvents: "← Retour aux manifestations",
    backEvent: "← Retour à l'événement",
    pageLabel: "GESTION DU COMITÉ SCIENTIFIQUE",
    smallLabel: "MANIFESTATION SCIENTIFIQUE",
    untitled: "Événement sans titre",
    intro:
      "Gérez les membres responsables de l'évaluation scientifique des soumissions de cet événement.",
    statTotal: "Total des membres",
    statActive: "Membres actifs",
    statPresidents: "Présidents",
    newMemberLabel: "NOUVEAU MEMBRE",
    addTitle: "Ajouter un membre",
    addText:
      "Saisissez les informations du membre à intégrer au comité.",
    fullName: "Nom complet *",
    fullNamePlaceholder: "Ex : Ahmed Benali",
    email: "Adresse email *",
    emailPlaceholder: "exemple@universite.dz",
    affiliation: "Université / Institution *",
    affiliationPlaceholder: "Ex : Université Badji Mokhtar",
    speciality: "Spécialité scientifique *",
    specialityPlaceholder: "Ex : Informatique, Réseaux...",
    role: "Rôle dans le comité *",
    roleOptions: {
      evaluateur: "Évaluateur",
      president: "Président",
      rapporteur: "Rapporteur",
      membre: "Membre",
    },
    status: "Statut *",
    statusActive: "Actif",
    statusInactive: "Inactif",
    adding: "Ajout en cours...",
    addButton: "+ Ajouter le membre",
    teamLabel: "ÉQUIPE SCIENTIFIQUE",
    membersTitle: "Les membres du comité",
    membersText:
      "Liste des membres associés à cette manifestation.",
    memberCount: (count) => `${count} membre(s)`,
    emptyTitle: "Aucun membre pour le moment",
    emptyText:
      "Ajoutez les premiers membres du comité scientifique avec le formulaire ci-dessus.",
    institution: "Institution :",
    specialityShort: "Spécialité :",
    roleShort: "Rôle :",
    editMember: "Modifier le membre →",
  },
  en: {
    loading: "Loading the scientific committee...",
    eventMissing: "This event does not exist.",
    membersLoadError: "Unable to load the committee members.",
    genericLoadError: "An error occurred while loading.",
    mustLogin: "You must be signed in to perform this action.",
    required: "Please fill in all required fields.",
    invalidEmail: "Please enter a valid email address.",
    eventNotFound: "Event not found.",
    notOwner: "You are not allowed to manage this committee.",
    duplicate: "This email address already exists in the committee.",
    added: "The member was added successfully.",
    addError: "Unable to add this member.",
    notFoundOrUnauthorized: "Event not found or unauthorized access.",
    backEvents: "← Back to events",
    backEvent: "← Back to the event",
    pageLabel: "SCIENTIFIC COMMITTEE MANAGEMENT",
    smallLabel: "SCIENTIFIC EVENT",
    untitled: "Untitled event",
    intro:
      "Manage the members responsible for the scientific evaluation of this event's submissions.",
    statTotal: "Total members",
    statActive: "Active members",
    statPresidents: "Presidents",
    newMemberLabel: "NEW MEMBER",
    addTitle: "Add a member",
    addText: "Enter the information of the member to add to the committee.",
    fullName: "Full name *",
    fullNamePlaceholder: "E.g. Ahmed Benali",
    email: "Email address *",
    emailPlaceholder: "example@university.dz",
    affiliation: "University / Institution *",
    affiliationPlaceholder: "E.g. Badji Mokhtar University",
    speciality: "Scientific speciality *",
    specialityPlaceholder: "E.g. Computer science, networks...",
    role: "Committee role *",
    roleOptions: {
      evaluateur: "Evaluator",
      president: "President",
      rapporteur: "Rapporteur",
      membre: "Member",
    },
    status: "Status *",
    statusActive: "Active",
    statusInactive: "Inactive",
    adding: "Adding...",
    addButton: "+ Add the member",
    teamLabel: "SCIENTIFIC TEAM",
    membersTitle: "Committee members",
    membersText: "List of members linked to this event.",
    memberCount: (count) => `${count} member(s)`,
    emptyTitle: "No member yet",
    emptyText:
      "Add the first scientific committee members using the form above.",
    institution: "Institution:",
    specialityShort: "Speciality:",
    roleShort: "Role:",
    editMember: "Edit member →",
  },
};

export default function CommitteePage() {
  const { eventId } = useParams();
  const router = useRouter();
  const { language } = useLanguage();
  const t = copy[language === "en" ? "en" : "fr"];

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

    const unsubscribeAuth = onAuthStateChanged(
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
              setError(t.membersLoadError);
              setLoading(false);
            }
          );
        } catch (err) {
          console.error(err);
          setError(t.genericLoadError);
          setLoading(false);
        }
      }
    );

    return () => {
      cancelled = true;
      unsubscribeAuth();
      if (unsubscribeMembers) unsubscribeMembers();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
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
      setError(t.mustLogin);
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

      // Vérification supplémentaire avant l'écriture
      const eventSnap = await getDoc(doc(db, "events", eventId));

      if (!eventSnap.exists()) {
        throw new Error(t.eventNotFound);
      }

      if (eventSnap.data().createdBy !== user.uid) {
        throw new Error(t.notOwner);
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
        throw new Error(t.duplicate);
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

      setSuccess(t.added);
    } catch (err) {
      console.error("Erreur ajout membre:", err);
      setError(err.message || t.addError);
    } finally {
      setSaving(false);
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

  if (!event) {
    return (
      <main className="committee-page">
        <Header variant="dashboard" onBack={() => router.back()} />
        <Sidebar />

        <div className="committee-container">
          <div className="committee-alert committee-alert-error">
            {error || t.notFoundOrUnauthorized}
          </div>

          <Link
            href="/organisateur/mes-manifestations"
            className="committee-back-link"
          >
            {t.backEvents}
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

        {/* Header */}
        <div className="committee-topbar">
          <Link
            href={`/evenements/${eventId}`}
            className="committee-back-link"
          >
            {t.backEvent}
          </Link>

          <span className="committee-page-label">{t.pageLabel}</span>
        </div>

        {/* Event information */}
        <section className="committee-event-card">
          <div>
            <span className="committee-small-label">{t.smallLabel}</span>

            <h1>{event.title || t.untitled}</h1>

            <p>{t.intro}</p>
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
              <p>{t.statTotal}</p>
            </div>
          </div>

          <div className="committee-stat-card">
            <span className="committee-stat-icon">✓</span>
            <div>
              <strong>
                {
                  members.filter(
                    (member) => member.status === "active"
                  ).length
                }
              </strong>
              <p>{t.statActive}</p>
            </div>
          </div>

          <div className="committee-stat-card">
            <span className="committee-stat-icon">📋</span>
            <div>
              <strong>
                {
                  members.filter(
                    (member) => member.role === "president"
                  ).length
                }
              </strong>
              <p>{t.statPresidents}</p>
            </div>
          </div>
        </section>

        {/* Add member form */}
        <section className="committee-panel">
          <div className="committee-section-heading">
            <div>
              <span className="committee-small-label">
                {t.newMemberLabel}
              </span>
              <h2>{t.addTitle}</h2>
              <p>{t.addText}</p>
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
                <label htmlFor="fullName">{t.fullName}</label>
                <input
                  id="fullName"
                  name="fullName"
                  type="text"
                  value={form.fullName}
                  onChange={handleChange}
                  placeholder={t.fullNamePlaceholder}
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
                  placeholder={t.emailPlaceholder}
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
                  placeholder={t.affiliationPlaceholder}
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
                  placeholder={t.specialityPlaceholder}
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
                disabled={saving}
              >
                {saving ? t.adding : t.addButton}
              </button>
            </div>
          </form>
        </section>

        {/* Members list */}
        <section className="committee-panel">
          <div className="committee-section-heading committee-list-heading">
            <div>
              <span className="committee-small-label">{t.teamLabel}</span>
              <h2>{t.membersTitle}</h2>
              <p>{t.membersText}</p>
            </div>

            <span className="committee-count">
              {t.memberCount(members.length)}
            </span>
          </div>

          {members.length === 0 ? (
            <div className="committee-empty">
              <div className="committee-empty-icon">♧</div>
              <h3>{t.emptyTitle}</h3>
              <p>{t.emptyText}</p>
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
                      {member.status === "active"
                        ? t.statusActive
                        : t.statusInactive}
                    </span>
                  </div>

                  <h3>{member.fullName}</h3>
                  <p className="committee-member-email">{member.email}</p>

                  <div className="committee-member-details">
                    <p>
                      <strong>{t.institution}</strong>{" "}
                      {member.affiliation}
                    </p>

                    <p>
                      <strong>{t.specialityShort}</strong>{" "}
                      {member.speciality}
                    </p>

                    <p>
                      <strong>{t.roleShort}</strong>{" "}
                      {t.roleOptions[member.role] || member.role}
                    </p>
                  </div>

                  <Link
                    href={`/evenements/${eventId}/comite/${member.id}`}
                    className="committee-edit-button"
                  >
                    {t.editMember}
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
