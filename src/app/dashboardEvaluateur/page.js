"use client";

import { useMemo, useState } from "react";

const evaluations = [
  {
    id: "SUB-2026-001",
    title: "Artificial Intelligence in Healthcare",
    event: "International Conference on AI",
    assignedAt: "01 Dec 2026",
    deadline: "08 Dec 2026",
    status: "En attente",
  },
  {
    id: "SUB-2026-002",
    title: "Machine Learning for Smart Cities",
    event: "International Conference on AI",
    assignedAt: "28 Nov 2026",
    deadline: "06 Dec 2026",
    status: "En cours",
  },
  {
    id: "SUB-2026-003",
    title: "Cybersecurity in Cloud Computing",
    event: "Digital Science Forum",
    assignedAt: "25 Nov 2026",
    deadline: "03 Dec 2026",
    status: "Terminée",
  },
  {
    id: "SUB-2026-004",
    title: "Big Data Analysis and Applications",
    event: "Digital Science Forum",
    assignedAt: "02 Dec 2026",
    deadline: "10 Dec 2026",
    status: "En attente",
  },
];

export default function DashboardEvaluateur() {
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("Tous");
  const [selectedPaper, setSelectedPaper] = useState(null);

  const total = evaluations.length;
  const pending = evaluations.filter(
    (item) => item.status === "En attente"
  ).length;
  const inProgress = evaluations.filter(
    (item) => item.status === "En cours"
  ).length;
  const completed = evaluations.filter(
    (item) => item.status === "Terminée"
  ).length;

  const progress = total > 0 ? Math.round((completed / total) * 100) : 0;

  const filteredEvaluations = useMemo(() => {
    return evaluations.filter((item) => {
      const matchesSearch =
        item.title.toLowerCase().includes(search.toLowerCase()) ||
        item.id.toLowerCase().includes(search.toLowerCase()) ||
        item.event.toLowerCase().includes(search.toLowerCase());

      const matchesStatus =
        statusFilter === "Tous" || item.status === statusFilter;

      return matchesSearch && matchesStatus;
    });
  }, [search, statusFilter]);

  function getStatusClass(status) {
    if (status === "Terminée") return "eval-status-completed";
    if (status === "En cours") return "eval-status-progress";
    return "eval-status-pending";
  }

  return (
    <main className="eval-dashboard">
      {/* SIDEBAR */}
      <aside className="eval-sidebar">
        <div className="eval-brand">
          <div className="eval-brand-icon">S</div>
          <div>
            <h2>SCIENTIA</h2>
            <span>Scientific Events</span>
          </div>
        </div>

        <div className="eval-sidebar-label">MENU PRINCIPAL</div>

        <nav className="eval-nav">
          <a href="/dashboard" className="eval-nav-link active">
            <span className="eval-nav-icon">▦</span>
            Dashboard
          </a>

          <a href="#evaluations" className="eval-nav-link">
            <span className="eval-nav-icon">▤</span>
            Mes évaluations
          </a>

          <a
            href="#evaluations"
            className="eval-nav-link"
            onClick={() => setStatusFilter("En attente")}
          >
            <span className="eval-nav-icon">◷</span>
            En attente
          </a>

          <a
            href="#evaluations"
            className="eval-nav-link"
            onClick={() => setStatusFilter("En cours")}
          >
            <span className="eval-nav-icon">◉</span>
            En cours
          </a>

          <a
            href="#evaluations"
            className="eval-nav-link"
            onClick={() => setStatusFilter("Terminée")}
          >
            <span className="eval-nav-icon">✓</span>
            Terminées
          </a>
        </nav>

        <div className="eval-sidebar-bottom">
          <div className="eval-sidebar-label">COMPTE</div>

          <a href="#profile" className="eval-nav-link">
            <span className="eval-nav-icon">⚙</span>
            Mon profil
          </a>

          <a href="/" className="eval-nav-link eval-logout">
            <span className="eval-nav-icon">↪</span>
            Déconnexion
          </a>
        </div>

        <div className="eval-sidebar-footer">
          © 2026 Scientia Platform
        </div>
      </aside>

      {/* MAIN CONTENT */}
      <section className="eval-main">
        {/* TOPBAR */}
        <header className="eval-topbar">
          <div className="eval-breadcrumb">
            <span>Pages</span>
            <span>/</span>
            <strong>Dashboard</strong>
          </div>

          <div className="eval-topbar-right">
            <button
              type="button"
              className="eval-notification"
              aria-label="Notifications"
              title="Notifications"
            >
              ♧
              <span className="eval-notification-dot"></span>
            </button>

            <div className="eval-user">
              <div className="eval-avatar">JD</div>
              <div className="eval-user-info">
                <strong>Jean Dupont</strong>
                <span>Évaluateur</span>
              </div>
            </div>
          </div>
        </header>

        {/* PAGE INTRO */}
        <div className="eval-page-heading">
          <div>
            <span className="eval-eyebrow">ESPACE ÉVALUATEUR</span>
            <h1>Bonjour, Jean 👋</h1>
            <p>
              Bienvenue dans votre espace. Retrouvez ici le suivi de vos
              évaluations et les articles qui vous sont assignés.
            </p>
          </div>

          <div className="eval-date">
            <span>AUJOURD’HUI</span>
            <strong>04 Décembre 2026</strong>
          </div>
        </div>

        {/* STATISTICS */}
        <div className="eval-stats-grid">
          <div className="eval-stat-card">
            <div className="eval-stat-top">
              <span className="eval-stat-icon navy">▤</span>
              <span className="eval-stat-caption">Toutes les missions</span>
            </div>
            <strong className="eval-stat-number">{total}</strong>
            <span className="eval-stat-description">
              Articles assignés
            </span>
          </div>

          <div className="eval-stat-card">
            <div className="eval-stat-top">
              <span className="eval-stat-icon orange">◷</span>
              <span className="eval-stat-caption">À traiter</span>
            </div>
            <strong className="eval-stat-number">{pending}</strong>
            <span className="eval-stat-description">
              Évaluations en attente
            </span>
          </div>

          <div className="eval-stat-card">
            <div className="eval-stat-top">
              <span className="eval-stat-icon blue">◉</span>
              <span className="eval-stat-caption">Travail en cours</span>
            </div>
            <strong className="eval-stat-number">{inProgress}</strong>
            <span className="eval-stat-description">
              Évaluations commencées
            </span>
          </div>

          <div className="eval-stat-card">
            <div className="eval-stat-top">
              <span className="eval-stat-icon green">✓</span>
              <span className="eval-stat-caption">Finalisées</span>
            </div>
            <strong className="eval-stat-number">{completed}</strong>
            <span className="eval-stat-description">
              Évaluations terminées
            </span>
          </div>
        </div>

        {/* PROGRESS */}
        <section className="eval-progress-card">
          <div className="eval-progress-info">
            <div>
              <span className="eval-section-label">VOTRE ACTIVITÉ</span>
              <h2>Progression des évaluations</h2>
              <p>
                Suivez votre avancement sur l’ensemble des articles assignés.
              </p>
            </div>

            <div className="eval-progress-percentage">
              <strong>{progress}%</strong>
              <span>Complété</span>
            </div>
          </div>

          <div className="eval-progress-track">
            <div
              className="eval-progress-fill"
              style={{ width: `${progress}%` }}
            ></div>
          </div>

          <div className="eval-progress-footer">
            <span>
              <i className="eval-dot completed"></i>
              {completed} terminée(s)
            </span>
            <span>
              <i className="eval-dot pending"></i>
              {pending} en attente
            </span>
            <span>
              <i className="eval-dot progress"></i>
              {inProgress} en cours
            </span>
          </div>
        </section>

        {/* EVALUATIONS TABLE */}
        <section className="eval-table-section" id="evaluations">
          <div className="eval-table-heading">
            <div>
              <span className="eval-section-label">GESTION DES ARTICLES</span>
              <h2>Mes articles assignés</h2>
              <p>Consultez et gérez les articles à évaluer.</p>
            </div>

            <span className="eval-total-badge">
              {filteredEvaluations.length} article(s)
            </span>
          </div>

          {/* SEARCH AND FILTER */}
          <div className="eval-toolbar">
            <div className="eval-search">
              <span>⌕</span>
              <input
                type="text"
                placeholder="Rechercher un article, une référence..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
              />
            </div>

            <select
              className="eval-filter"
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              aria-label="Filtrer par statut"
            >
              <option value="Tous">Tous les statuts</option>
              <option value="En attente">En attente</option>
              <option value="En cours">En cours</option>
              <option value="Terminée">Terminée</option>
            </select>
          </div>

          {/* TABLE */}
          <div className="eval-table-wrapper">
            <table className="eval-table">
              <thead>
                <tr>
                  <th>ARTICLE</th>
                  <th>ÉVÉNEMENT</th>
                  <th>DATE D’ASSIGNATION</th>
                  <th>DATE LIMITE</th>
                  <th>STATUT</th>
                  <th>ACTION</th>
                </tr>
              </thead>

              <tbody>
                {filteredEvaluations.map((item) => (
                  <tr key={item.id}>
                    <td>
                      <div className="eval-article-cell">
                        <strong>{item.title}</strong>
                        <span>{item.id}</span>
                      </div>
                    </td>

                    <td>
                      <span className="eval-event-name">{item.event}</span>
                    </td>

                    <td>{item.assignedAt}</td>

                    <td>
                      <span className="eval-deadline">{item.deadline}</span>
                    </td>

                    <td>
                      <span
                        className={`eval-status ${getStatusClass(item.status)}`}
                      >
                        <i></i>
                        {item.status}
                      </span>
                    </td>

                    <td>
                      <button
                        type="button"
                        className="eval-action-btn"
                        onClick={() => setSelectedPaper(item)}
                      >
                        Détails <span>→</span>
                      </button>
                    </td>
                  </tr>
                ))}

                {filteredEvaluations.length === 0 && (
                  <tr>
                    <td colSpan="6">
                      <div className="eval-empty">
                        <span>⌕</span>
                        <strong>Aucun article trouvé</strong>
                        <p>
                          Essayez de modifier votre recherche ou votre filtre.
                        </p>
                      </div>
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </section>

        {/* FOOTER */}
        <footer className="eval-footer">
          <span>© 2026 Scientia. Tous droits réservés.</span>
          <span>Plateforme de gestion des manifestations scientifiques</span>
        </footer>
      </section>

      {/* PAPER DETAILS MODAL */}
      {selectedPaper && (
        <div
          className="eval-modal-overlay"
          onClick={() => setSelectedPaper(null)}
        >
          <div
            className="eval-modal"
            onClick={(e) => e.stopPropagation()}
          >
            <button
              type="button"
              className="eval-modal-close"
              onClick={() => setSelectedPaper(null)}
              aria-label="Fermer"
            >
              ×
            </button>

            <span className="eval-section-label">DÉTAILS DE L’ARTICLE</span>
            <h2>{selectedPaper.title}</h2>

            <div className="eval-modal-details">
              <div>
                <span>Référence</span>
                <strong>{selectedPaper.id}</strong>
              </div>
              <div>
                <span>Événement</span>
                <strong>{selectedPaper.event}</strong>
              </div>
              <div>
                <span>Date d’assignation</span>
                <strong>{selectedPaper.assignedAt}</strong>
              </div>
              <div>
                <span>Date limite</span>
                <strong>{selectedPaper.deadline}</strong>
              </div>
              <div>
                <span>Statut</span>
                <strong>{selectedPaper.status}</strong>
              </div>
            </div>

            <p className="eval-modal-note">
              Les informations détaillées du manuscrit seront affichées ici
              après la connexion avec les données des soumissions.
            </p>

            <button
              type="button"
              className="eval-modal-button"
              onClick={() => setSelectedPaper(null)}
            >
              Fermer
            </button>
          </div>
        </div>
      )}
    </main>
  );
}