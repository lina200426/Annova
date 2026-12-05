"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import {
  Bell,
  Menu,
  X,
  UserRound,
  ArrowLeft,
  Globe,
} from "lucide-react";

import { onAuthStateChanged } from "firebase/auth";
import { collection, query, where, onSnapshot } from "firebase/firestore";

import { auth, db } from "@/lib/firebase";
import useLanguage from "@/lib/useLanguage";
import BrandLogo from "./BrandLogo";

export default function Header({ variant = "public", onBack }) {
  const { language, changeLanguage } = useLanguage();

  const isDashboard = variant === "participant" || variant === "dashboard";
  const isFrench = language === "fr";

  const [unreadCount, setUnreadCount] = useState(0);
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [currentUser, setCurrentUser] = useState(null);

  useEffect(() => {
    let notificationsUnsubscribe = null;

    const authUnsubscribe = onAuthStateChanged(auth, (user) => {
      setCurrentUser(user);

      if (notificationsUnsubscribe) {
        notificationsUnsubscribe();
        notificationsUnsubscribe = null;
      }

      if (!user || !isDashboard) {
        setUnreadCount(0);
        return;
      }

      const notificationsQuery = query(
        collection(db, "notifications"),
        where("userId", "==", user.uid)
      );

      notificationsUnsubscribe = onSnapshot(
        notificationsQuery,
        (snapshot) =>
          setUnreadCount(
            snapshot.docs.filter(
              (notification) => !notification.data().isRead
            ).length
          ),
        (error) => {
          console.error("Notifications counter error:", error);
          setUnreadCount(0);
        }
      );
    });

    return () => {
      authUnsubscribe();
      if (notificationsUnsubscribe) notificationsUnsubscribe();
    };
  }, [isDashboard]);

  const toggleSidebar = () => {
    setSidebarOpen((value) => !value);
    window.dispatchEvent(new Event("ubma-sidebar-toggle"));
  };

  const closeSidebar = () => {
    setSidebarOpen(false);
    window.dispatchEvent(new Event("ubma-sidebar-close"));
  };

  return (
    <header className={`navbar ${isDashboard ? "participant-navbar" : ""}`}>
      <div className="container nav-content">
        <div className="navbar-left">
          {isDashboard && (
            <button
              type="button"
              className="participant-mobile-toggle"
              onClick={toggleSidebar}
              aria-label={
                sidebarOpen
                  ? isFrench
                    ? "Fermer le menu"
                    : "Close menu"
                  : isFrench
                    ? "Ouvrir le menu"
                    : "Open menu"
              }
              aria-expanded={sidebarOpen}
            >
              {sidebarOpen ? <X size={21} /> : <Menu size={21} />}
            </button>
          )}

          {onBack && (
            <button
              type="button"
              className="navbar-back"
              onClick={onBack}
              aria-label={isFrench ? "Retour" : "Back"}
            >
              <ArrowLeft size={18} />
            </button>
          )}

          <BrandLogo
            href={isDashboard ? "/profile" : "/"}
            size="md"
            showText
            subtitle={
              isDashboard
                ? undefined
                : isFrench
                  ? "ÉVÉNEMENTS SCIENTIFIQUES"
                  : "SCIENTIFIC EVENTS"
            }
          />
        </div>

        {isDashboard ? (
          <div className="participant-header-actions">
            <Link
              href="/participant/Notifications"
              className="header-notifications"
              aria-label={
                isFrench
                  ? `${unreadCount} notification(s) non lue(s)`
                  : `${unreadCount} unread notification(s)`
              }
              title={isFrench ? "Notifications" : "Notifications"}
            >
              <Bell size={21} strokeWidth={1.9} />
              {unreadCount > 0 && (
                <span className="notification-count">
                  {unreadCount > 99 ? "99+" : unreadCount}
                </span>
              )}
            </Link>

            <div className="header-language" aria-label="Language selector">
              <button
                type="button"
                className={language === "fr" ? "active" : ""}
                onClick={() => changeLanguage("fr")}
                aria-pressed={language === "fr"}
              >
                FR
              </button>
              <span>|</span>
              <button
                type="button"
                className={language === "en" ? "active" : ""}
                onClick={() => changeLanguage("en")}
                aria-pressed={language === "en"}
              >
                EN
              </button>
            </div>

            <Link
              href="/profile"
              className="header-account"
              aria-label={isFrench ? "Mon compte" : "My account"}
              title={isFrench ? "Mon compte" : "My account"}
              onClick={closeSidebar}
            >
              <UserRound size={21} strokeWidth={1.9} />
            </Link>
          </div>
        ) : (
          <nav className="nav-links">
            <Link href="/#accueil">{isFrench ? "Accueil" : "Home"}</Link>
            <Link href="/#evenements">
              {isFrench ? "Événements" : "Events"}
            </Link>
            <Link href="/#fonctionnalites">
              {isFrench ? "Fonctionnalités" : "Features"}
            </Link>
            <Link href="/#apropos">
              {isFrench ? "À propos" : "About"}
            </Link>

            <div className="header-language" aria-label="Language selector">
              <button
                type="button"
                className={language === "fr" ? "active" : ""}
                onClick={() => changeLanguage("fr")}
                aria-pressed={language === "fr"}
              >
                FR
              </button>
              <span>|</span>
              <button
                type="button"
                className={language === "en" ? "active" : ""}
                onClick={() => changeLanguage("en")}
                aria-pressed={language === "en"}
              >
                EN
              </button>
            </div>

            {currentUser ? (
              <Link href="/profile" className="btn btn-primary">
                <UserRound size={16} className="mr-2" />
                {isFrench ? "Mon espace" : "My space"}
              </Link>
            ) : (
              <Link href="/auth" className="btn btn-primary">
                <Globe size={16} className="mr-2" />
                {isFrench ? "Se connecter" : "Sign in"}
              </Link>
            )}
          </nav>
        )}
      </div>
    </header>
  );
}
