
"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import Image from "next/image";

import { onAuthStateChanged } from "firebase/auth";
import { doc, onSnapshot } from "firebase/firestore";

import { auth, db } from "@/lib/firebase";

const profileLabels = {
  A1: "Participant universitaire",
  A2: "Enseignant / Organisateur",
  A3: "Personnel ATS",
  N2: "Doyen",
  N3: "Rectorat",
  N4: "Directeur de laboratoire",
  committee_member: "Membre du comité scientifique",
  external_participant: "Participant externe",
  external_author: "Auteur externe",
  external_evaluator: "Évaluateur externe",
};

export default function Header() {
  const [mounted, setMounted] = useState(false);
  const [currentUser, setCurrentUser] = useState(null);
  const [userProfile, setUserProfile] = useState(null);

  useEffect(() => {
    setMounted(true);

    let unsubscribeProfile = () => {};

    const unsubscribeAuth = onAuthStateChanged(auth, (user) => {
      unsubscribeProfile();

      setCurrentUser(user);
      setUserProfile(null);

      if (user) {
        unsubscribeProfile = onSnapshot(
          doc(db, "users", user.uid),
          (snapshot) => {
            setUserProfile(
              snapshot.exists() ? snapshot.data() : null
            );
          },
          (error) => {
            console.error(
              "Erreur de récupération du profil :",
              error
            );
          }
        );
      }
    });

    return () => {
      unsubscribeAuth();
      unsubscribeProfile();
    };
  }, []);

  const displayName =
    userProfile?.fullName ||
    currentUser?.displayName ||
    currentUser?.email ||
    "Mon compte";

  const displayProfile =
    profileLabels[userProfile?.selectedProfile] ||
    "Profil utilisateur";

  return (
    <header className="navbar">
      <div className="container nav-content">

        {/* Logo */}
        <Link href="/" className="logo">

          <Image
            src="/images/university-logo.png"
            alt="Logo de l'université"
            width={55}
            height={55}
            priority
            className="object-contain"
          />

          <div>
            <div className="logo-name">
            UBMA NOVA
            </div>

            <div className="logo-subtitle">
              SCIENTIFIC EVENTS PLATFORM
            </div>
          </div>

        </Link>

        {/* Navigation */}
        <nav className="nav-links">

          <a href="/#accueil">
            Accueil
          </a>

          <a href="/#fonctionnalites">
            Fonctionnalités
          </a>

          <a href="/#apropos">
            À propos
          </a>

          {!mounted ? (
            <span className="btn btn-primary">
              Se connecter
            </span>
          ) : currentUser ? (
            <Link
              href="/profile"
              className="btn btn-primary"
            >
              <span className="flex flex-col items-start">
                <span>{displayName}</span>

                <span className="text-xs font-medium opacity-90">
                  {displayProfile}
                </span>
              </span>
            </Link>
          ) : (
            <Link
              href="/auth"
              className="btn btn-primary"
            >
              Se connecter
            </Link>
          )}

        </nav>
      </div>
    </header>
  );
}
