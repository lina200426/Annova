
"use client";

import Link from "next/link";

import {
  LayoutDashboard,
  FileText,
  Clock,
  ClipboardCheck,
  UserRound,
  LogOut,
  History,
} from "lucide-react";

// ======================================
// MENUS DES 11 PROFILS
// ======================================

const roleMenus = {

  // A1 - Participant universitaire
  A1: [
    { label: "Dashboard", icon: LayoutDashboard, href: "#" },
    { label: "Événements", icon: FileText, href: "#" },
    { label: "Mes inscriptions", icon: ClipboardCheck, href: "#" },
    { label: "Mes participations", icon: History, href: "#" },
  ],

  // A2 - Enseignant / Organisateur
  A2: [
    { label: "Dashboard", icon: LayoutDashboard, href: "#" },
    { label: "Mes événements", icon: FileText, href: "#" },
    { label: "Soumissions", icon: ClipboardCheck, href: "#" },
    { label: "Participants", icon: UserRound, href: "#" },
    { label: "Historique", icon: History, href: "#" },
  ],

  // A3 - Personnel ATS
  A3: [
    { label: "Dashboard", icon: LayoutDashboard, href: "#" },
    { label: "Gestion administrative", icon: FileText, href: "#" },
    { label: "Utilisateurs", icon: UserRound, href: "#" },
    { label: "Événements", icon: ClipboardCheck, href: "#" },
  ],

  // N1 - Chef Département
  N1: [
    { label: "Dashboard", icon: LayoutDashboard, href: "#" },
    { label: "Mon département", icon: FileText, href: "#" },
    { label: "Enseignants", icon: UserRound, href: "#" },
    { label: "Événements", icon: ClipboardCheck, href: "#" },
    { label: "Historique", icon: History, href: "#" },
  ],

  // N2 - Doyen
  N2: [
    { label: "Dashboard", icon: LayoutDashboard, href: "#" },
    { label: "Ma faculté", icon: FileText, href: "#" },
    { label: "Départements", icon: UserRound, href: "#" },
    { label: "Événements", icon: ClipboardCheck, href: "#" },
    { label: "Statistiques", icon: History, href: "#" },
  ],

  // N3 - Rectorat
  N3: [
    { label: "Dashboard", icon: LayoutDashboard, href: "#" },
    { label: "Gestion globale", icon: FileText, href: "#" },
    { label: "Utilisateurs", icon: UserRound, href: "#" },
    { label: "Événements", icon: ClipboardCheck, href: "#" },
    { label: "Rapports", icon: History, href: "#" },
  ],

  // N4 - Directeur de laboratoire
  N4: [
    { label: "Dashboard", icon: LayoutDashboard, href: "#" },
    { label: "Mon laboratoire", icon: FileText, href: "#" },
    { label: "Membres", icon: UserRound, href: "#" },
    { label: "Publications", icon: ClipboardCheck, href: "#" },
    { label: "Historique", icon: History, href: "#" },
  ],

  // Comité scientifique
  committee_member: [
    { label: "Dashboard", icon: LayoutDashboard, href: "#" },
    { label: "Comité scientifique", icon: UserRound, href: "#" },
    { label: "Articles à examiner", icon: FileText, href: "#" },
    { label: "Décisions", icon: ClipboardCheck, href: "#" },
    { label: "Historique", icon: History, href: "#" },
  ],

  // Participant externe
  external_participant: [
    { label: "Dashboard", icon: LayoutDashboard, href: "#" },
    { label: "Événements", icon: FileText, href: "#" },
    { label: "Mes inscriptions", icon: ClipboardCheck, href: "#" },
    { label: "Historique", icon: History, href: "#" },
  ],

  // Auteur externe
  external_author: [
    { label: "Dashboard", icon: LayoutDashboard, href: "#" },
    { label: "Soumettre un article", icon: FileText, href: "#" },
    { label: "Mes soumissions", icon: ClipboardCheck, href: "#" },
    { label: "Révisions", icon: Clock, href: "#" },
    { label: "Historique", icon: History, href: "#" },
  ],

  // Évaluateur externe
  external_evaluator: [
    { label: "Dashboard", icon: LayoutDashboard, href: "/Evaluation/dashboardEvaluation" },
    { label: "Mes évaluations", icon: FileText, href: "#evaluations" },
    { label: "En attente", icon: Clock, href: "#evaluations" },
    { label: "En cours", icon: ClipboardCheck, href: "#evaluations" },
    { label: "Terminées", icon: History, href: "#evaluations" },
  ],

};

// ======================================
// LABELS DES PROFILS
// ======================================

const profileLabels = {
  A1: "Participant universitaire",
  A2: "Enseignant / Organisateur",
  A3: "Personnel ATS",
  N1: "Chef Département",
  N2: "Doyen",
  N3: "Rectorat",
  N4: "Directeur de laboratoire",
  committee_member: "Membre du comité scientifique",
  external_participant: "Participant externe",
  external_author: "Auteur externe",
  external_evaluator: "Évaluateur externe",
};

// ======================================
// SIDEBAR COMPONENT
// ======================================

export default function Sidebar({
  profile = "external_evaluator",
}) {

  const menuItems = roleMenus[profile] || [];

  const profileName =
    profileLabels[profile] || "Utilisateur";

  return (

    <aside className="eval-sidebar">

      {/* LOGO / ROLE */}

      <div className="eval-sidebar-heading">

        <div className="eval-sidebar-logo">
          <LayoutDashboard size={22} />
        </div>

        <div>
          <strong>Espace utilisateur</strong>
          <span>{profileName}</span>
        </div>

      </div>

      {/* MAIN MENU */}

      <div className="eval-menu-label">
        MENU PRINCIPAL
      </div>

      <nav className="eval-menu">

        {menuItems.map((item, index) => {

          const Icon = item.icon;

          return (

            <Link
              key={item.label}
              href={item.href}
              className={`eval-menu-link ${
                index === 0 ? "active" : ""
              }`}
            >

              <Icon size={18} strokeWidth={1.8} />

              <span>{item.label}</span>

            </Link>

          );

        })}

      </nav>

      {/* ACCOUNT */}

      <div className="eval-sidebar-bottom">

        <div className="eval-menu-label">
          MON COMPTE
        </div>

        <Link
          href="/profile"
          className="eval-menu-link"
        >
          <UserRound size={18} />
          <span>Mon profil</span>
        </Link>

        <Link
          href="/auth"
          className="eval-menu-link eval-logout"
        >
          <LogOut size={18} />
          <span>Déconnexion</span>
        </Link>

      </div>

    </aside>

  );
}
