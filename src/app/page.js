
import Link from "next/link";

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

export default function Home() {
  return (
    <main>
      {/* Navigation */}
      <header className="navbar">
        <div className="container nav-content">
          <Link href="/" className="logo">
            <div className="logo-icon">A</div>
            <div>
              <div className="logo-name">ANNOVA</div>
              <div className="logo-subtitle">
                SCIENTIFIC EVENTS PLATFORM
              </div>
            </div>
          </Link>

          <nav className="nav-links">
            <a href="#accueil">Accueil</a>
            <a href="#fonctionnalites">Fonctionnalités</a>
            <a href="#apropos">À propos</a>
            <a href="/auth" className="btn btn-primary">
  Se connecter
</a>
          </nav>
        </div>
      </header>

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
            <a href="/auth" className="btn btn-primary">
  Commencer maintenant →
</a>

              <a href="#fonctionnalites" className="btn btn-outline">
                Découvrir la plateforme
              </a>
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

          <Link href="/auth" className="btn">
            Accéder à mon espace →
          </Link>
        </div>
      </section>

      {/* Footer */}
      <footer className="footer">
        <div className="container footer-content">
          <strong>ANNOVA</strong>

          <span>
            © 2026 ANNOVA — Tous droits réservés.
          </span>

          <span>Plateforme de gestion des événements scientifiques</span>
        </div>
      </footer>
    </main>
  );
}
