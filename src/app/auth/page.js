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

import { doc, setDoc, serverTimestamp } from "firebase/firestore";

import { auth, db } from "@/lib/firebase";
import useLanguage from "@/lib/useLanguage";
import BrandLogo from "@/components/layout/BrandLogo";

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

const copy = {
  fr: {
    backHome: "← Retour à l'accueil",
    kicker: "ESPACE UNIVERSITAIRE",
    heroTitleA: "La science avance",
    heroTitleB: " ensemble.",
    heroText:
      "Rejoignez UBMA NOVA et découvrez une nouvelle façon d'organiser, de gérer et de suivre les événements scientifiques universitaires.",
    benefits: [
      "Gestion centralisée des événements",
      "Suivi des demandes de validation",
      "Un espace adapté à chaque utilisateur",
    ],
    welcome: "BIENVENUE SUR UBMA NOVA",
    signupTitle: "Créer un compte",
    signupSubtitle: "Inscrivez-vous pour accéder à votre espace.",
    fullName: "Nom complet",
    fullNamePlaceholder: "Votre nom complet",
    email: "Adresse e-mail",
    emailPlaceholder: "exemple@universite.dz",
    accountType: "Type de compte",
    chooseAccountType: "Choisir votre type de compte",
    university: "Membre de l'université",
    external: "Utilisateur externe",
    profile: "Profil",
    chooseProfile: "Choisir votre profil",
    password: "Mot de passe",
    passwordPlaceholder: "Minimum 6 caractères",
    confirmPassword: "Confirmer le mot de passe",
    confirmPlaceholder: "Confirmez votre mot de passe",
    createAccount: "Créer mon compte",
    creating: "Création en cours...",
    alreadyAccount: "Vous avez déjà un compte ?",
    signIn: "Se connecter",
    welcomeBack: "HEUREUX DE VOUS REVOIR",
    loginTitle: "Connexion",
    loginSubtitle: "Connectez-vous pour accéder à votre espace.",
    loginEmailPlaceholder: "Votre adresse e-mail",
    loginPasswordPlaceholder: "Votre mot de passe",
    forgot: "Mot de passe oublié ?",
    signingIn: "Connexion en cours...",
    noAccount: "Vous n'avez pas encore de compte ?",
    createOne: "Créer un compte",
    legal: "© 2026 UBMA NOVA — Plateforme de gestion des événements scientifiques.",
    requiredFields: "Veuillez remplir tous les champs obligatoires.",
    nameRequired: "Veuillez saisir votre nom complet.",
    accountTypeRequired: "Veuillez choisir votre type de compte.",
    profileRequired: "Veuillez choisir votre profil.",
    passwordMismatch: "Les mots de passe ne correspondent pas.",
    passwordTooShort: "Le mot de passe doit contenir au moins 6 caractères.",
    enterEmail: "Saisissez votre adresse e-mail d'abord.",
    resetSent: "Un lien de réinitialisation a été envoyé à votre adresse e-mail.",
    resetError: "Impossible d'envoyer le lien. Veuillez réessayer.",
    noAccountForEmail: "Aucun compte associé à cette adresse e-mail.",
    invalidEmail: "Adresse e-mail invalide.",
    genericError: "Une erreur est survenue. Veuillez réessayer.",
    profiles: {
      A1: "A1 — Participant universitaire",
      A2: "A2 — Enseignant / Organisateur",
      A3: "A3 — Personnel ATS",
      N2: "N2 — Doyen",
      N3: "N3 — Rectorat",
      N4: "N4 — Directeur de laboratoire",
      committee_member: "Membre du comité scientifique",
      external_participant: "Participant externe",
      external_author: "Auteur externe",
      external_evaluator: "Évaluateur externe",
    },
    errors: {
      "auth/email-already-in-use": "Cette adresse e-mail est déjà utilisée.",
      "auth/invalid-email": "Adresse e-mail invalide.",
      "auth/invalid-credential": "E-mail ou mot de passe incorrect.",
      "auth/user-not-found": "Aucun compte associé à cette adresse.",
      "auth/wrong-password": "Mot de passe incorrect.",
      "auth/weak-password": "Le mot de passe est trop faible.",
      "auth/too-many-requests": "Trop de tentatives. Réessayez plus tard.",
      "auth/network-request-failed": "Erreur réseau. Vérifiez votre connexion.",
    },
  },
  en: {
    backHome: "← Back to home",
    kicker: "UNIVERSITY SPACE",
    heroTitleA: "Science moves",
    heroTitleB: " forward, together.",
    heroText:
      "Join UBMA NOVA and discover a new way to organize, manage and track university scientific events.",
    benefits: [
      "Centralized event management",
      "Validation request tracking",
      "A workspace tailored to every user",
    ],
    welcome: "WELCOME TO UBMA NOVA",
    signupTitle: "Create an account",
    signupSubtitle: "Sign up to access your workspace.",
    fullName: "Full name",
    fullNamePlaceholder: "Your full name",
    email: "Email address",
    emailPlaceholder: "example@university.dz",
    accountType: "Account type",
    chooseAccountType: "Choose your account type",
    university: "University member",
    external: "External user",
    profile: "Profile",
    chooseProfile: "Choose your profile",
    password: "Password",
    passwordPlaceholder: "Minimum 6 characters",
    confirmPassword: "Confirm password",
    confirmPlaceholder: "Confirm your password",
    createAccount: "Create my account",
    creating: "Creating account...",
    alreadyAccount: "Already have an account?",
    signIn: "Sign in",
    welcomeBack: "GLAD TO SEE YOU AGAIN",
    loginTitle: "Sign in",
    loginSubtitle: "Sign in to access your workspace.",
    loginEmailPlaceholder: "Your email address",
    loginPasswordPlaceholder: "Your password",
    forgot: "Forgot password?",
    signingIn: "Signing in...",
    noAccount: "Don't have an account yet?",
    createOne: "Create an account",
    legal: "© 2026 UBMA NOVA — Scientific events management platform.",
    requiredFields: "Please fill in all required fields.",
    nameRequired: "Please enter your full name.",
    accountTypeRequired: "Please choose your account type.",
    profileRequired: "Please choose your profile.",
    passwordMismatch: "Passwords do not match.",
    passwordTooShort: "Password must be at least 6 characters.",
    enterEmail: "Enter your email address first.",
    resetSent: "A reset link has been sent to your email address.",
    resetError: "Unable to send the link. Please try again.",
    noAccountForEmail: "No account is associated with this email address.",
    invalidEmail: "Invalid email address.",
    genericError: "Something went wrong. Please try again.",
    profiles: {
      A1: "A1 — University participant",
      A2: "A2 — Teacher / Organizer",
      A3: "A3 — Administrative staff",
      N2: "N2 — Dean",
      N3: "N3 — Rectorate",
      N4: "N4 — Laboratory director",
      committee_member: "Scientific committee member",
      external_participant: "External participant",
      external_author: "External author",
      external_evaluator: "External evaluator",
    },
    errors: {
      "auth/email-already-in-use": "This email address is already in use.",
      "auth/invalid-email": "Invalid email address.",
      "auth/invalid-credential": "Incorrect email or password.",
      "auth/user-not-found": "No account is associated with this address.",
      "auth/wrong-password": "Incorrect password.",
      "auth/weak-password": "The password is too weak.",
      "auth/too-many-requests": "Too many attempts. Please try again later.",
      "auth/network-request-failed": "Network error. Check your connection.",
    },
  },
};

const UNIVERSITY_PROFILES = ["A1", "A2", "A3", "N2", "N3", "N4", "committee_member"];
const EXTERNAL_PROFILES = [
  "external_participant",
  "external_author",
  "external_evaluator",
];

export default function AuthPage() {
  const router = useRouter();
  const { language, changeLanguage } = useLanguage();

  const currentLanguage = language === "en" ? "en" : "fr";
  const t = copy[currentLanguage];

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

  const submittingRef = useRef(false);

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (user) => {
      if (user && !submittingRef.current) {
        router.replace(getSafeReturnUrl());
      }
    });

    return () => unsubscribe();
  }, [router]);

  const switchMode = () => {
    setIsLogin(!isLogin);
    setMessage("");
    setError("");
    setPassword("");
    setConfirmPassword("");
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    setError("");
    setMessage("");

    if (!email.trim() || !password) {
      setError(t.requiredFields);
      return;
    }

    if (!isLogin && !fullName.trim()) {
      setError(t.nameRequired);
      return;
    }

    if (!isLogin && !accountType) {
      setError(t.accountTypeRequired);
      return;
    }

    if (!isLogin && !selectedProfile) {
      setError(t.profileRequired);
      return;
    }

    if (!isLogin && password !== confirmPassword) {
      setError(t.passwordMismatch);
      return;
    }

    if (password.length < 6) {
      setError(t.passwordTooShort);
      return;
    }

    setLoading(true);
    submittingRef.current = true;

    try {
      if (isLogin) {
        await signInWithEmailAndPassword(auth, email.trim(), password);
        router.replace(getSafeReturnUrl());
      } else {
        const userCredential = await createUserWithEmailAndPassword(
          auth,
          email.trim(),
          password
        );

        const user = userCredential.user;

        await updateProfile(user, { displayName: fullName.trim() });

        await setDoc(doc(db, "users", user.uid), {
          uid: user.uid,
          fullName: fullName.trim(),
          email: email.trim().toLowerCase(),
          accountType,
          selectedProfile,
          language: currentLanguage,
          globalRoles: [],
          eventRoles: {},
          createdAt: serverTimestamp(),
        });

        router.replace(getSafeReturnUrl());
      }
    } catch (err) {
      console.error("Authentication error:", err);
      setError(t.errors[err.code] || t.genericError);
    } finally {
      submittingRef.current = false;
      setLoading(false);
    }
  };

  const handleForgotPassword = async () => {
    setError("");
    setMessage("");

    if (!email.trim()) {
      setError(t.enterEmail);
      return;
    }

    try {
      await sendPasswordResetEmail(auth, email.trim());
      setMessage(t.resetSent);
    } catch (err) {
      if (err.code === "auth/user-not-found") {
        setError(t.noAccountForEmail);
      } else if (err.code === "auth/invalid-email") {
        setError(t.invalidEmail);
      } else {
        setError(t.resetError);
      }
    }
  };

  const profiles =
    accountType === "external" ? EXTERNAL_PROFILES : UNIVERSITY_PROFILES;

  return (
    <main className="auth-page">
      <div className="auth-topbar">
        <Link href="/" className="auth-back">
          {t.backHome}
        </Link>

        <div className="header-language" aria-label="Language selector">
          <button
            type="button"
            className={language === "fr" ? "active" : ""}
            onClick={() => changeLanguage("fr")}
          >
            FR
          </button>
          <span>|</span>
          <button
            type="button"
            className={language === "en" ? "active" : ""}
            onClick={() => changeLanguage("en")}
          >
            EN
          </button>
        </div>
      </div>

      <div className="auth-layout">
        <section className="auth-intro">
          <BrandLogo
            href="/"
            size="lg"
            light
            showText
            subtitle={currentLanguage === "fr" ? "Événements scientifiques" : "Scientific events"}
          />

          <span className="auth-kicker">{t.kicker}</span>

          <h1>
            {t.heroTitleA}
            <span>{t.heroTitleB}</span>
          </h1>

          <p>{t.heroText}</p>

          <div className="auth-benefits">
            {t.benefits.map((benefit) => (
              <div key={benefit}>
                <span>✓</span>
                {benefit}
              </div>
            ))}
          </div>

          <div className="auth-decoration">
            <div className="decoration-circle circle-one" />
            <div className="decoration-circle circle-two" />
            <div className="decoration-line" />
          </div>
        </section>

        <section className="auth-form-section">
          <div className="auth-card-wrapper">
            <div className={`auth-card ${isLogin ? "flipped" : ""}`}>
              <div className="auth-card-inner">
                {/* SIGN UP */}
                <div className="auth-face auth-front">
                  <div className="auth-heading">
                    <span className="auth-small-label">{t.welcome}</span>
                    <h2>{t.signupTitle}</h2>
                    <p>{t.signupSubtitle}</p>
                  </div>

                  <form onSubmit={handleSubmit} className="auth-form">
                    <label htmlFor="signup-name">{t.fullName}</label>
                    <input
                      id="signup-name"
                      type="text"
                      placeholder={t.fullNamePlaceholder}
                      value={fullName}
                      onChange={(e) => setFullName(e.target.value)}
                      autoComplete="name"
                      required
                    />

                    <label htmlFor="signup-email">{t.email}</label>
                    <input
                      id="signup-email"
                      type="email"
                      placeholder={t.emailPlaceholder}
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      autoComplete="email"
                      required
                    />

                    <label htmlFor="accountType">{t.accountType}</label>
                    <select
                      id="accountType"
                      value={accountType}
                      onChange={(e) => {
                        setAccountType(e.target.value);
                        setSelectedProfile("");
                      }}
                      required
                    >
                      <option value="">{t.chooseAccountType}</option>
                      <option value="university">{t.university}</option>
                      <option value="external">{t.external}</option>
                    </select>

                    {accountType && (
                      <>
                        <label htmlFor="selectedProfile">{t.profile}</label>
                        <select
                          id="selectedProfile"
                          value={selectedProfile}
                          onChange={(e) => setSelectedProfile(e.target.value)}
                          required
                        >
                          <option value="">{t.chooseProfile}</option>
                          {profiles.map((profile) => (
                            <option key={profile} value={profile}>
                              {t.profiles[profile]}
                            </option>
                          ))}
                        </select>
                      </>
                    )}

                    <label htmlFor="signup-password">{t.password}</label>
                    <input
                      id="signup-password"
                      type="password"
                      placeholder={t.passwordPlaceholder}
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      autoComplete="new-password"
                      required
                    />

                    <label htmlFor="signup-confirm">{t.confirmPassword}</label>
                    <input
                      id="signup-confirm"
                      type="password"
                      placeholder={t.confirmPlaceholder}
                      value={confirmPassword}
                      onChange={(e) => setConfirmPassword(e.target.value)}
                      autoComplete="new-password"
                      required
                    />

                    {error && <p className="auth-error">{error}</p>}
                    {message && <p className="auth-success">{message}</p>}

                    <button
                      className="auth-submit"
                      type="submit"
                      disabled={loading}
                    >
                      {loading ? t.creating : t.createAccount}
                      {!loading && <span>→</span>}
                    </button>
                  </form>

                  <div className="auth-switch">
                    {t.alreadyAccount}
                    <button type="button" onClick={switchMode}>
                      {t.signIn}
                    </button>
                  </div>
                </div>

                {/* LOGIN */}
                <div className="auth-face auth-back-face">
                  <div className="auth-heading">
                    <span className="auth-small-label">{t.welcomeBack}</span>
                    <h2>{t.loginTitle}</h2>
                    <p>{t.loginSubtitle}</p>
                  </div>

                  <form onSubmit={handleSubmit} className="auth-form">
                    <label htmlFor="login-email">{t.email}</label>
                    <input
                      id="login-email"
                      type="email"
                      placeholder={t.loginEmailPlaceholder}
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      autoComplete="email"
                      required
                    />

                    <label htmlFor="login-password">{t.password}</label>
                    <input
                      id="login-password"
                      type="password"
                      placeholder={t.loginPasswordPlaceholder}
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      autoComplete="current-password"
                      required
                    />

                    <button
                      className="forgot-password"
                      type="button"
                      onClick={handleForgotPassword}
                    >
                      {t.forgot}
                    </button>

                    {error && <p className="auth-error">{error}</p>}
                    {message && <p className="auth-success">{message}</p>}

                    <button
                      className="auth-submit"
                      type="submit"
                      disabled={loading}
                    >
                      {loading ? t.signingIn : t.signIn}
                      {!loading && <span>→</span>}
                    </button>
                  </form>

                  <div className="auth-switch">
                    {t.noAccount}
                    <button type="button" onClick={switchMode}>
                      {t.createOne}
                    </button>
                  </div>
                </div>
              </div>
            </div>
          </div>

          <p className="auth-legal">{t.legal}</p>
        </section>
      </div>
    </main>
  );
}
