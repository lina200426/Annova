"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";

import {
  LayoutDashboard,
  CalendarDays,
  FileText,
  FolderOpen,
  Award,
  Bell,
  LogOut,
  Plus,
  ClipboardList,
  ClipboardCheck,
  Landmark,
  UserRound,
  Users,
  BookOpen,
  ChevronRight,
  Globe,
  Ticket,
  Clock,
  ScanLine,
  Languages,
  Gavel,
  FileSearch,
} from "lucide-react";

import { onAuthStateChanged, signOut } from "firebase/auth";
import { doc, getDoc } from "firebase/firestore";

import useLanguage from "@/lib/useLanguage";
import { auth, db } from "@/lib/firebase";
import BrandLogo from "./BrandLogo";

const ROLE_LABELS = {
  A1: { fr: "Participant universitaire", en: "University participant" },
  A2: { fr: "Enseignant / Organisateur", en: "Teacher / Organizer" },
  A3: { fr: "Personnel ATS", en: "Administrative staff" },
  N2: { fr: "Doyen", en: "Dean" },
  N3: { fr: "Rectorat", en: "Rectorate" },
  N4: { fr: "Directeur de laboratoire", en: "Laboratory director" },
  committee_member: { fr: "Comité scientifique", en: "Scientific committee" },
  external_participant: { fr: "Participant externe", en: "External participant" },
  external_author: { fr: "Auteur externe", en: "External author" },
  external_evaluator: { fr: "Évaluateur externe", en: "External evaluator" },
};

const PARTICIPANT_ROLES = [
  "A1",
  "A2",
  "A3",
  "committee_member",
  "external_participant",
  "external_author",
  "external_evaluator",
];

const ORGANIZER_ROLES = ["A2", "N2", "N3", "N4"];
const AUTHOR_ROLES = ["A2", "external_author"];

function getNavGroups(isFrench) {
  const L = (fr, en) => (isFrench ? fr : en);

  return [
    {
      id: "account",
      label: L("MON COMPTE", "MY ACCOUNT"),
      items: [
        {
          href: "/profile",
          label: L("Mon espace", "My space"),
          icon: LayoutDashboard,
          roles: null,
        },
        {
          href: "/participant/Notifications",
          label: L("Notifications", "Notifications"),
          icon: Bell,
          roles: null,
        },
      ],
    },
    {
      id: "participant",
      label: L("ESPACE PARTICIPANT", "PARTICIPANT AREA"),
      items: [
        {
          href: "/#evenements",
          label: L("Événements", "Events"),
          icon: Globe,
          roles: PARTICIPANT_ROLES,
        },
        {
          href: "/participant/Registration",
          label: L("Nouvelle inscription", "New registration"),
          icon: Ticket,
          roles: PARTICIPANT_ROLES,
        },
        {
          href: "/participant/MyRegistrations",
          label: L("Mes inscriptions", "My registrations"),
          icon: CalendarDays,
          roles: PARTICIPANT_ROLES,
        },
        {
          href: "/participant/Documents",
          label: L("Mes documents", "My documents"),
          icon: FolderOpen,
          roles: PARTICIPANT_ROLES,
        },
        {
          href: "/participant/Certificates",
          label: L("Mes attestations", "My certificates"),
          icon: Award,
          roles: PARTICIPANT_ROLES,
        },
        {
          href: "/participant/Attendance",
          label: L("Contrôle des présences", "Attendance check-in"),
          icon: ScanLine,
          roles: ["A3"],
        },
      ],
    },
    {
      id: "organizer",
      label: L("ORGANISATION", "ORGANIZATION"),
      items: [
        {
          href: "/organisateur/creation",
          label: L("Créer une manifestation", "Create an event"),
          icon: Plus,
          roles: ORGANIZER_ROLES,
        },
        {
          href: "/organisateur/mes-manifestations",
          label: L("Mes manifestations", "My events"),
          icon: ClipboardList,
          roles: ORGANIZER_ROLES,
        },
        {
          href: "/doyen/validation",
          label: L("Validation du doyen", "Dean validation"),
          icon: ClipboardCheck,
          roles: ["N2"],
        },
        {
          href: "/rectorat/validation",
          label: L("Validation du rectorat", "Rectorate validation"),
          icon: Landmark,
          roles: ["N3"],
        },
      ],
    },
    {
      id: "evaluation",
      label: L("ÉVALUATION SCIENTIFIQUE", "SCIENTIFIC EVALUATION"),
      items: [
        {
          href: "/Evaluation/dashboardEvaluation",
          label: L("Mes évaluations", "My evaluations"),
          icon: FileSearch,
          roles: null,
        },
        {
          href: "/Evaluation/president",
          label: L("Décisions du comité", "Committee decisions"),
          icon: Gavel,
          roles: [
            "A2",
            "N2",
            "N4",
            "committee_member",
            "external_evaluator",
          ],
        },
      ],
    },
    {
      id: "author",
      label: L("ESPACE AUTEUR", "AUTHOR AREA"),
      items: [
        {
          href: "/auteur/soumission",
          label: L("Soumettre une communication", "Submit a paper"),
          icon: FileText,
          roles: AUTHOR_ROLES,
        },
        {
          href: "/auteur/mes-soumissions",
          label: L("Mes soumissions", "My submissions"),
          icon: BookOpen,
          roles: AUTHOR_ROLES,
        },
      ],
    },
  ];
}

export default function Sidebar({ isOpen, onClose = () => {} }) {
  const { language, changeLanguage } = useLanguage();
  const pathname = usePathname();
  const router = useRouter();

  const isFrench = language === "fr";

  const [internalOpen, setInternalOpen] = useState(false);
  const [user, setUser] = useState(null);
  const [profile, setProfile] = useState(null);
  const [logoutLoading, setLogoutLoading] = useState(false);

  const open = typeof isOpen === "boolean" ? isOpen : internalOpen;

  const close = () => {
    setInternalOpen(false);
    onClose();
  };

  // The header's mobile button toggles the sidebar through a tiny event so the
  // two components stay independent.
  useEffect(() => {
    const toggle = () => setInternalOpen((value) => !value);
    const closeEvent = () => setInternalOpen(false);

    window.addEventListener("ubma-sidebar-toggle", toggle);
    window.addEventListener("ubma-sidebar-close", closeEvent);

    return () => {
      window.removeEventListener("ubma-sidebar-toggle", toggle);
      window.removeEventListener("ubma-sidebar-close", closeEvent);
    };
  }, []);

  useEffect(() => {
    let active = true;

    const unsubscribe = onAuthStateChanged(auth, async (currentUser) => {
      if (!active) return;

      setUser(currentUser);

      if (!currentUser) {
        setProfile(null);
        return;
      }

      try {
        const snapshot = await getDoc(doc(db, "users", currentUser.uid));

        if (!active) return;

        setProfile(snapshot.exists() ? snapshot.data() : null);
      } catch (error) {
        console.error("Sidebar profile error:", error);
      }
    });

    return () => {
      active = false;
      unsubscribe();
    };
  }, []);

  const role = profile?.selectedProfile || null;

  const groups = useMemo(() => {
    return getNavGroups(isFrench)
      .map((group) => ({
        ...group,
        items: group.items.filter(
          (item) => !item.roles || !role || item.roles.includes(role)
        ),
      }))
      .filter((group) => group.items.length > 0);
  }, [isFrench, role]);

  const displayName =
    profile?.fullName || user?.displayName || user?.email || "";

  const roleLabel = role
    ? ROLE_LABELS[role]?.[isFrench ? "fr" : "en"] || role
    : isFrench
      ? "Membre"
      : "Member";

  const initials = (displayName || "U")
    .split(" ")
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase())
    .join("");

  const handleLogout = async () => {
    if (logoutLoading) return;

    try {
      setLogoutLoading(true);
      await signOut(auth);
      router.replace("/auth");
    } catch (error) {
      console.error("Logout error:", error);
      setLogoutLoading(false);
    }
  };

  return (
    <>
      <button
        type="button"
        className={`participant-sidebar-backdrop ${open ? "is-visible" : ""}`}
        onClick={close}
        aria-label={isFrench ? "Fermer le menu" : "Close menu"}
      />

      <aside
        className={`participant-sidebar ${open ? "is-open" : ""}`}
        aria-label={isFrench ? "Navigation du compte" : "Account navigation"}
      >
        <div className="participant-sidebar-brand">
          <BrandLogo
            href="/profile"
            size="sm"
            light
            showText
            subtitle={isFrench ? "Événements scientifiques" : "Scientific events"}
          />
        </div>

        <div className="participant-sidebar-user">
          <span className="participant-sidebar-avatar" aria-hidden="true">
            {initials || <UserRound size={18} />}
          </span>

          <span className="participant-sidebar-user-text">
            <strong>{displayName || (isFrench ? "Mon compte" : "My account")}</strong>
            <small>{roleLabel}</small>
          </span>
        </div>

        <nav className="participant-sidebar-nav">
          {groups.map((group) => (
            <div className="participant-sidebar-group" key={group.id}>
              <span className="participant-sidebar-label">{group.label}</span>

              {group.items.map((item) => {
                const Icon = item.icon;
                const active =
                  item.href.startsWith("/#")
                    ? false
                    : pathname === item.href ||
                      pathname?.startsWith(`${item.href}/`);

                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    onClick={close}
                    className={`participant-sidebar-link ${
                      active ? "active" : ""
                    }`}
                  >
                    <Icon size={18} strokeWidth={1.9} />
                    <span>{item.label}</span>
                    <ChevronRight
                      className="participant-sidebar-chevron"
                      size={15}
                    />
                  </Link>
                );
              })}
            </div>
          ))}
        </nav>

        <div className="participant-sidebar-footer">
          <div className="participant-sidebar-language">
            <Languages size={16} strokeWidth={1.9} />
            <button
              type="button"
              className={language === "fr" ? "active" : ""}
              onClick={() => changeLanguage("fr")}
              aria-pressed={language === "fr"}
            >
              FR
            </button>
            <span>/</span>
            <button
              type="button"
              className={language === "en" ? "active" : ""}
              onClick={() => changeLanguage("en")}
              aria-pressed={language === "en"}
            >
              EN
            </button>
          </div>

          <button
            type="button"
            className="participant-sidebar-logout"
            onClick={handleLogout}
            disabled={logoutLoading}
          >
            {logoutLoading ? (
              <>
                <Clock size={17} strokeWidth={1.9} />
                <span>{isFrench ? "Déconnexion..." : "Signing out..."}</span>
              </>
            ) : (
              <>
                <LogOut size={17} strokeWidth={1.9} />
                <span>{isFrench ? "Se déconnecter" : "Sign out"}</span>
              </>
            )}
          </button>
        </div>
      </aside>
    </>
  );
}
