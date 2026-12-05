
"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";

import {
  Mic,
  Users,
  GraduationCap,
  CalendarDays,
  MapPin,
  UserRound,
  Check,
  ArrowRight,
  Info,
  Monitor,
  Building2,
  AlertTriangle,
} from "lucide-react";

import Header from "@/components/layout/Header";
import Button from "@/components/ui/Button";
import useLanguage from "../../../lib/useLanguage";

import { auth, db } from "@/lib/firebase";
import { onAuthStateChanged } from "firebase/auth";

import {
  addDoc,
  collection,
  doc,
  getDoc,
  increment,
  runTransaction,
  serverTimestamp,
} from "firebase/firestore";

/*
  Default pricing example from IN-01.

  Base price = 3000 DA
  Presenter: 0% discount  -> 3000 DA
  Attendee: 33.333...%    -> 2000 DA
  Student: 83.333...%     -> 500 DA

  The organizer can override these values in the event document.
*/

const categories = {
  presenter: {
    fr: "Présentateur",
    en: "Presenter",
    description: "presenterDesc",
    icon: Mic,
    basePrice: 3000,
    discountPercent: 0,
  },

  attendee: {
    fr: "Auditeur",
    en: "Attendee",
    description: "attendeeDesc",
    icon: Users,
    basePrice: 3000,
    discountPercent: 100 / 3,
  },

  student: {
    fr: "Étudiant",
    en: "Student",
    description: "studentDesc",
    icon: GraduationCap,
    basePrice: 3000,
    discountPercent: 250 / 3,
  },
};

export default function Registration() {
  const router = useRouter();
  const { language } = useLanguage();

  const currentLanguage = language === "en" ? "en" : "fr";

  const [currentUser, setCurrentUser] = useState(null);
  const [authLoading, setAuthLoading] = useState(true);

  const [isLoaded, setIsLoaded] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const [category, setCategory] = useState("student");
  const [participationMode, setParticipationMode] =
    useState("Présentiel");

  const [consent, setConsent] = useState(false);

  const [event, setEvent] = useState({
    id: "",
    name: "International Scientific Conference",
    date: "",
    location: "",
    capacity: 100,
    onsiteRegisteredCount: 0,
    pricing: {},
  });

  const [form, setForm] = useState({
    firstName: "",
    lastName: "",
    email: "",
    institution: "",
    department: "",
    academicLevel: "",
  });

  const t = {
    fr: {
      backToDashboard: "Retour au tableau de bord",
      registrationTitle: "Inscription à l'événement",
      registrationSubtitle:
        "Remplissez le formulaire pour participer à cet événement.",

      eventDate: "Date",
      eventLocation: "Lieu",
      notSpecified: "Non spécifié",

      personalInformation: "Informations personnelles",
      firstName: "Prénom",
      lastName: "Nom",
      email: "Adresse e-mail",
      institution: "Institution / Université",
      department: "Département",
      academicLevel: "Niveau académique",

      chooseCategory: "Choisissez votre catégorie",
      presenterDesc:
        "Chercheur présentant un travail scientifique.",
      attendeeDesc:
        "Personne assistant à l'événement sans présenter de recherche.",
      studentDesc:
        "Tarif spécial réservé aux étudiants.",

      participationMode: "Mode de participation",
      inPerson: "Présentiel",
      online: "En ligne",
      inPersonDescription:
        "Participation sur place à l'université.",
      onlineDescription:
        "Participation à distance.",

      capacity: "Capacité présentielle",
      placesAvailable: "places disponibles",
      noPlaces: "Les inscriptions en présentiel sont complètes.",
      onlineStillAvailable:
        "Vous pouvez choisir la participation en ligne.",

      consent:
        "J'accepte l'utilisation de mes données personnelles dans le cadre de la gestion de cet événement.",

      registrationNote:
        "Vérifiez vos informations avant de continuer.",

      continuePayment: "Continuer vers le paiement",
      loading: "Enregistrement...",

      requiredFields: "Veuillez remplir tous les champs obligatoires.",
      invalidEmail: "Veuillez saisir une adresse e-mail valide.",
      consentRequired:
        "Vous devez accepter l'utilisation de vos données personnelles.",
      eventNotFound:
        "Cet événement est introuvable. Veuillez réessayer.",
      alreadyRegistered:
        "Vous êtes déjà inscrit à cet événement.",
      capacityReached:
        "La capacité maximale en présentiel est atteinte. Choisissez le mode en ligne.",
      registrationError:
        "Une erreur est survenue lors de l'inscription. Réessayez.",
    },

    en: {
      backToDashboard: "Back to dashboard",
      registrationTitle: "Event Registration",
      registrationSubtitle:
        "Fill in the form to participate in this event.",

      eventDate: "Date",
      eventLocation: "Location",
      notSpecified: "Not specified",

      personalInformation: "Personal Information",
      firstName: "First Name",
      lastName: "Last Name",
      email: "Email Address",
      institution: "Institution / University",
      department: "Department",
      academicLevel: "Academic Level",

      chooseCategory: "Choose your category",
      presenterDesc:
        "Researcher presenting a scientific paper.",
      attendeeDesc:
        "Person attending the event without presenting research.",
      studentDesc:
        "Special rate reserved for students.",

      participationMode: "Participation Mode",
      inPerson: "In Person",
      online: "Online",
      inPersonDescription:
        "Attend the event at the university.",
      onlineDescription:
        "Attend the event remotely.",

      capacity: "In-person capacity",
      placesAvailable: "places available",
      noPlaces: "In-person registration is full.",
      onlineStillAvailable:
        "You can choose online participation.",

      consent:
        "I agree to the use of my personal data for managing this event.",

      registrationNote:
        "Please check your information before continuing.",

      continuePayment: "Continue to payment",
      loading: "Registering...",

      requiredFields: "Please fill in all required fields.",
      invalidEmail: "Please enter a valid email address.",
      consentRequired:
        "You must accept the use of your personal data.",
      eventNotFound:
        "This event could not be found. Please try again.",
      alreadyRegistered:
        "You are already registered for this event.",
      capacityReached:
        "The in-person capacity has been reached. Choose online participation.",
      registrationError:
        "An error occurred during registration. Please try again.",
    },
  }[currentLanguage];

  // Calculate the final price internally.
  // The price is saved in Firestore for the payment page.

  const selectedCategory = categories[category];

  const pricing = event.pricing?.[category] || {};

  const basePrice = Number(
    pricing.basePrice ?? selectedCategory.basePrice
  );

  const discountPercent = Number(
    pricing.discountPercent ??
    selectedCategory.discountPercent
  );

  const finalPrice = Math.max(
    0,
    Math.round(
      basePrice * (1 - discountPercent / 100)
    )
  );

  const remainingPlaces = Math.max(
    0,
    Number(event.capacity || 0) -
      Number(event.onsiteRegisteredCount || 0)
  );

  const isInPersonFull = remainingPlaces <= 0;

  // Check Firebase Authentication.
  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (user) => {
      if (!user) {
        const currentUrl =
          window.location.pathname + window.location.search;

        router.replace(
          `/auth?returnUrl=${encodeURIComponent(currentUrl)}`
        );

        setAuthLoading(false);
        return;
      }

      setCurrentUser(user);

      setForm((previousForm) => ({
        ...previousForm,
        firstName:
          previousForm.firstName ||
          user.displayName?.split(" ")[0] ||
          "",
        lastName:
          previousForm.lastName ||
          user.displayName?.split(" ").slice(1).join(" ") ||
          "",
        email: previousForm.email || user.email || "",
      }));

      setAuthLoading(false);
    });

    return () => unsubscribe();
  }, [router]);

  // Read event information from URL and Firestore.
  useEffect(() => {
    const loadEvent = async () => {
      const params = new URLSearchParams(
        window.location.search
      );

      const eventId = params.get("eventId") || "sample-event";

      try {
        const eventRef = doc(db, "events", eventId);
        const eventSnapshot = await getDoc(eventRef);

        if (eventSnapshot.exists()) {
          const data = eventSnapshot.data();

          setEvent({
            id: eventId,
            name: data.title || data.name || "International Scientific Conference",

            date: data.startDate
              ? data.endDate
                ? `${data.startDate} - ${data.endDate}`
                : data.startDate
              : data.date || "",

            location: data.location || "",

            capacity: Number(data.capacity ?? 100),
            onsiteRegisteredCount: Number(data.onsiteRegisteredCount ?? 0),

            pricing: data.pricing || {},
          });
        } else {
          setEvent((previous) => ({
            ...previous,
            id: eventId,
            name:
              params.get("eventName") ||
              previous.name,
            date: params.get("date") || "",
            location: params.get("location") || "",
          }));
        }
      } catch (err) {
        console.error("Event loading error:", err);

        setEvent((previous) => ({
          ...previous,
          id: eventId,
          name:
            params.get("eventName") ||
            previous.name,
          date: params.get("date") || "",
          location: params.get("location") || "",
        }));
      }

      setIsLoaded(true);
    };

    loadEvent();
  }, []);

  const handleChange = (e) => {
    const { name, value } = e.target;

    setForm((previousForm) => ({
      ...previousForm,
      [name]: value,
    }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");

    if (!currentUser) {
      const currentUrl =
        window.location.pathname + window.location.search;

      router.replace(
        `/auth?returnUrl=${encodeURIComponent(currentUrl)}`
      );

      return;
    }

    if (
      !form.firstName.trim() ||
      !form.lastName.trim() ||
      !form.email.trim() ||
      !form.institution.trim() ||
      !form.department.trim() ||
      (category === "student" && !form.academicLevel)
    ) {
      setError(t.requiredFields);
      return;
    }

    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

    if (!emailRegex.test(form.email.trim())) {
      setError(t.invalidEmail);
      return;
    }

    if (!consent) {
      setError(t.consentRequired);
      return;
    }

    if (participationMode === "Présentiel" && isInPersonFull) {
      setError(t.capacityReached);
      return;
    }

    if (!categories[category] || !event.id) {
      setError(t.registrationError);
      return;
    }

    setLoading(true);

    try {
      const registrationId =
        `${encodeURIComponent(event.id)}_${encodeURIComponent(currentUser.uid)}`;

      const registrationRef = doc(
        db,
        "registrations",
        registrationId
      );

      const eventRef = doc(db, "events", event.id);

      const registration = {
        participantType: "registered",
        participantId: currentUser.uid,

        participant: {
          firstName: form.firstName.trim(),
          lastName: form.lastName.trim(),
          fullName:
            `${form.firstName.trim()} ${form.lastName.trim()}`,
          email: form.email.trim().toLowerCase(),
          institution: form.institution.trim(),
          department: form.department.trim(),
          academicLevel:
            category === "student"
              ? form.academicLevel
              : "",
        },

        event: {
          id: event.id,
          name: event.name,
          date: event.date,
          location: event.location,
        },

        category,
        participationMode,

        // Keep pricing data for the payment process.
        pricing: {
          basePrice,
          discountPercent,
          discountAmount: basePrice - finalPrice,
          finalPrice,
          currency: "DZD",
        },

        registrationStatus: "Pending Payment",
        paymentStatus: "Pending",
        attendanceStatus: "Not Checked In",

        consentAccepted: true,
        consentAcceptedAt: serverTimestamp(),

        certificateId: null,
        qrToken: crypto.randomUUID(),
        badgeIssuedAt: null,
        certificateIssuedAt: null,
        attendanceCheckedAt: null,

        createdAt: serverTimestamp(),
      };

      // Atomic transaction:
      // - Prevent duplicate registrations.
      // - Check in-person capacity.
      // - Save registration.
      // - Update the event's in-person counter.
      await runTransaction(db, async (transaction) => {
        const registrationSnapshot =
          await transaction.get(registrationRef);

        if (registrationSnapshot.exists()) {
          throw new Error("ALREADY_REGISTERED");
        }

        const eventSnapshot =
          await transaction.get(eventRef);

        if (!eventSnapshot.exists()) {
          throw new Error("EVENT_NOT_FOUND");
        }

        const eventData = eventSnapshot.data();

        if (participationMode === "Présentiel") {
          const capacity = Number(eventData.capacity ?? 0);

          const registeredCount = Number(
            eventData.onsiteRegisteredCount ?? 0
          );

          if (
            capacity <= 0 ||
            registeredCount >= capacity
          ) {
            throw new Error("CAPACITY_REACHED");
          }

          transaction.update(eventRef, {
            onsiteRegisteredCount: increment(1),
          });
        }

        transaction.set(registrationRef, registration);
      });

      // Create an in-app notification for the participant.
      try {
        await addDoc(collection(db, "notifications"), {
          userId: currentUser.uid,
          type: "registration_created",

          title: {
            fr: "Demande d'inscription enregistrée",
            en: "Registration request saved",
          },

          message: {
            fr: `Votre demande d'inscription à ${event.name} a été enregistrée. Veuillez continuer vers le paiement.`,
            en: `Your registration for ${event.name} has been saved. Please continue to payment.`,
          },

          eventId: event.id,
          registrationId,

          isRead: false,
          createdAt: serverTimestamp(),
        });
      } catch (notificationError) {
        console.error(
          "Notification creation error:",
          notificationError
        );
      }

      localStorage.setItem(
        "annova-registration-id",
        registrationId
      );

      router.push(
        `/participant/RegistrationDetails?id=${encodeURIComponent(registrationId)}`
      );

    } catch (err) {
      console.error("Registration error:", err);

      if (err.message === "ALREADY_REGISTERED") {
        setError(t.alreadyRegistered);
      } else if (err.message === "CAPACITY_REACHED") {
        setError(t.capacityReached);
      } else if (err.message === "EVENT_NOT_FOUND") {
        setError(t.eventNotFound);
      } else {
        setError(t.registrationError);
      }
    } finally {
      setLoading(false);
    }
  };

  if (!isLoaded || authLoading || !currentUser) {
    return (
      <div className="registration-loading">
        Loading...
      </div>
    );
  }

  return (
    <>
      <Header variant="participant" />

      <main className="registration-page">
        <div className="registration-container">

          <div className="registration-heading">
            <h1>{t.registrationTitle}</h1>
            <p>{t.registrationSubtitle}</p>
          </div>

          <form
            className="registration-form"
            onSubmit={handleSubmit}
          >
          <div className="registration-top-grid">
          {/* Event information */}
          <section className="registration-event-card">
            <div className="registration-event-icon">
              <GraduationCap
                size={30}
                strokeWidth={1.8}
              />
            </div>

            <div className="registration-event-content">
              <h2>{event.name}</h2>

              <div className="registration-event-info">
                <span>
                  <CalendarDays size={17} />
                  {t.eventDate}: {event.date || t.notSpecified}
                </span>

                <span>
                  <MapPin size={17} />
                  {t.eventLocation}: {event.location || t.notSpecified}
                </span>
              </div>
            </div>
          </section>

            {/* Personal information */}
            <section className="registration-section registration-personal-section">
              <div className="registration-section-heading">
                <div className="registration-section-icon">
                  <UserRound size={23} />
                </div>

                <h2>{t.personalInformation}</h2>
              </div>

              <div className="registration-fields">

                <div className="registration-field">
                  <label htmlFor="firstName">
                    {t.firstName}
                  </label>

                  <input
                    id="firstName"
                    name="firstName"
                    type="text"
                    value={form.firstName}
                    onChange={handleChange}
                    required
                  />
                </div>

                <div className="registration-field">
                  <label htmlFor="lastName">
                    {t.lastName}
                  </label>

                  <input
                    id="lastName"
                    name="lastName"
                    type="text"
                    value={form.lastName}
                    onChange={handleChange}
                    required
                  />
                </div>

                <div className="registration-field">
                  <label htmlFor="email">
                    {t.email}
                  </label>

                  <input
                    id="email"
                    name="email"
                    type="email"
                    value={form.email}
                    onChange={handleChange}
                    required
                  />
                </div>

                <div className="registration-field">
                  <label htmlFor="institution">
                    {t.institution}
                  </label>

                  <input
                    id="institution"
                    name="institution"
                    type="text"
                    value={form.institution}
                    onChange={handleChange}
                    required
                  />
                </div>

                <div className="registration-field">
                  <label htmlFor="department">
                    {t.department}
                  </label>

                  <input
                    id="department"
                    name="department"
                    type="text"
                    value={form.department}
                    onChange={handleChange}
                    required
                  />
                </div>

                {category === "student" && (
                  <div className="registration-field">
                    <label htmlFor="academicLevel">
                      {t.academicLevel}
                    </label>

                    <select
                      id="academicLevel"
                      name="academicLevel"
                      value={form.academicLevel}
                      onChange={handleChange}
                      required
                    >
                      <option value=""></option>
                      <option value="Licence">Licence</option>
                      <option value="Master">Master</option>
                      <option value="Doctorat">Doctorat</option>
                      <option value="Other">Other</option>
                    </select>
                  </div>
                )}

              </div>
            </section>
          </div>

            {/* Category selection */}
            <section className="registration-section">
              <div className="registration-section-heading">
                <h2>{t.chooseCategory}</h2>
              </div>

              <div className="registration-categories">
                {Object.entries(categories).map(([key, item]) => {
                  const CategoryIcon = item.icon;

                  const itemPricing =
                    event.pricing?.[key] || {};

                  const itemBasePrice = Number(
                    itemPricing.basePrice ?? item.basePrice
                  );

                  const itemDiscount = Number(
                    itemPricing.discountPercent ??
                    item.discountPercent
                  );

                  const itemFinalPrice = Math.max(
                    0,
                    Math.round(
                      itemBasePrice *
                      (1 - itemDiscount / 100)
                    )
                  );

                  return (
                    <button
                      key={key}
                      type="button"
                      className={`registration-category ${
                        category === key ? "active" : ""
                      }`}
                      onClick={() => {
                        setCategory(key);
                        setError("");

                        if (key !== "student") {
                          setForm((previous) => ({
                            ...previous,
                            academicLevel: "",
                          }));
                        }
                      }}
                    >
                      <div className="registration-category-top">
                        <span className="registration-category-icon">
                          <CategoryIcon size={30} />
                        </span>

                        <span className="registration-category-check">
                          {category === key && (
                            <Check size={18} />
                          )}
                        </span>
                      </div>

                      <h3>{item[currentLanguage]}</h3>

                      <p>{t[item.description]}</p>

                      <strong>
                        {itemFinalPrice.toLocaleString()} DA
                      </strong>
                    </button>
                  );
                })}
              </div>
            </section>

            {/* Participation mode */}
            <section className="registration-section">
              <div className="registration-section-heading">
                <h2>{t.participationMode}</h2>
              </div>

              <div className="registration-categories">

                <button
                  type="button"
                  className={`registration-category ${
                    participationMode === "Présentiel"
                      ? "active"
                      : ""
                  }`}
                  onClick={() => {
                    setParticipationMode("Présentiel");
                    setError("");
                  }}
                  disabled={isInPersonFull}
                >
                  <div className="registration-category-top">
                    <span className="registration-category-icon">
                      <Building2 size={30} />
                    </span>

                    <span className="registration-category-check">
                      {participationMode === "Présentiel" && (
                        <Check size={18} />
                      )}
                    </span>
                  </div>

                  <h3>{t.inPerson}</h3>
                  <p>{t.inPersonDescription}</p>

                  <strong>
                    {remainingPlaces} {t.placesAvailable}
                  </strong>
                </button>

                <button
                  type="button"
                  className={`registration-category ${
                    participationMode === "En ligne"
                      ? "active"
                      : ""
                  }`}
                  onClick={() => {
                    setParticipationMode("En ligne");
                    setError("");
                  }}
                >
                  <div className="registration-category-top">
                    <span className="registration-category-icon">
                      <Monitor size={30} />
                    </span>

                    <span className="registration-category-check">
                      {participationMode === "En ligne" && (
                        <Check size={18} />
                      )}
                    </span>
                  </div>

                  <h3>{t.online}</h3>
                  <p>{t.onlineDescription}</p>
                </button>

              </div>

              {isInPersonFull && (
                <p className="registration-capacity-warning">
                  <AlertTriangle size={17} />
                  {t.noPlaces} {t.onlineStillAvailable}
                </p>
              )}
            </section>

            {/* Personal data consent */}
            <section className="registration-consent">
              <label>
                <input
                  type="checkbox"
                  checked={consent}
                  onChange={(e) => {
                    setConsent(e.target.checked);
                    setError("");
                  }}
                />

                <span>{t.consent}</span>
              </label>
            </section>

            <p className="registration-note">
              <Info size={17} />
              {t.registrationNote}
            </p>

            {error && (
              <div className="registration-error">
                {error}
              </div>
            )}

            <div className="registration-submit">
              <Button
                type="submit"
                disabled={
                  loading ||
                  (participationMode === "Présentiel" &&
                    isInPersonFull)
                }
              >
                {loading
                  ? t.loading
                  : t.continuePayment}

                {!loading && <ArrowRight size={18} />}
              </Button>
            </div>

          </form>
        </div>
      </main>
    </>
  );
}
