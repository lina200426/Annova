
"use client";

import { useState, useEffect } from "react";
import { translations } from "./translations";

import { auth, db } from "@/lib/firebase";

import { onAuthStateChanged } from "firebase/auth";

import {
  doc,
  getDoc,
  setDoc,
} from "firebase/firestore";

export default function useLanguage() {
  const [language, setLanguage] = useState("fr");
  const [isLoaded, setIsLoaded] = useState(false);

  // Load saved language and synchronize with Firebase
  useEffect(() => {
    let isMounted = true;

    // Apply language everywhere
    const applyLanguage = (newLanguage) => {
      if (!translations[newLanguage]) return;

      setLanguage(newLanguage);

      localStorage.setItem(
        "annova-language",
        newLanguage
      );

      window.dispatchEvent(
        new CustomEvent("annova-language-change", {
          detail: newLanguage,
        })
      );
    };

    // Load language from localStorage
    const savedLanguage = localStorage.getItem(
      "annova-language"
    );

    const initialLanguage =
      savedLanguage && translations[savedLanguage]
        ? savedLanguage
        : "fr";

    // Restore the saved language once the hook mounts (browser-only).
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setLanguage(initialLanguage);
    setIsLoaded(true);

    // Listen for language changes
    const handleLanguageChange = (event) => {
      if (translations[event.detail]) {
        setLanguage(event.detail);
      }
    };

    window.addEventListener(
      "annova-language-change",
      handleLanguageChange
    );

    // Synchronize with authenticated user
    const unsubscribeAuth = onAuthStateChanged(
      auth,
      async (user) => {
        if (!user || !isMounted) return;

        try {
          const userRef = doc(db, "users", user.uid);
          const userSnap = await getDoc(userRef);

          if (!isMounted) return;

          if (userSnap.exists()) {
            const userData = userSnap.data();

            // Use saved Firestore language if available
            if (
              userData.language &&
              translations[userData.language]
            ) {
              applyLanguage(userData.language);
            } else {
              // Save current language if not yet configured
              await setDoc(
                userRef,
                { language: initialLanguage },
                { merge: true }
              );
            }
          }
        } catch (error) {
          console.error(
            "Error synchronizing user language:",
            error
          );
        }
      }
    );

    return () => {
      isMounted = false;

      window.removeEventListener(
        "annova-language-change",
        handleLanguageChange
      );

      unsubscribeAuth();
    };
  }, []);

  // Change language
  const changeLanguage = async (newLanguage) => {
    if (!translations[newLanguage]) return;

    setLanguage(newLanguage);

    localStorage.setItem(
      "annova-language",
      newLanguage
    );

    window.dispatchEvent(
      new CustomEvent("annova-language-change", {
        detail: newLanguage,
      })
    );

    // Save language in Firestore if user is logged in
    const user = auth.currentUser;

    if (user) {
      try {
        await setDoc(
          doc(db, "users", user.uid),
          {
            language: newLanguage,
          },
          { merge: true }
        );
      } catch (error) {
        console.error(
          "Error saving user language:",
          error
        );
      }
    }
  };

  const t = translations[language] || translations.fr;

  // Keep the document language in sync for accessibility, SEO and correct
  // hyphenation. Runs in the browser only.
  useEffect(() => {
    if (typeof document === "undefined") return;
    document.documentElement.lang = language;
  }, [language]);

  return {
    language,
    changeLanguage,
    t,
    direction: "ltr",
    isLoaded,
  };
}
