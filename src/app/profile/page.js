
"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import DoyenDashboard from "@/components/dashboards/DoyenDashboard";
import { onAuthStateChanged, signOut } from "firebase/auth";
import { doc, getDoc } from "firebase/firestore";

import { auth, db } from "@/lib/firebase";
import Header from "@/components/layout/Header";
import Button from "@/components/ui/Button";

// أسماء الأدوار
const profileLabels = {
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
};

// معلومات Dashboard حسب الدور
const dashboardConfig = {
  A2: {
    title: "Espace Organisateur",
    description:
      "Gérez vos événements scientifiques et suivez leur validation.",
    icon: "📅",
    color: "blue",
    actions: [
      {
        title: "Créer un événement",
        description: "Proposer un nouvel événement scientifique.",
        icon: "➕",
        href: "/organisateur/creation",
        available: true,
      },
      {
        title: "Mes événements",
        description: "Consulter et gérer vos événements.",
        icon: "📋",
        href: "/organisateur",
        available: true,
      },
    ],
  },

  N4: {
    title: "Espace Directeur de laboratoire",
    description:
      "Organisez les événements scientifiques de votre laboratoire.",
    icon: "🔬",
    color: "blue",
    actions: [
      {
        title: "Créer un événement",
        description: "Proposer un événement pour votre laboratoire.",
        icon: "➕",
        href: "/organisateur/creation",
        available: true,
      },
      {
        title: "Mes événements",
        description: "Consulter et suivre vos événements.",
        icon: "📋",
        href: "/organisateur",
        available: true,
      },
    ],
  },

  N2: {
    title: "Espace Doyen",
    description:
      "Examinez les demandes et gérez la première étape de validation.",
    icon: "🎓",
    color: "purple",
    actions: [
      {
        title: "Validation des événements",
        description: "Consulter les événements soumis à validation.",
        icon: "📑",
        href: "/doyen/validation",
        available: true,
      },
    ],
  },

  N3: {
    title: "Espace Rectorat",
    description:
      "Gérez la validation finale des événements scientifiques.",
    icon: "🏛️",
    color: "teal",
    actions: [
      {
        title: "Validation finale",
        description: "Examiner les événements validés par le Doyen.",
        icon: "✓",
        href: "/rectorat/validation",
        available: true,
      },
    ],
  },

  committee_member: {
    title: "Espace Comité scientifique",
    description:
      "Consultez les travaux scientifiques qui vous sont attribués.",
    icon: "🔬",
    color: "purple",
    actions: [
      {
        title: "Mes évaluations",
        description: "Retrouver les articles à évaluer.",
        icon: "📝",
        available: false,
      },
      {
        title: "Historique des évaluations",
        description: "Consulter les évaluations déjà effectuées.",
        icon: "📊",
        available: false,
      },
    ],
  },

  external_evaluator: {
    title: "Espace Évaluateur",
    description:
      "Participez à l'évaluation scientifique des articles soumis.",
    icon: "📝",
    color: "purple",
    actions: [
      {
        title: "Articles à évaluer",
        description: "Consulter les articles qui vous sont attribués.",
        icon: "📄",
        available: false,
      },
      {
        title: "Mes évaluations",
        description: "Suivre vos évaluations.",
        icon: "📊",
        available: false,
      },
    ],
  },

  external_author: {
    title: "Espace Auteur",
    description:
      "Soumettez vos articles et suivez leur traitement scientifique.",
    icon: "✍️",
    color: "blue",
    actions: [
      {
        title: "Soumettre un article",
        description: "Envoyer un article à un événement scientifique.",
        icon: "📤",
        available: false,
      },
      {
        title: "Mes soumissions",
        description: "Suivre le statut de vos articles.",
        icon: "📋",
        available: false,
      },
    ],
  },

  A1: {
    title: "Espace Participant",
    description:
      "Découvrez les événements scientifiques et gérez vos inscriptions.",
    icon: "👤",
    color: "teal",
    actions: [
      {
        title: "Événements disponibles",
        description: "Découvrir les événements publiés.",
        icon: "📅",
        href: "/#evenements",
        available: true,
      },
      {
        title: "Mes inscriptions",
        description: "Consulter vos inscriptions aux événements.",
        icon: "🎫",
        available: false,
      },
      {
        title: "Mes certificats",
        description: "Retrouver vos attestations de participation.",
        icon: "📜",
        available: false,
      },
    ],
  },

  A3: {
    title: "Espace Personnel ATS",
    description:
      "Participez au suivi logistique des événements scientifiques.",
    icon: "🧑‍💼",
    color: "teal",
    actions: [
      {
        title: "Événements",
        description: "Consulter les événements organisés.",
        icon: "📅",
        href: "/#evenements",
        available: true,
      },
      {
        title: "Gestion des participants",
        description: "Consulter les listes des participants.",
        icon: "👥",
        available: false,
      },
      {
        title: "Contrôle des badges",
        description: "Gérer les badges des participants.",
        icon: "🎫",
        available: false,
      },
    ],
  },

  external_participant: {
    title: "Espace Participant externe",
    description:
      "Participez aux événements scientifiques ouverts au public.",
    icon: "🌐",
    color: "teal",
    actions: [
      {
        title: "Événements disponibles",
        description: "Découvrir les événements publiés.",
        icon: "📅",
        href: "/#evenements",
        available: true,
      },
      {
        title: "Mes inscriptions",
        description: "Consulter vos inscriptions.",
        icon: "🎫",
        available: false,
      },
      {
        title: "Mes certificats",
        description: "Retrouver vos certificats de participation.",
        icon: "📜",
        available: false,
      },
    ],
  },
};

export default function ProfilePage() {
  const router = useRouter();

  const [user, setUser] = useState(null);
  const [userProfile, setUserProfile] = useState(null);
  const [loading, setLoading] = useState(true);
  const [logoutLoading, setLogoutLoading] = useState(false);
  const [error, setError] = useState("");

  // Vérifier l'utilisateur connecté
  useEffect(() => {
    let active = true;

    const unsubscribe = onAuthStateChanged(auth, async (currentUser) => {
      if (!currentUser) {
        router.replace("/auth");
        return;
      }

      try {
        setUser(currentUser);

        const profileRef = doc(db, "users", currentUser.uid);
        const profileSnapshot = await getDoc(profileRef);

        if (!active) return;

        if (profileSnapshot.exists()) {
          setUserProfile(profileSnapshot.data());
        } else {
          setError("Votre profil utilisateur est introuvable.");
        }
      } catch (err) {
        console.error("Erreur de récupération du profil :", err);
        if (active) {
          setError("Impossible de charger votre profil.");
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
  }, [router]);

  // Déconnexion
  const handleLogout = async () => {
    try {
      setLogoutLoading(true);
      await signOut(auth);
      router.replace("/");
    } catch (err) {
      console.error("Erreur de déconnexion :", err);
      setError("Impossible de vous déconnecter.");
      setLogoutLoading(false);
    }
  };

  // Chargement
  if (loading) {
    return (
      <main className="min-h-screen bg-[#F5F7FA]">
        <Header />

        <div className="flex min-h-[70vh] items-center justify-center">
          <div className="text-center">
            <div className="mx-auto mb-4 h-10 w-10 animate-spin rounded-full border-4 border-gray-200 border-t-[#2864A6]" />
            <p className="text-sm font-medium text-gray-500">
              Chargement de votre espace...
            </p>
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
      <main className="min-h-screen bg-[#F5F7FA]">
        <Header />

        <div className="mx-auto max-w-3xl px-5 py-20 text-center">
          <p className="mb-6 text-red-600">{error}</p>
          <Button onClick={() => router.push("/")}>
            Retour à l'accueil
          </Button>
        </div>
      </main>
    );
  }

  const selectedProfile = userProfile?.selectedProfile;
  const dashboard = dashboardConfig[selectedProfile];

  const fullName =
    userProfile?.fullName ||
    user.displayName ||
    "Utilisateur";

  const email = userProfile?.email || user.email;

  const roleLabel =
    profileLabels[selectedProfile] || "Profil non défini";

  const colorClasses = {
    blue: "bg-blue-50 text-[#2864A6]",
    purple: "bg-purple-50 text-purple-700",
    teal: "bg-teal-50 text-teal-700",
  };

  return (
    <main className="min-h-screen bg-[#F5F7FA]">
      <Header />

      <div className="mx-auto w-full max-w-[1400px] px-5 py-10 sm:px-8 lg:px-12">

        {/* Welcome */}
        <section className="mb-8 overflow-hidden rounded-3xl bg-[#142B4A] p-7 text-white shadow-lg sm:p-10">
          <div className="flex flex-col justify-between gap-6 md:flex-row md:items-center">

            <div>
              <p className="mb-3 text-sm font-semibold uppercase tracking-widest text-blue-200">
                Bienvenue sur ANNOVA
              </p>

              <h1 className="text-2xl font-extrabold sm:text-3xl">
                Bonjour, {fullName} 👋
              </h1>

              <p className="mt-3 max-w-2xl text-sm leading-6 text-blue-100">
                Retrouvez ici votre espace personnel et les fonctionnalités
                accessibles selon votre rôle.
              </p>
            </div>

            <div className="flex h-20 w-20 shrink-0 items-center justify-center rounded-2xl bg-white/10 text-4xl">
              👤
            </div>
          </div>
        </section>

        {/* User information */}
        <section className="mb-8 rounded-2xl border border-gray-100 bg-white p-6 shadow-sm">
          <div className="mb-5 flex items-center justify-between gap-3">
            <h2 className="text-lg font-bold text-[#142B4A]">
              Informations personnelles
            </h2>

            <span className="rounded-full bg-emerald-50 px-3 py-1.5 text-xs font-bold text-emerald-700">
              Compte actif
            </span>
          </div>

          <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">

            <div>
              <p className="mb-1 text-xs font-semibold uppercase tracking-wide text-gray-400">
                Nom complet
              </p>
              <p className="font-semibold text-[#142B4A]">
                {fullName}
              </p>
            </div>

            <div>
              <p className="mb-1 text-xs font-semibold uppercase tracking-wide text-gray-400">
                Adresse e-mail
              </p>
              <p className="break-all font-semibold text-[#142B4A]">
                {email}
              </p>
            </div>

            <div>
              <p className="mb-1 text-xs font-semibold uppercase tracking-wide text-gray-400">
                Type de compte
              </p>
              <p className="font-semibold text-[#142B4A]">
                {userProfile?.accountType === "university"
                  ? "Compte universitaire"
                  : userProfile?.accountType === "external"
                  ? "Compte externe"
                  : userProfile?.accountType || "Non précisé"}
              </p>
            </div>

            <div>
              <p className="mb-1 text-xs font-semibold uppercase tracking-wide text-gray-400">
                Rôle
              </p>
              <span className="inline-flex rounded-lg bg-blue-50 px-3 py-1.5 text-sm font-bold text-[#2864A6]">
                {roleLabel}
              </span>
            </div>

          </div>
        </section>


{/* Dashboard */}
{selectedProfile === "N2" ? (
  <div className="mb-8">
    <DoyenDashboard />
  </div>
) : dashboard ? (
  <section className="mb-8">

    <div className="mb-6">
      <div className="flex items-center gap-3">
        <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-white text-2xl shadow-sm">
          {dashboard.icon}
        </div>

        <div>
          <h2 className="text-xl font-extrabold text-[#142B4A]">
            {dashboard.title}
          </h2>
          <p className="mt-1 text-sm text-gray-500">
            {dashboard.description}
          </p>
        </div>
      </div>
    </div>

    <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
      {dashboard.actions.map((action) => (
        <article
          key={action.title}
          className="flex flex-col rounded-2xl border border-gray-100 bg-white p-6 shadow-sm transition duration-200 hover:-translate-y-1 hover:shadow-md"
        >
          <div className="mb-5 flex h-12 w-12 items-center justify-center rounded-xl bg-[#F0F5FA] text-2xl">
            {action.icon}
          </div>

          <h3 className="text-base font-bold text-[#142B4A]">
            {action.title}
          </h3>

          <p className="mt-2 flex-1 text-sm leading-6 text-gray-500">
            {action.description}
          </p>

          {action.available ? (
            <Link
              href={action.href}
              className="mt-6 inline-flex items-center justify-center rounded-xl bg-[#2864A6] px-5 py-3 text-sm font-bold text-white transition hover:bg-[#1D4F88]"
            >
              Accéder à la page
              <span className="ml-2">→</span>
            </Link>
          ) : (
            <div className="mt-6 rounded-xl bg-gray-100 px-5 py-3 text-center text-sm font-semibold text-gray-400">
              Bientôt disponible
            </div>
          )}
        </article>
      ))}
    </div>
  </section>
) : (
  <section className="mb-8 rounded-2xl border border-amber-200 bg-amber-50 p-6">
    <h2 className="font-bold text-amber-800">
      Aucun espace associé à votre rôle
    </h2>
    <p className="mt-2 text-sm text-amber-700">
      Votre rôle actuel n'est pas encore configuré dans ANNOVA.
    </p>
  </section>
)}


        {/* Logout */}
        {error && (
          <p className="mb-4 text-sm text-red-600">{error}</p>
        )}

        <section className="flex flex-col items-center justify-between gap-4 rounded-2xl border border-gray-100 bg-white p-6 sm:flex-row">
          <div>
            <h3 className="font-bold text-[#142B4A]">
              Gestion du compte
            </h3>
            <p className="mt-1 text-sm text-gray-500">
              Vous pouvez vous déconnecter de votre compte ANNOVA.
            </p>
          </div>

          <Button
            variant="outline"
            onClick={handleLogout}
            disabled={logoutLoading}
          >
            {logoutLoading ? "Déconnexion..." : "Se déconnecter"}
          </Button>
        </section>

      </div>
    </main>
  );
}
