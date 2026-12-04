
"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";

import { onAuthStateChanged } from "firebase/auth";

import {
  collection,
  query,
  where,
  onSnapshot,
  doc,
} from "firebase/firestore";

import { auth, db } from "@/lib/firebase";
import Header from "@/components/layout/Header";
import Button from "@/components/ui/Button";

const features = [
  {
    icon: "📅",
    title: "Gestion des événements",
    description:
      "Créez, modifiez et soumettez vos événements scientifiques pour validation.",
  },
  {
    icon: "✓",
    title: "Circuit de validation",
    description:
      "Un processus structuré de validation par la faculté et le rectorat.",
  },
  {
    icon: "🌐",
    title: "Publication publique",
    description:
      "Publiez vos événements et partagez leurs informations avec la communauté.",
  },
  {
    icon: "📊",
    title: "Suivi des événements",
    description:
      "Suivez le statut de vos demandes et consultez les décisions de validation.",
  },
  {
    icon: "🎓",
    title: "Espace universitaire",
    description:
      "Une plateforme centralisée dédiée aux activités scientifiques universitaires.",
  },
  {
    icon: "🔒",
    title: "Accès sécurisé",
    description:
      "Des espaces et des autorisations adaptés aux responsabilités de chaque utilisateur.",
  },
];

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

export default function Home() {
  const router = useRouter();

  // Éviter les différences entre le rendu serveur et client
  const [mounted, setMounted] = useState(false);
  const [currentYear, setCurrentYear] = useState("");

  // Informations de l'utilisateur connecté
  const [currentUser, setCurrentUser] = useState(null);
  const [userProfile, setUserProfile] = useState(null);
  const [authLoading, setAuthLoading] = useState(true);

  // Événements publics
  const [events, setEvents] = useState([]);
  const [loadingEvents, setLoadingEvents] = useState(true);
  const [eventsError, setEventsError] = useState("");

  // Initialisation côté navigateur
  useEffect(() => {
    setMounted(true);
    setCurrentYear(String(new Date().getFullYear()));
  }, []);

  // Vérification de l'authentification et récupération du profil
  useEffect(() => {
    let unsubscribeProfile = () => {};

    const unsubscribeAuth = onAuthStateChanged(auth, (user) => {
      unsubscribeProfile();

      setCurrentUser(user);
      setUserProfile(null);

      if (user) {
        unsubscribeProfile = onSnapshot(
          doc(db, "users", user.uid),
          (snapshot) => {
            if (snapshot.exists()) {
              setUserProfile(snapshot.data());
            } else {
              setUserProfile(null);
            }
          },
          (error) => {
            console.error(
              "Erreur de récupération du profil :",
              error
            );
            setUserProfile(null);
          }
        );
      }

      setAuthLoading(false);
    });

    return () => {
      unsubscribeAuth();
      unsubscribeProfile();
    };
  }, []);

  // Informations affichées pour l'utilisateur connecté
  const displayName =
    userProfile?.fullName ||
    currentUser?.displayName ||
    currentUser?.email ||
    "Utilisateur";

  const displayProfile =
    profileLabels[userProfile?.selectedProfile] ||
    "Profil utilisateur";

  // Récupération des événements validés définitivement
  useEffect(() => {
    const eventsQuery = query(
      collection(db, "events"),
      where("status", "==", "validation_final")
    );

    const unsubscribe = onSnapshot(
      eventsQuery,
      (snapshot) => {
        const eventsList = snapshot.docs.map((item) => ({
          id: item.id,
          ...item.data(),
        }));

        eventsList.sort((a, b) => {
          const dateA = a.startDate || "";
          const dateB = b.startDate || "";
          return dateA.localeCompare(dateB);
        });

        setEvents(eventsList);
        setLoadingEvents(false);
      },
      (error) => {
        console.error("Erreur de chargement des événements :", error);
        setEventsError(
          "Impossible de charger les événements pour le moment."
        );
        setLoadingEvents(false);
      }
    );

    return () => unsubscribe();
  }, []);

  return (
    <main>
      {/* Navigation */}
      <Header />

      {/* Hero */}
      <section className="hero" id="accueil">
        <div className="container hero-content">
          <div>
            <span className="hero-label">
              PLATEFORME UNIVERSITAIRE
            </span>

            <h1>
              Organisez vos événements
              <span> scientifiques </span>
              en toute simplicité.
            </h1>

            <p className="hero-description">
              ANNOVA facilite la création, la gestion et la validation
              des événements scientifiques au sein de votre université.
              Une plateforme centralisée pour connecter les acteurs
              de la recherche et de l&apos;innovation.
            </p>

            <div className="hero-actions">
              {/* Bouton selon l'état de connexion */}
              {mounted && !authLoading && (
                currentUser ? (
                  <Button
                    onClick={() => router.push("/profile")}
                  >
                    <span className="flex flex-col items-start">
                      <span>{displayName}</span>
                      <span className="text-xs font-medium opacity-90">
                        {displayProfile}
                      </span>
                    </span>
                    <span className="ml-2">→</span>
                  </Button>
                ) : (
                  <Button onClick={() => router.push("/auth")}>
                    Commencer maintenant →
                  </Button>
                )
              )}

              <Button
                onClick={() =>
                  document
                    .getElementById("fonctionnalites")
                    ?.scrollIntoView({ behavior: "smooth" })
                }
                variant="outline"
              >
                Découvrir la plateforme
              </Button>
            </div>
          </div>

          {/* Illustration */}
          <div className="hero-visual">
            <div className="visual-card">
              <div className="visual-top">
                <div className="logo">
                  <div className="logo-icon">A</div>
                  <div className="logo-name">ANNOVA</div>
                </div>

                <span className="visual-badge">
                  Plateforme active
                </span>
              </div>

              <h3>Gestion des événements</h3>

              <p>
                De la création à la validation finale,
                gérez vos événements scientifiques depuis
                un seul espace.
              </p>

              <div className="visual-line">
                <span />
              </div>

              <div className="visual-footer">
                <span>Processus de validation</span>
                <strong>72%</strong>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* About */}
      <section className="features" id="apropos">
        <div className="container">
          <div className="section-heading">
            <h2>Bienvenue sur ANNOVA</h2>

            <p>
              Une solution numérique conçue pour simplifier
              l&apos;organisation et le suivi des événements
              scientifiques universitaires.
            </p>
          </div>
        </div>
      </section>

      {/* Événements publics */}
      <section className="features" id="evenements">
        <div className="container">
          <div className="section-heading">
            <h2>Événements scientifiques</h2>

            <p>
              Découvrez les événements officiellement validés
              par le Rectorat et ouverts à la communauté scientifique.
            </p>
          </div>

          {loadingEvents ? (
            <div className="py-12 text-center">
              <p className="text-sm font-medium text-gray-500">
                Chargement des événements...
              </p>
            </div>
          ) : eventsError ? (
            <div className="rounded-xl border border-red-100 bg-white p-6 text-center">
              <p className="text-sm text-red-600">
                {eventsError}
              </p>
            </div>
          ) : events.length === 0 ? (
            <div className="rounded-2xl border border-gray-100 bg-white px-6 py-12 text-center shadow-sm">
              <div className="mb-4 text-4xl">📅</div>

              <h3 className="text-lg font-bold text-[#142B4A]">
                Aucun événement publié pour le moment
              </h3>

              <p className="mt-2 text-sm text-gray-500">
                Les événements apparaîtront ici après leur validation finale
                par le Rectorat.
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
              {events.map((event) => (
                <article
                  key={event.id}
                  className="flex flex-col rounded-2xl border border-gray-100 bg-white p-6 shadow-sm transition duration-200 hover:-translate-y-1 hover:shadow-lg"
                >
                  <div className="mb-4 flex items-center justify-between gap-3">
                    <span className="rounded-full bg-emerald-50 px-3 py-2 text-xs font-bold text-emerald-700">
                      ✓ Événement validé
                    </span>

                    <span className="text-xs text-gray-400">
                      {event.type || "Événement scientifique"}
                    </span>
                  </div>

                  <h3 className="text-lg font-extrabold leading-7 text-[#142B4A]">
                    {event.title || "Sans titre"}
                  </h3>

                  <div className="mt-5 flex-1 space-y-3 text-sm text-gray-500">
                    <p>
                      <span className="mr-2">📅</span>
                      Début : {event.startDate || "Non précisée"}
                    </p>

                    <p>
                      <span className="mr-2">📅</span>
                      Fin : {event.endDate || "Non précisée"}
                    </p>

                    <p>
                      <span className="mr-2">📍</span>
                      {event.location || "Lieu non précisé"}
                    </p>

                    <p>
                      <span className="mr-2">👤</span>
                      {event.organizer || "Organisateur non précisé"}
                    </p>
                  </div>

                  {event.objectives && (
                    <div className="mt-5 border-t border-gray-100 pt-4">
                      <p className="mb-2 text-xs font-bold uppercase tracking-wide text-gray-400">
                        Objectifs scientifiques
                      </p>

                      <p className="text-sm leading-6 text-gray-600">
                        {event.objectives}
                      </p>
                    </div>
                  )}
                </article>
              ))}
            </div>
          )}
        </div>
      </section>

      {/* Features */}
      <section className="features" id="fonctionnalites">
        <div className="container">
          <div className="section-heading">
            <h2>Nos fonctionnalités</h2>

            <p>
              Découvrez les outils qui facilitent la gestion
              de vos activités scientifiques.
            </p>
          </div>

          <div className="features-grid">
            {features.map((feature) => (
              <article className="feature-card" key={feature.title}>
                <div className="feature-icon">
                  {feature.icon}
                </div>

                <h3>{feature.title}</h3>

                <p>{feature.description}</p>
              </article>
            ))}
          </div>
        </div>
      </section>

      {/* Call to action */}
      <section className="cta">
        <div className="container">
          <h2>Prêt à rejoindre ANNOVA ?</h2>

          <p>
            Accédez à votre espace et participez à la gestion
            des événements scientifiques.
          </p>

          {mounted && !authLoading && (
            currentUser ? (
              <Button onClick={() => router.push("/profile")}>
                Mon profil →
              </Button>
            ) : (
              <Button onClick={() => router.push("/auth")}>
                Accéder à mon espace →
              </Button>
            )
          )}
        </div>
      </section>

      {/* Footer */}
      <footer className="footer">
        <div className="container footer-content">
          <strong>ANNOVA</strong>

          <span>
            © {currentYear} ANNOVA — Tous droits réservés.
          </span>

          <span>
            Plateforme de gestion des événements scientifiques
          </span>
        </div>
      </footer>
    </main>
  );
}
