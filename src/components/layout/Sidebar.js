
"use client";

import { useEffect } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";

import {
  CalendarDays,
  LayoutDashboard,
  FolderOpen,
  Award,
  ChevronRight,
} from "lucide-react";

import useLanguage from "@/lib/useLanguage";

export default function Sidebar({ isOpen = false, onClose = () => {} }) {
  const { language } = useLanguage();
  const pathname = usePathname();

  const isFrench = language === "fr";

  // Hide Sidebar on all payment pages
  const isPaymentPage =
    pathname?.startsWith("/participant/Payment") ||
    pathname === "/participant/PaymentResult";

  useEffect(() => {
    onClose();
  }, [pathname]);

  // Do not display Sidebar on payment pages
  if (isPaymentPage) {
    return null;
  }

  const menuItems = [
    {
      href: "/participant/MyRegistrations",
      label: isFrench ? "Mes inscriptions" : "My registrations",
      icon: CalendarDays,
    },
    {
      href: "/participant/Registration",
      label: isFrench ? "Nouvelle inscription" : "New registration",
      icon: LayoutDashboard,
    },
    {
      href: "/participant/Documents",
      label: isFrench ? "Mes documents" : "My documents",
      icon: FolderOpen,
    },
    {
      href: "/participant/Certificates",
      label: isFrench ? "Mes attestations" : "My certificates",
      icon: Award,
    },
  ];

  return (
    <>
      <button
        type="button"
        className={`participant-sidebar-backdrop ${
          isOpen ? "is-visible" : ""
        }`}
        onClick={onClose}
        aria-label={isFrench ? "Fermer le menu" : "Close menu"}
      />

      <aside
        className={`participant-sidebar ${
          isOpen ? "is-open" : ""
        }`}
      >
        <div className="participant-sidebar-heading">
          <span className="participant-sidebar-kicker">
            ANNOVA SPACE
          </span>

          <h2>
            {isFrench ? "Mon espace" : "My space"}
          </h2>

          <p>
            {isFrench
              ? "Gérez votre participation"
              : "Manage your participation"}
          </p>
        </div>

        <nav
          className="participant-sidebar-nav"
          aria-label={
            isFrench
              ? "Navigation du compte"
              : "Account navigation"
          }
        >
          <span className="participant-sidebar-label">
            {isFrench ? "ESPACE PERSONNEL" : "PERSONAL AREA"}
          </span>

          {menuItems.map((item) => {
            const Icon = item.icon;

            const active =
              pathname === item.href ||
              pathname?.startsWith(`${item.href}/`);

            return (
              <Link
                key={item.href}
                href={item.href}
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
        </nav>
      </aside>
    </>
  );
}
