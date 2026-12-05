
"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";

import {
  createUserWithEmailAndPassword,
  signInWithEmailAndPassword,
  sendPasswordResetEmail,
  updateProfile,
  onAuthStateChanged,
} from "firebase/auth";

import {
  doc,
  setDoc,
  serverTimestamp,
} from "firebase/firestore";

import { auth, db } from "@/lib/firebase";

// Only allow internal application paths as return targets.
// The personal dashboard is the default destination.
function getSafeReturnUrl(defaultPath = "/profile") {
  if (typeof window === "undefined") {
    return defaultPath;
  }

  const params = new URLSearchParams(window.location.search);
  const returnUrl = params.get("returnUrl");

  if (
    returnUrl &&
    returnUrl.startsWith("/") &&
    !returnUrl.startsWith("//") &&
    !returnUrl.startsWith("/auth") &&
    !returnUrl.startsWith("/api")
  ) {
    return returnUrl;
  }

  return defaultPath;
}

export default function AuthPage() {
  const router = useRouter();

  const [isLogin, setIsLogin] = useState(false);

  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");

  const [accountType, setAccountType] = useState("");
  const [selectedProfile, setSelectedProfile] = useState("");

  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  // While a form is being submitted, the submit handler owns the redirect
  // (it may need to finish writing the Firestore profile first).
  const submittingRef = useRef(false);

  // Users who already have a session should never see the auth forms:
  // send them straight to their personal account.
  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (user) => {
      if (user && !submittingRef.current) {
        router.replace(getSafeReturnUrl());
      }
    });

    return () => unsubscribe();
  }, [router]);

  // Switch between signup and login.
  const switchMode = () => {
    setIsLogin(!isLogin);
    setMessage("");
    setError("");
    setPassword("");
    setConfirmPassword("");
  };

  // Signup and login.
  const handleSubmit = async (e) => {
    e.preventDefault();

    setError("");
    setMessage("");

    if (!email.trim() || !password) {
      setError("Veuillez remplir tous les champs obligatoires.");
      return;
    }

    if (!isLogin && !fullName.trim()) {
      setError("Veuillez saisir votre nom complet.");
      return;
    }

    if (!isLogin && !accountType) {
      setError("Veuillez choisir votre type de compte.");
      return;
    }

    if (!isLogin && !selectedProfile) {
      setError("Veuillez choisir votre profil.");
      return;
    }

    if (!isLogin && password !== confirmPassword) {
      setError("Les mots de passe ne correspondent pas.");
      return;
    }

    if (password.length < 6) {
      setError("Le mot de passe doit contenir au moins 6 caractères.");
      return;
    }

    setLoading(true);
    submittingRef.current = true;

    try {
      // LOGIN
      if (isLogin) {
        await signInWithEmailAndPassword(
          auth,
          email.trim(),
          password
        );

        // Return to the requested page after login.
        router.replace(getSafeReturnUrl());
      }

      // CREATE ACCOUNT
      else {
        const userCredential =
          await createUserWithEmailAndPassword(
            auth,
            email.trim(),
            password
          );

        const user = userCredential.user;

        await updateProfile(user, {
          displayName: fullName.trim(),
        });

        // Save account information in Firestore.
        await setDoc(doc(db, "users", user.uid), {
          uid: user.uid,
          fullName: fullName.trim(),
          email: email.trim().toLowerCase(),

          accountType: accountType,
          selectedProfile: selectedProfile,

          // Real roles will be managed separately.
          globalRoles: [],
          eventRoles: {},

          createdAt: serverTimestamp(),
        });

        // Return to the requested page after signup.
        router.replace(getSafeReturnUrl());
      }
    } catch (err) {
      console.error("Authentication error:", err);

      const messages = {
        "auth/email-already-in-use":
          "Cette adresse e-mail est déjà utilisée.",

        "auth/invalid-email":
          "Adresse e-mail invalide.",

        "auth/invalid-credential":
          "E-mail ou mot de passe incorrect.",

        "auth/user-not-found":
          "Aucun compte associé à cette adresse.",

        "auth/wrong-password":
          "Mot de passe incorrect.",

        "auth/weak-password":
          "Le mot de passe est trop faible.",

        "auth/too-many-requests":
          "Trop de tentatives. Réessayez plus tard.",

        "auth/network-request-failed":
          "Erreur réseau. Vérifiez votre connexion.",
      };

      setError(
        messages[err.code] ||
          "Une erreur est survenue. Veuillez réessayer."
      );
    } finally {
      submittingRef.current = false;
      setLoading(false);
    }
  };

  // FORGOT PASSWORD
  const handleForgotPassword = async () => {
    setError("");
    setMessage("");

    if (!email.trim()) {
      setError("Saisissez votre adresse e-mail d'abord.");
      return;
    }

    try {
      await sendPasswordResetEmail(auth, email.trim());

      setMessage(
        "Un lien de réinitialisation a été envoyé à votre adresse e-mail."
      );
    } catch (err) {
      if (err.code === "auth/user-not-found") {
        setError(
          "Aucun compte associé à cette adresse e-mail."
        );
      } else if (err.code === "auth/invalid-email") {
        setError("Adresse e-mail invalide.");
      } else {
        setError(
          "Impossible d'envoyer le lien. Veuillez réessayer."
        );
      }
    }
  };

  return (
    <main className="auth-page">
      <Link href="/" className="auth-back">
        ← Retour à l'accueil
      </Link>

      <div className="auth-layout">

        {/* LEFT SECTION */}
        <section className="auth-intro">

          <Link href="/" className="auth-brand">
            <span className="auth-brand-icon">A</span>
            <span>ANNOVA</span>
          </Link>

          <span className="auth-kicker">
            ESPACE UNIVERSITAIRE
          </span>

          <h1>
            La science avance
            <span> ensemble.</span>
          </h1>

          <p>
            Rejoignez ANNOVA et découvrez une nouvelle façon
            d'organiser, de gérer et de suivre les événements
            scientifiques universitaires.
          </p>

          <div className="auth-benefits">
            <div>
              <span>✓</span>
              Gestion centralisée des événements
            </div>

            <div>
              <span>✓</span>
              Suivi des demandes de validation
            </div>

            <div>
              <span>✓</span>
              Un espace adapté à chaque utilisateur
            </div>
          </div>

          <div className="auth-decoration">
            <div className="decoration-circle circle-one" />
            <div className="decoration-circle circle-two" />
            <div className="decoration-line" />
          </div>

        </section>

        {/* RIGHT SECTION */}
        <section className="auth-form-section">

          <div className="auth-card-wrapper">

            <div className={`auth-card ${isLogin ? "flipped" : ""}`}>

              <div className="auth-card-inner">

                {/* FRONT FACE: SIGN UP */}
                <div className="auth-face auth-front">

                  <div className="auth-heading">

                    <span className="auth-small-label">
                      BIENVENUE SUR ANNOVA
                    </span>

                    <h2>Créer un compte</h2>

                    <p>
                      Inscrivez-vous pour accéder à votre espace.
                    </p>

                  </div>

                  <form
                    onSubmit={handleSubmit}
                    className="auth-form"
                  >

                    <label htmlFor="signup-name">
                      Nom complet
                    </label>

                    <input
                      id="signup-name"
                      type="text"
                      placeholder="Votre nom complet"
                      value={fullName}
                      onChange={(e) =>
                        setFullName(e.target.value)
                      }
                      autoComplete="name"
                      required
                    />

                    <label htmlFor="signup-email">
                      Adresse e-mail
                    </label>

                    <input
                      id="signup-email"
                      type="email"
                      placeholder="exemple@universite.dz"
                      value={email}
                      onChange={(e) =>
                        setEmail(e.target.value)
                      }
                      autoComplete="email"
                      required
                    />

                    {/* ACCOUNT TYPE */}
                    <label htmlFor="accountType">
                      Type de compte
                    </label>

                    <select
                      id="accountType"
                      value={accountType}
                      onChange={(e) => {
                        setAccountType(e.target.value);
                        setSelectedProfile("");
                      }}
                      required
                    >
                      <option value="">
                        Choisir votre type de compte
                      </option>

                      <option value="university">
                        Membre de l'université
                      </option>

                      <option value="external">
                        Utilisateur externe
                      </option>
                    </select>

                    {/* PROFILE */}
                    {accountType && (
                      <>
                        <label htmlFor="selectedProfile">
                          Profil
                        </label>

                        <select
                          id="selectedProfile"
                          value={selectedProfile}
                          onChange={(e) =>
                            setSelectedProfile(e.target.value)
                          }
                          required
                        >
                          <option value="">
                            Choisir votre profil
                          </option>

                          {/* UNIVERSITY PROFILES */}
                          {accountType === "university" && (
                            <>
                              <option value="A1">
                                A1 — Participant universitaire
                              </option>

                              <option value="A2">
                                A2 — Enseignant / Organisateur
                              </option>

                              <option value="A3">
                                A3 — Personnel ATS
                              </option>

                              <option value="N2">
                                N2 — Doyen
                              </option>

                              <option value="N3">
                                N3 — Rectorat
                              </option>

                              <option value="N4">
                                N4 — Directeur de laboratoire
                              </option>

                              <option value="committee_member">
                                Membre du comité scientifique
                              </option>
                            </>
                          )}

                          {/* EXTERNAL PROFILES */}
                          {accountType === "external" && (
                            <>
                              <option value="external_participant">
                                Participant externe
                              </option>

                              <option value="external_author">
                                Auteur externe
                              </option>

                              <option value="external_evaluator">
                                Évaluateur externe
                              </option>
                            </>
                          )}
                        </select>
                      </>
                    )}

                    <label htmlFor="signup-password">
                      Mot de passe
                    </label>

                    <input
                      id="signup-password"
                      type="password"
                      placeholder="Minimum 6 caractères"
                      value={password}
                      onChange={(e) =>
                        setPassword(e.target.value)
                      }
                      autoComplete="new-password"
                      required
                    />

                    <label htmlFor="signup-confirm">
                      Confirmer le mot de passe
                    </label>

                    <input
                      id="signup-confirm"
                      type="password"
                      placeholder="Confirmez votre mot de passe"
                      value={confirmPassword}
                      onChange={(e) =>
                        setConfirmPassword(e.target.value)
                      }
                      autoComplete="new-password"
                      required
                    />

                    {error && (
                      <p className="auth-error">
                        {error}
                      </p>
                    )}

                    {message && (
                      <p className="auth-success">
                        {message}
                      </p>
                    )}

                    <button
                      className="auth-submit"
                      type="submit"
                      disabled={loading}
                    >
                      {loading
                        ? "Création en cours..."
                        : "Créer mon compte"}

                      {!loading && <span>→</span>}
                    </button>

                  </form>

                  <div className="auth-switch">
                    Vous avez déjà un compte ?

                    <button
                      type="button"
                      onClick={switchMode}
                    >
                      Se connecter
                    </button>
                  </div>

                </div>

                {/* BACK FACE: LOGIN */}
                <div className="auth-face auth-back-face">

                  <div className="auth-heading">

                    <span className="auth-small-label">
                      HEUREUX DE VOUS REVOIR
                    </span>

                    <h2>Connexion</h2>

                    <p>
                      Connectez-vous pour accéder à votre espace.
                    </p>

                  </div>

                  <form
                    onSubmit={handleSubmit}
                    className="auth-form"
                  >

                    <label htmlFor="login-email">
                      Adresse e-mail
                    </label>

                    <input
                      id="login-email"
                      type="email"
                      placeholder="Votre adresse e-mail"
                      value={email}
                      onChange={(e) =>
                        setEmail(e.target.value)
                      }
                      autoComplete="email"
                      required
                    />

                    <label htmlFor="login-password">
                      Mot de passe
                    </label>

                    <input
                      id="login-password"
                      type="password"
                      placeholder="Votre mot de passe"
                      value={password}
                      onChange={(e) =>
                        setPassword(e.target.value)
                      }
                      autoComplete="current-password"
                      required
                    />

                    <button
                      className="forgot-password"
                      type="button"
                      onClick={handleForgotPassword}
                    >
                      Mot de passe oublié ?
                    </button>

                    {error && (
                      <p className="auth-error">
                        {error}
                      </p>
                    )}

                    {message && (
                      <p className="auth-success">
                        {message}
                      </p>
                    )}

                    <button
                      className="auth-submit"
                      type="submit"
                      disabled={loading}
                    >
                      {loading
                        ? "Connexion en cours..."
                        : "Se connecter"}

                      {!loading && <span>→</span>}
                    </button>

                  </form>

                  <div className="auth-switch">
                    Vous n'avez pas encore de compte ?

                    <button
                      type="button"
                      onClick={switchMode}
                    >
                      Créer un compte
                    </button>
                  </div>

                </div>

              </div>
            </div>
          </div>

          <p className="auth-legal">
            © 2026 ANNOVA — Plateforme de gestion des événements
            scientifiques.
          </p>

        </section>
      </div>
    </main>
  );
}
