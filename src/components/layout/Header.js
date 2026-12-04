
import Link from "next/link";

export default function Header() {
  return (
    <header className="navbar">
      <div className="container nav-content">

        {/* Logo */}
        <Link href="/" className="logo">
          <div className="logo-icon">A</div>

          <div>
            <div className="logo-name">ANNOVA</div>
            <div className="logo-subtitle">
              SCIENTIFIC EVENTS PLATFORM
            </div>
          </div>
        </Link>

        {/* Navigation */}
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
  );
}
