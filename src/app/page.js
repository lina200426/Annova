"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";

import { collection, query, where, onSnapshot } from "firebase/firestore";

import { db } from "@/lib/firebase";
import Header from "@/components/layout/Header";
import Button from "@/components/ui/Button";
import BrandLogo from "@/components/layout/BrandLogo";
import useLanguage from "@/lib/useLanguage";

const copy = {
  fr: {
    heroLabel: "PLATEFORME UNIVERSITAIRE",
    heroTitleA: "Organisez vos événements",
    heroTitleB: " scientifiques ",
    heroTitleC: "en toute simplicité.",
    heroText:
      "UBMA NOVA facilite la création, la gestion et la validation des événements scientifiques au sein de votre université. Une plateforme centralisée pour connecter les acteurs de la recherche et de l'innovation.",
    start: "Commencer maintenant →",
    discover: "Découvrir la plateforme",
    platformActive: "Plateforme active",
    eventManagement: "Gestion des événements",
    eventManagementText:
      "De la création à la validation finale, gérez vos événements scientifiques depuis un seul espace.",
    validationProcess: "Processus de validation",
    aboutTitle: "Bienvenue sur UBMA NOVA",
    aboutText:
      "Une solution numérique conçue pour simplifier l'organisation et le suivi des événements scientifiques universitaires.",
    eventsTitle: "Événements scientifiques",
    eventsText:
      "Découvrez les événements officiellement validés par le Rectorat et ouverts à la communauté scientifique.",
    loadingEvents: "Chargement des événements...",
    eventsError: "Impossible de charger les événements pour le moment.",
    noEvents: "Aucun événement publié pour le moment",
    noEventsText:
      "Les événements apparaîtront ici après leur validation finale par le Rectorat.",
    validated: "✓ Événement validé",
    defaultType: "Événement scientifique",
    untitled: "Sans titre",
    startLabel: "Début",
    endLabel: "Fin",
    notSpecified: "Non précisée",
    locationNotSpecified: "Lieu non précisé",
    organizerNotSpecified: "Organisateur non précisé",
    objectives: "Objectifs scientifiques",
    viewDetails: "Voir les détails →",
    featuresTitle: "Nos fonctionnalités",
    featuresText:
      "Découvrez les outils qui facilitent la gestion de vos activités scientifiques.",
    ctaTitle: "Prêt à rejoindre UBMA NOVA ?",
    ctaText:
      "Accédez à votre espace et participez à la gestion des événements scientifiques.",
    ctaButton: "Accéder à mon espace →",
    footerTagline: "Plateforme de gestion des événements scientifiques",
    rights: "Tous droits réservés.",
    eventAria: (title) => `Voir les détails de ${title || "cet événement"}`,
    features: [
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
    ],
  },
  en: {
    heroLabel: "UNIVERSITY PLATFORM",
    heroTitleA: "Organize your",
    heroTitleB: " scientific ",
    heroTitleC: "events with ease.",
    heroText:
      "UBMA NOVA simplifies the creation, management and validation of scientific events within your university. One centralized platform connecting research and innovation.",
    start: "Get started →",
    discover: "Explore the platform",
    platformActive: "Platform active",
    eventManagement: "Event management",
    eventManagementText:
      "From creation to final validation, manage your scientific events from one place.",
    validationProcess: "Validation process",
    aboutTitle: "Welcome to UBMA NOVA",
    aboutText:
      "A digital solution designed to simplify the organization and tracking of university scientific events.",
    eventsTitle: "Scientific events",
    eventsText:
      "Discover events officially approved by the Rectorate and open to the scientific community.",
    loadingEvents: "Loading events...",
    eventsError: "Unable to load events right now.",
    noEvents: "No events published yet",
    noEventsText:
      "Events will appear here after their final validation by the Rectorate.",
    validated: "✓ Validated event",
    defaultType: "Scientific event",
    untitled: "Untitled",
    startLabel: "Start",
    endLabel: "End",
    notSpecified: "Not specified",
    locationNotSpecified: "Location not specified",
    organizerNotSpecified: "Organizer not specified",
    objectives: "Scientific objectives",
    viewDetails: "View details →",
    featuresTitle: "Our features",
    featuresText:
      "Discover the tools that make managing your scientific activities easier.",
    ctaTitle: "Ready to join UBMA NOVA?",
    ctaText:
      "Access your workspace and take part in managing scientific events.",
    ctaButton: "Go to my space →",
    footerTagline: "Scientific events management platform",
    rights: "All rights reserved.",
    eventAria: (title) => `View details for ${title || "this event"}`,
    features: [
      {
        icon: "📅",
        title: "Event management",
        description:
          "Create, edit and submit your scientific events for validation.",
      },
      {
        icon: "✓",
        title: "Validation workflow",
        description:
          "A structured validation process through the faculty and the rectorate.",
      },
      {
        icon: "🌐",
        title: "Public publishing",
        description:
          "Publish your events and share their information with the community.",
      },
      {
        icon: "📊",
        title: "Event tracking",
        description:
          "Track the status of your requests and review validation decisions.",
      },
      {
        icon: "🎓",
        title: "University space",
        description:
          "A centralized platform dedicated to university scientific activities.",
      },
      {
        icon: "🔒",
        title: "Secure access",
        description:
          "Spaces and permissions tailored to each user's responsibilities.",
      },
    ],
  },
};

export default function Home() {
  const router = useRouter();
  const { language } = useLanguage();

  const currentLanguage = language === "en" ? "en" : "fr";
  const t = copy[currentLanguage];

  const [events, setEvents] = useState([]);
  const [loadingEvents, setLoadingEvents] = useState(true);
  const [eventsError, setEventsError] = useState("");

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
        console.error("Events loading error:", error);
        setEventsError(t.eventsError);
        setLoadingEvents(false);
      }
    );

    return () => unsubscribe();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const goToEventDetails = (eventId) => {
    router.push(`/evenements/${eventId}`);
  };

  return (
    <main>
      <Header />

      <section className="hero" id="accueil">
        <div className="container hero-content">
          <div>
            <span className="hero-label">{t.heroLabel}</span>

            <h1>
              {t.heroTitleA}
              <span>{t.heroTitleB}</span>
              {t.heroTitleC}
            </h1>

            <p className="hero-description">{t.heroText}</p>

            <div className="hero-actions">
              <Button onClick={() => router.push("/auth")}>{t.start}</Button>

              <Button
                onClick={() =>
                  document
                    .getElementById("fonctionnalites")
                    ?.scrollIntoView({ behavior: "smooth" })
                }
                variant="outline"
              >
                {t.discover}
              </Button>
            </div>
          </div>

          <div className="hero-visual">
            <div className="visual-card">
              <div className="visual-top">
                <BrandLogo href="/" size="sm" showText={false} />

                <span className="visual-badge">{t.platformActive}</span>
              </div>

              <h3>{t.eventManagement}</h3>
              <p>{t.eventManagementText}</p>

              <div className="visual-line">
                <span />
              </div>

              <div className="visual-footer">
                <span>{t.validationProcess}</span>
                <strong>72%</strong>
              </div>
            </div>
          </div>
        </div>
      </section>

      <section className="features" id="apropos">
        <div className="container">
          <div className="section-heading">
            <h2>{t.aboutTitle}</h2>
            <p>{t.aboutText}</p>
          </div>
        </div>
      </section>

      <section className="features" id="evenements">
        <div className="container">
          <div className="section-heading">
            <h2>{t.eventsTitle}</h2>
            <p>{t.eventsText}</p>
          </div>

          {loadingEvents ? (
            <div className="py-12 text-center">
              <p className="text-sm font-medium text-gray-500">
                {t.loadingEvents}
              </p>
            </div>
          ) : eventsError ? (
            <div className="rounded-xl border border-red-100 bg-white p-6 text-center">
              <p className="text-sm text-red-600">{eventsError}</p>
            </div>
          ) : events.length === 0 ? (
            <div className="rounded-2xl border border-gray-100 bg-white px-6 py-12 text-center shadow-sm">
              <div className="mb-4 text-4xl">📅</div>
              <h3 className="text-lg font-bold text-[var(--navy)]">
                {t.noEvents}
              </h3>
              <p className="mt-2 text-sm text-gray-500">{t.noEventsText}</p>
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
              {events.map((event) => (
                <article
                  key={event.id}
                  onClick={() => goToEventDetails(event.id)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter" || e.key === " ") {
                      e.preventDefault();
                      goToEventDetails(event.id);
                    }
                  }}
                  role="link"
                  tabIndex={0}
                  aria-label={t.eventAria(event.title)}
                  className="flex cursor-pointer flex-col rounded-2xl border border-gray-100 bg-white p-6 shadow-sm transition duration-200 hover:-translate-y-1 hover:border-[var(--blue)] hover:shadow-lg focus:outline-none focus:ring-2 focus:ring-[var(--blue)]"
                >
                  <div className="mb-4 flex items-center justify-between gap-3">
                    <span className="rounded-full bg-emerald-50 px-3 py-2 text-xs font-bold text-emerald-700">
                      {t.validated}
                    </span>
                    <span className="text-xs text-gray-400">
                      {event.type || t.defaultType}
                    </span>
                  </div>

                  <h3 className="text-lg font-extrabold leading-7 text-[var(--navy)]">
                    {event.title || t.untitled}
                  </h3>

                  <div className="mt-5 flex-1 space-y-3 text-sm text-gray-500">
                    <p>
                      <span className="mr-2">📅</span>
                      {t.startLabel} : {event.startDate || t.notSpecified}
                    </p>
                    <p>
                      <span className="mr-2">📅</span>
                      {t.endLabel} : {event.endDate || t.notSpecified}
                    </p>
                    <p>
                      <span className="mr-2">📍</span>
                      {event.location || t.locationNotSpecified}
                    </p>
                    <p>
                      <span className="mr-2">👤</span>
                      {event.organizer || t.organizerNotSpecified}
                    </p>
                  </div>

                  {event.objectives && (
                    <div className="mt-5 border-t border-gray-100 pt-4">
                      <p className="mb-2 text-xs font-bold uppercase tracking-wide text-gray-400">
                        {t.objectives}
                      </p>
                      <p className="text-sm leading-6 text-gray-600">
                        {event.objectives}
                      </p>
                    </div>
                  )}

                  <div className="mt-5 border-t border-gray-100 pt-4">
                    <span className="text-sm font-bold text-[var(--blue)]">
                      {t.viewDetails}
                    </span>
                  </div>
                </article>
              ))}
            </div>
          )}
        </div>
      </section>

      <section className="features" id="fonctionnalites">
        <div className="container">
          <div className="section-heading">
            <h2>{t.featuresTitle}</h2>
            <p>{t.featuresText}</p>
          </div>

          <div className="features-grid">
            {t.features.map((feature) => (
              <article className="feature-card" key={feature.title}>
                <div className="feature-icon">{feature.icon}</div>
                <h3>{feature.title}</h3>
                <p>{feature.description}</p>
              </article>
            ))}
          </div>
        </div>
      </section>

      <section className="cta">
        <div className="container">
          <h2>{t.ctaTitle}</h2>
          <p>{t.ctaText}</p>
          <Button onClick={() => router.push("/auth")}>{t.ctaButton}</Button>
        </div>
      </section>

      <footer className="footer">
        <div className="container footer-content">
          <BrandLogo href="/" size="sm" light showText />

          <span>
            © {new Date().getFullYear()} UBMA NOVA — {t.rights}
          </span>

          <span>{t.footerTagline}</span>
        </div>
      </footer>
    </main>
  );
}
