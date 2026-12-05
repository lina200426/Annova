"use client"; 

import Sidebar from "@/components/layout/Sidebar";

import { useMemo, useState } from "react";
import Link from "next/link";

import Header from "@/components/layout/Header";

import {
  LayoutDashboard,
  FileText,
  Clock3,
  ClipboardCheck,
  UserRound,
  LogOut,
  Bell,
  Search,
  CalendarDays,
  ArrowUpRight,
  ArrowRight,
  CheckCircle2,
  CircleAlert,
  Hourglass,
  BookOpen,
  ChartNoAxesCombined,
  X,
  CalendarClock,
  ChevronRight,
} from "lucide-react";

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

const upcomingDeadlines = [
  {
    title: "Machine Learning for Smart Cities",
    reference: "SUB-2026-002",
    date: "06 Décembre 2026",
    days: "2 jours",
    urgent: true,
  },
  {
    title: "Artificial Intelligence in Healthcare",
    reference: "SUB-2026-001",
    date: "08 Décembre 2026",
    days: "4 jours",
    urgent: false,
  },
  {
    title: "Big Data Analysis and Applications",
    reference: "SUB-2026-004",
    date: "10 Décembre 2026",
    days: "6 jours",
    urgent: false,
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

  const progress =
    total > 0 ? Math.round((completed / total) * 100) : 0;

  const filteredEvaluations = useMemo(() => {
    return evaluations.filter((item) => {
      const query = search.toLowerCase();

      const matchesSearch =
        item.title.toLowerCase().includes(query) ||
        item.id.toLowerCase().includes(query) ||
        item.event.toLowerCase().includes(query);

      const matchesStatus =
        statusFilter === "Tous" ||
        item.status === statusFilter;

      return matchesSearch && matchesStatus;
    });
  }, [search, statusFilter]);

  const getStatusClass = (status) => {
    switch (status) {
      case "Terminée":
        return "eval-status-completed";
      case "En cours":
        return "eval-status-progress";
      default:
        return "eval-status-pending";
    }
  };

  const menuItems = [
    {
      label: "Dashboard",
      icon: LayoutDashboard,
      href: "/dashboard",
      active: true,
    },
    {
      label: "Mes évaluations",
      icon: FileText,
      href: "#evaluations",
    },
    {
      label: "En attente",
      icon: Clock3,
      href: "#evaluations",
      filter: "En attente",
    },
    {
      label: "En cours",
      icon: Hourglass,
      href: "#evaluations",
      filter: "En cours",
    },
    {
      label: "Terminées",
      icon: ClipboardCheck,
      href: "#evaluations",
      filter: "Terminée",
    },
  ];

  return (
    <div className="eval-page">

      {/* MAIN HEADER */}
      <Header />

      <div className="eval-layout">

      <Sidebar profile="external_evaluator" />

        {/* MAIN CONTENT */}
        <main className="eval-main">

          {/* WELCOME */}
          <section className="eval-welcome">
            <div>
              <span className="eval-eyebrow">
                ESPACE ÉVALUATEUR
              </span>

              <h1>Tableau de bord</h1>

              <p>
                Gérez vos articles assignés et suivez
                l'avancement de vos évaluations.
              </p>
            </div>

            <div className="eval-welcome-actions">
              <div className="eval-date-box">
                <CalendarDays size={17} />

                <div>
                  <span>AUJOURD'HUI</span>
                  <strong>04 Décembre 2026</strong>
                </div>
              </div>

              <button
                className="eval-bell"
                type="button"
                aria-label="Notifications"
              >
                <Bell size={19} />
                <span></span>
              </button>
            </div>
          </section>

          {/* STATISTICS */}
          <section className="eval-stats-grid">

            <div className="eval-stat-card">
              <div className="eval-stat-header">
                <div className="eval-stat-icon navy">
                  <FileText size={21} />
                </div>
                <span className="eval-stat-tag">Total</span>
              </div>

              <h2>{total}</h2>
              <p>Articles assignés</p>

              <div className="eval-stat-bottom">
                <span>Toutes vos missions</span>
                <ArrowUpRight size={16} />
              </div>
            </div>

            <div className="eval-stat-card">
              <div className="eval-stat-header">
                <div className="eval-stat-icon orange">
                  <Clock3 size={21} />
                </div>
                <span className="eval-stat-tag">À traiter</span>
              </div>

              <h2>{pending}</h2>
              <p>En attente</p>

              <div className="eval-stat-bottom">
                <span>Non commencées</span>
                <ArrowUpRight size={16} />
              </div>
            </div>

            <div className="eval-stat-card">
              <div className="eval-stat-header">
                <div className="eval-stat-icon blue">
                  <Hourglass size={21} />
                </div>
                <span className="eval-stat-tag">En cours</span>
              </div>

              <h2>{inProgress}</h2>
              <p>Évaluations en cours</p>

              <div className="eval-stat-bottom">
                <span>À finaliser</span>
                <ArrowUpRight size={16} />
              </div>
            </div>

            <div className="eval-stat-card">
              <div className="eval-stat-header">
                <div className="eval-stat-icon green">
                  <CheckCircle2 size={21} />
                </div>
                <span className="eval-stat-tag">Finalisées</span>
              </div>

              <h2>{completed}</h2>
              <p>Évaluations terminées</p>

              <div className="eval-stat-bottom">
                <span>Travail accompli</span>
                <ArrowUpRight size={16} />
              </div>
            </div>

          </section>

          {/* DASHBOARD GRID */}
          <section className="eval-overview-grid">

            {/* PROGRESS CARD */}
            <div className="eval-panel eval-progress-panel">

              <div className="eval-panel-heading">
                <div>
                  <h2>Progression des évaluations</h2>
                  <p>Votre activité globale</p>
                </div>

                <span className="eval-panel-icon">
                  <ChartNoAxesCombined size={19} />
                </span>
              </div>

              <div className="eval-progress-content">

                <div className="eval-progress-circle">
                  <svg viewBox="0 0 120 120">
                    <circle
                      cx="60"
                      cy="60"
                      r="49"
                      className="eval-circle-bg"
                    />

                    <circle
                      cx="60"
                      cy="60"
                      r="49"
                      className="eval-circle-value"
                      style={{
                        strokeDasharray: `${progress * 3.078} 308`,
                      }}
                    />
                  </svg>

                  <div className="eval-circle-text">
                    <strong>{progress}%</strong>
                    <span>Complété</span>
                  </div>
                </div>

                <div className="eval-progress-legend">

                  <div>
                    <span className="legend-dot green-dot"></span>
                    <span>Terminées</span>
                    <strong>{completed}</strong>
                  </div>

                  <div>
                    <span className="legend-dot blue-dot"></span>
                    <span>En cours</span>
                    <strong>{inProgress}</strong>
                  </div>

                  <div>
                    <span className="legend-dot orange-dot"></span>
                    <span>En attente</span>
                    <strong>{pending}</strong>
                  </div>

                </div>

              </div>

              <div className="eval-progress-message">
                <CheckCircle2 size={16} />
                <span>
                  Vous avez terminé {completed} évaluation(s) sur {total}.
                </span>
              </div>

            </div>

            {/* DEADLINES CARD */}
            <div className="eval-panel eval-deadlines-panel">

              <div className="eval-panel-heading">
                <div>
                  <h2>Prochaines échéances</h2>
                  <p>Les délais de vos évaluations</p>
                </div>

                <CalendarClock
                  size={20}
                  className="eval-heading-icon"
                />
              </div>

              <div className="eval-deadlines-list">

                {upcomingDeadlines.map((item) => (
                  <div
                    className="eval-deadline-item"
                    key={item.reference}
                  >
                    <div className={`eval-deadline-icon ${
                      item.urgent ? "urgent" : ""
                    }`}>
                      {item.urgent ? (
                        <CircleAlert size={18} />
                      ) : (
                        <CalendarDays size={18} />
                      )}
                    </div>

                    <div className="eval-deadline-info">
                      <strong>{item.title}</strong>
                      <span>{item.date}</span>
                    </div>

                    <span className={`eval-days ${
                      item.urgent ? "urgent" : ""
                    }`}>
                      {item.days}
                    </span>
                  </div>
                ))}

              </div>

              <div className="eval-deadline-footer">
                <span>Respectez les délais de soumission.</span>
                <ArrowRight size={16} />
              </div>

            </div>

          </section>

          {/* ARTICLES TABLE */}
          <section className="eval-panel eval-table-panel" id="evaluations">

            <div className="eval-panel-heading">
              <div>
                <h2>Mes articles assignés</h2>
                <p>
                  Retrouvez les articles qui nécessitent votre évaluation.
                </p>
              </div>

              <span className="eval-total-badge">
                {filteredEvaluations.length} articles
              </span>
            </div>

            {/* SEARCH AND FILTER */}
            <div className="eval-toolbar">

              <div className="eval-search">
                <Search size={18} />

                <input
                  type="text"
                  placeholder="Rechercher un article..."
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                />
              </div>

              <select
                className="eval-filter"
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value)}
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
                    <th>ASSIGNATION</th>
                    <th>DEADLINE</th>
                    <th>STATUT</th>
                    <th>ACTION</th>
                  </tr>
                </thead>

                <tbody>

                  {filteredEvaluations.map((item) => (
                    <tr key={item.id}>

                      <td>
                        <div className="eval-article-cell">
                          <div className="eval-paper-icon">
                            <FileText size={17} />
                          </div>

                          <div>
                            <strong>{item.title}</strong>
                            <span>{item.id}</span>
                          </div>
                        </div>
                      </td>

                      <td>
                        <span className="eval-event-name">
                          {item.event}
                        </span>
                      </td>

                      <td>{item.assignedAt}</td>

                      <td>
                        <span className="eval-deadline">
                          {item.deadline}
                        </span>
                      </td>

                      <td>
                        <span className={`eval-status ${getStatusClass(item.status)}`}>
                          <i></i>
                          {item.status}
                        </span>
                      </td>

                      <td>
                        <button
                          className="eval-action-btn"
                          type="button"
                          onClick={() => setSelectedPaper(item)}
                        >
                          Détails
                          <ChevronRight size={15} />
                        </button>
                      </td>

                    </tr>
                  ))}

                  {filteredEvaluations.length === 0 && (
                    <tr>
                      <td colSpan="6">
                        <div className="eval-empty">
                          <Search size={30} />
                          <strong>Aucun article trouvé</strong>
                          <p>
                            Modifiez votre recherche ou votre filtre.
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
            <span>© 2026 UBMA NOVA</span>
            <span>Scientific Events Platform</span>
          </footer>

        </main>
      </div>

      {/* DETAILS MODAL */}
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
              className="eval-modal-close"
              onClick={() => setSelectedPaper(null)}
              type="button"
            >
              <X size={19} />
            </button>

            <span className="eval-eyebrow">
              DÉTAILS DE L'ARTICLE
            </span>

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
                <span>Date d'assignation</span>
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
              Les détails du manuscrit seront disponibles dans
              la page de consultation et d'évaluation.
            </p>

            <button
              className="eval-modal-button"
              onClick={() => setSelectedPaper(null)}
              type="button"
            >
              Fermer
            </button>
          </div>
        </div>
      )}

    </div>
  );
}
