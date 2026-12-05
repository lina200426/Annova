"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";

import {
  UserRound,
  Mail,
  ShieldCheck,
  LogOut,
  Clock,
  BadgeCheck,
  CalendarDays,
  Building2,
  Sparkles,
} from "lucide-react";

import { onAuthStateChanged, signOut } from "firebase/auth";
import { doc, getDoc } from "firebase/firestore";

import { auth, db } from "@/lib/firebase";
import useLanguage from "@/lib/useLanguage";

import Header from "@/components/layout/Header";
import Button from "@/components/ui/Button";

const copy = {
  fr: {
    welcomeKicker: "VOTRE ESPACE PERSONNEL",
    hello: "Bonjour",
    intro:
      "Toutes les fonctionnalités de votre rôle sont accessibles depuis le menu latéral.",
    personalInfo: "Informations personnelles",
    fullName: "Nom complet",
    email: "Adresse e-mail",
    accountType: "Type de compte",
    role: "Profil",
    memberSince: "Membre depuis",
    status: "Statut du compte",
    active: "Compte actif",
    university: "Compte universitaire",
    external: "Compte externe",
    notSpecified: "Non précisé",
    roleCard: "Votre rôle",
    roleCardText:
      "Votre espace est configuré automatiquement selon le profil choisi lors de l'inscription.",
    capabilities: "Ce que vous pouvez faire",
    security: "Sécurité et session",
    securityText:
      "Vous êtes connecté avec votre compte personnel. Vos données sont accessibles uniquement par vous.",
    logout: "Se déconnecter",
    loggingOut: "Déconnexion...",
    loading: "Chargement de votre espace...",
    profileMissing:
      "Votre profil utilisateur est introuvable. Contactez l'administration.",
    loadError: "Impossible de charger votre profil.",
    backHome: "Retour à l'accueil",
    roles: {
      A1: "Participant universitaire",
      A2: "Enseignant / Organisateur",
      A3: "Personnel ATS",
      N2: "Doyen",
      N3: "Rectorat",
      N4: "Directeur de laboratoire",
      committee_member: "Membre du comité scientifique",
      external_participant: "Participant externe",
      external_author: "Auteur externe",
      external_evaluator: "Évaluateur externe",
    },
    roleDescriptions: {
      A1: "Découvrez les événements, inscrivez-vous et téléchargez vos documents et attestations.",
      A2: "Créez et gérez des manifestations scientifiques, et soumettez vos communications.",
      A3: "Participez au suivi logistique et au contrôle des présences.",
      N2: "Validez les manifestations de votre faculté et suivez leur progression.",
      N3: "Effectuez la validation finale des manifestations validées par le doyen.",
      N4: "Proposez et gérez les manifestations de votre laboratoire.",
      committee_member:
        "Consultez les travaux scientifiques qui vous sont attribués par le comité.",
      external_participant:
        "Participez aux événements ouverts au public et suivez vos inscriptions.",
      external_author:
        "Soumettez vos communications et suivez les décisions du comité scientifique.",
      external_evaluator:
        "Participez à l'évaluation scientifique des articles soumis.",
    },
    capabilitiesByRole: {
      A1: ["Mes inscriptions", "Mes documents", "Mes attestations", "Notifications"],
      A2: ["Créer une manifestation", "Mes manifestations", "Soumissions", "Notifications"],
      A3: ["Contrôle des présences", "Mes inscriptions", "Documents", "Notifications"],
      N2: ["Validation du doyen", "Créer une manifestation", "Mes manifestations"],
      N3: ["Validation du rectorat", "Créer une manifestation", "Mes manifestations"],
      N4: ["Créer une manifestation", "Mes manifestations", "Notifications"],
      committee_member: ["Événements", "Notifications", "Mon espace"],
      external_participant: ["Mes inscriptions", "Nouvelle inscription", "Attestations"],
      external_author: ["Soumettre une communication", "Mes soumissions", "Notifications"],
      external_evaluator: ["Événements", "Notifications", "Mon espace"],
    },
  },
  en: {
    welcomeKicker: "YOUR PERSONAL SPACE",
    hello: "Hello",
    intro:
      "Every feature for your role is available from the side menu.",
    personalInfo: "Personal information",
    fullName: "Full name",
    email: "Email address",
    accountType: "Account type",
    role: "Profile",
    memberSince: "Member since",
    status: "Account status",
    active: "Active account",
    university: "University account",
    external: "External account",
    notSpecified: "Not specified",
    roleCard: "Your role",
    roleCardText:
      "Your workspace is configured automatically from the profile you selected at sign-up.",
    capabilities: "What you can do",
    security: "Security and session",
    securityText:
      "You are signed in with your personal account. Your data is only accessible to you.",
    logout: "Sign out",
    loggingOut: "Signing out...",
    loading: "Loading your space...",
    profileMissing:
      "Your user profile could not be found. Please contact the administration.",
    loadError: "Unable to load your profile.",
    backHome: "Back to home",
    roles: {
      A1: "University participant",
      A2: "Teacher / Organizer",
      A3: "Administrative staff",
      N2: "Dean",
      N3: "Rectorate",
      N4: "Laboratory director",
      committee_member: "Scientific committee member",
      external_participant: "External participant",
      external_author: "External author",
      external_evaluator: "External evaluator",
    },
    roleDescriptions: {
      A1: "Discover events, register, and download your documents and certificates.",
      A2: "Create and manage scientific events, and submit your papers.",
      A3: "Help with logistics and attendance check-in.",
      N2: "Validate your faculty events and follow their progress.",
      N3: "Perform the final validation of events approved by the dean.",
      N4: "Propose and manage your laboratory events.",
      committee_member:
        "Review the scientific work assigned to you by the committee.",
      external_participant:
        "Join public events and keep track of your registrations.",
      external_author:
        "Submit your papers and follow the scientific committee decisions.",
      external_evaluator:
        "Take part in the scientific evaluation of submitted papers.",
    },
    capabilitiesByRole: {
      A1: ["My registrations", "My documents", "My certificates", "Notifications"],
      A2: ["Create an event", "My events", "Submissions", "Notifications"],
      A3: ["Attendance check-in", "My registrations", "Documents", "Notifications"],
      N2: ["Dean validation", "Create an event", "My events"],
      N3: ["Rectorate validation", "Create an event", "My events"],
      N4: ["Create an event", "My events", "Notifications"],
      committee_member: ["Events", "Notifications", "My space"],
      external_participant: ["My registrations", "New registration", "Certificates"],
      external_author: ["Submit a paper", "My submissions", "Notifications"],
      external_evaluator: ["Events", "Notifications", "My space"],
    },
  },
};

function formatDate(value, language) {
  if (!value) return "—";

  try {
    const date = value?.toDate ? value.toDate() : new Date(value);

    return new Intl.DateTimeFormat(language === "en" ? "en-GB" : "fr-FR", {
      day: "2-digit",
      month: "long",
      year: "numeric",
    }).format(date);
  } catch {
    return "—";
  }
}

export default function ProfilePage() {
  const router = useRouter();
  const { language } = useLanguage();

  const currentLanguage = language === "en" ? "en" : "fr";
  const t = copy[currentLanguage];

  const [user, setUser] = useState(null);
  const [userProfile, setUserProfile] = useState(null);
  const [loading, setLoading] = useState(true);
  const [logoutLoading, setLogoutLoading] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;

    const unsubscribe = onAuthStateChanged(auth, async (currentUser) => {
      if (!currentUser) {
        if (active) {
          router.replace("/auth");
        }
        return;
      }

      try {
        setUser(currentUser);

        const profileSnapshot = await getDoc(
          doc(db, "users", currentUser.uid)
        );

        if (!active) return;

        if (profileSnapshot.exists()) {
          setUserProfile(profileSnapshot.data());
        } else {
          setError(t.profileMissing);
        }
      } catch (err) {
        console.error("Profile loading error:", err);

        if (active) {
          setError(t.loadError);
        }
      } finally {
        if (active) {
          setLoading(false);
        }
      }
    });

    return () => {
      active = false;
      unsubscribe();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [router]);

  const handleLogout = async () => {
    try {
      setLogoutLoading(true);
      await signOut(auth);
      router.replace("/auth");
    } catch (err) {
      console.error("Logout error:", err);
      setLogoutLoading(false);
    }
  };

  if (loading) {
    return (
      <main className="annova-content">
        <Header variant="dashboard" />

        <div className="flex min-h-[60vh] items-center justify-center">
          <div className="text-center">
            <div className="mx-auto mb-4 h-10 w-10 animate-spin rounded-full border-4 border-indigo-100 border-t-[var(--blue)]" />

            <p className="text-sm font-medium text-slate-500">{t.loading}</p>
          </div>
        </div>
      </main>
    );
  }

  if (!user) {
    return null;
  }

  if (error && !userProfile) {
    return (
      <main className="annova-content">
        <Header variant="dashboard" />

        <div className="mx-auto max-w-3xl px-5 py-20 text-center">
          <p className="mb-6 text-red-600">{error}</p>

          <Button onClick={() => router.push("/")}>{t.backHome}</Button>
        </div>
      </main>
    );
  }

  const role = userProfile?.selectedProfile;
  const roleLabel = t.roles[role] || t.notSpecified;

  const fullName =
    userProfile?.fullName || user.displayName || t.notSpecified;

  const email = userProfile?.email || user.email || t.notSpecified;

  const memberSince = formatDate(userProfile?.createdAt, currentLanguage);

  const capabilities = t.capabilitiesByRole[role] || [];

  const initials = fullName
    .split(" ")
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase())
    .join("");

  return (
    <main className="annova-content profile-dashboard">
      <Header variant="dashboard" />

      <div className="mx-auto w-full max-w-6xl">
        <section className="profile-hero">
          <div className="profile-hero-main">
            <span className="profile-kicker">{t.welcomeKicker}</span>

            <h1>
              {t.hello}, <span>{fullName}</span>
            </h1>

            <p>{t.intro}</p>

            <div className="profile-hero-badges">
              <span className="profile-badge profile-badge--role">
                <BadgeCheck size={15} />
                {roleLabel}
              </span>

              <span className="profile-badge">
                <ShieldCheck size={15} />
                {t.active}
              </span>
            </div>
          </div>

          <div className="profile-avatar" aria-hidden="true">
            {initials || <UserRound size={38} />}
          </div>
        </section>

        <div className="profile-grid">
          <section className="annova-card profile-info-card">
            <h2>
              <UserRound size={19} />
              {t.personalInfo}
            </h2>

            <dl className="profile-info-list">
              <div>
                <dt>
                  <UserRound size={15} />
                  {t.fullName}
                </dt>
                <dd>{fullName}</dd>
              </div>

              <div>
                <dt>
                  <Mail size={15} />
                  {t.email}
                </dt>
                <dd className="break-all">{email}</dd>
              </div>

              <div>
                <dt>
                  <Building2 size={15} />
                  {t.accountType}
                </dt>
                <dd>
                  {userProfile?.accountType === "university"
                    ? t.university
                    : userProfile?.accountType === "external"
                      ? t.external
                      : t.notSpecified}
                </dd>
              </div>

              <div>
                <dt>
                  <BadgeCheck size={15} />
                  {t.role}
                </dt>
                <dd>{roleLabel}</dd>
              </div>

              <div>
                <dt>
                  <CalendarDays size={15} />
                  {t.memberSince}
                </dt>
                <dd>{memberSince}</dd>
              </div>

              <div>
                <dt>
                  <ShieldCheck size={15} />
                  {t.status}
                </dt>
                <dd>
                  <span className="profile-status">{t.active}</span>
                </dd>
              </div>
            </dl>
          </section>

          <div className="profile-side-stack">
            <section className="annova-card profile-role-card">
              <span className="profile-role-icon">
                <Sparkles size={20} />
              </span>

              <h2>{t.roleCard}</h2>
              <p>{t.roleDescriptions[role] || t.roleCardText}</p>

              <span className="profile-role-name">{roleLabel}</span>
            </section>

            {capabilities.length > 0 && (
              <section className="annova-card profile-capabilities">
                <h2>{t.capabilities}</h2>

                <ul>
                  {capabilities.map((capability) => (
                    <li key={capability}>
                      <span />
                      {capability}
                    </li>
                  ))}
                </ul>
              </section>
            )}
          </div>
        </div>

        <section className="annova-card profile-security">
          <div>
            <h2>
              <ShieldCheck size={19} />
              {t.security}
            </h2>

            <p>{t.securityText}</p>
          </div>

          <Button
            variant="outline"
            onClick={handleLogout}
            disabled={logoutLoading}
          >
            {logoutLoading ? (
              <>
                <Clock size={16} className="mr-2 animate-spin" />
                {t.loggingOut}
              </>
            ) : (
              <>
                <LogOut size={16} className="mr-2" />
                {t.logout}
              </>
            )}
          </Button>
        </section>
      </div>
    </main>
  );
}
