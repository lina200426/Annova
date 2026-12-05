"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { Bell, Menu, X, UserRound } from "lucide-react";
import { onAuthStateChanged } from "firebase/auth";
import { collection, query, where, onSnapshot } from "firebase/firestore";
import { auth, db } from "@/lib/firebase";
import useLanguage from "@/lib/useLanguage";
import Sidebar from "./Sidebar";

export default function Header({ variant = "public" }) {
  const { language, changeLanguage } = useLanguage();
  const isParticipant = variant === "participant";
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

      if (!user || !isParticipant) {
        setUnreadCount(0);
        return;
      }

      const notificationsQuery = query(
        collection(db, "notifications"),
        where("userId", "==", user.uid)
      );

      notificationsUnsubscribe = onSnapshot(
        notificationsQuery,
        (snapshot) => setUnreadCount(
          snapshot.docs.filter((notification) => !notification.data().isRead).length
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
  }, [isParticipant]);

  return (
    <>
      <header className={`navbar ${isParticipant ? "participant-navbar" : ""}`}>
        <div className="container nav-content">
          {isParticipant && (
            <button
              type="button"
              className="participant-mobile-toggle"
              onClick={() => setSidebarOpen((open) => !open)}
              aria-label={sidebarOpen ? "Close menu" : "Open menu"}
              aria-expanded={sidebarOpen}
            >
              {sidebarOpen ? <X size={21} /> : <Menu size={21} />}
            </button>
          )}
          <Link href={isParticipant ? "/participant/MyRegistrations" : "/"} className="logo">
            <div className="logo-icon">A</div>
            <div>
              <div className="logo-name">ANNOVA</div>
              {!isParticipant && (
                <div className="logo-subtitle">
                  {isFrench ? "ÉVÉNEMENTS SCIENTIFIQUES" : "SCIENTIFIC EVENTS PLATFORM"}
                </div>
              )}
            </div>
          </Link>
          {isParticipant ? (
            <div className="participant-header-actions">
              <Link
                href="/profile"
                className="header-account"
                aria-label={isFrench ? "Mon compte" : "My account"}
                title={isFrench ? "Mon compte" : "My account"}
              >
                <UserRound size={21} strokeWidth={1.9} />
              </Link>
              <Link
                href="/participant/Notifications"
                className="header-notifications"
                aria-label={isFrench ? `${unreadCount} notifications non lues` : `${unreadCount} unread notifications`}
                title="Notifications"
              >
                <Bell size={21} strokeWidth={1.9} />
                {unreadCount > 0 && <span className="notification-count">{unreadCount > 99 ? "99+" : unreadCount}</span>}
              </Link>
              <div className="header-language" aria-label="Language selector">
                <button type="button" className={language === "fr" ? "active" : ""} onClick={() => changeLanguage("fr")}>FR</button>
                <span>|</span>
                <button type="button" className={language === "en" ? "active" : ""} onClick={() => changeLanguage("en")}>EN</button>
              </div>
            </div>
          ) : (
            <nav className="nav-links">
              <a href="#accueil">{isFrench ? "Accueil" : "Home"}</a>
              <a href="#fonctionnalites">{isFrench ? "Fonctionnalités" : "Features"}</a>
              <a href="#apropos">{isFrench ? "À propos" : "About"}</a>
              <div className="header-language">
                <button type="button" className={language === "fr" ? "active" : ""} onClick={() => changeLanguage("fr")}>FR</button>
                <span>|</span>
                <button type="button" className={language === "en" ? "active" : ""} onClick={() => changeLanguage("en")}>EN</button>
              </div>
              {currentUser ? (
                <Link href="/profile" className="btn btn-primary">
                  {isFrench ? "Mon compte" : "My account"}
                </Link>
              ) : (
                <Link href="/auth" className="btn btn-primary">
                  {isFrench ? "Se connecter" : "Sign in"}
                </Link>
              )}
            </nav>
          )}
        </div>
      </header>
      {isParticipant && <Sidebar isOpen={sidebarOpen} onClose={() => setSidebarOpen(false)} />}
    </>
  );
}
