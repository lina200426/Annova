
"use client";

import { useEffect, useState } from "react";
import Link from "next/link";

import {
  CheckCircle2,
  XCircle,
  AlertTriangle,
  CreditCard,
  ArrowLeft,
  FileText,
  Download,
} from "lucide-react";

import Header from "@/components/layout/Header";

import { auth, db } from "@/lib/firebase";

import {
  doc,
  getDoc,
} from "firebase/firestore";

export default function PaymentResultPage() {
  const [language, setLanguage] = useState("fr");
  const [registration, setRegistration] = useState(null);
  const [payment, setPayment] = useState(null);
  const [resultStatus, setResultStatus] = useState("loading");
  const [isDownloading, setIsDownloading] = useState(false);

  const translations = {
    fr: {
      brand: "UBMA NOVA",
      dashboard: "Tableau de bord",
      titleSuccess: "Paiement confirmé !",
      titleFailed: "Paiement échoué",
      titleNotFound: "Aucun paiement trouvé",

      successMessage:
        "Votre paiement simulé a été effectué avec succès. Votre inscription est maintenant confirmée.",

      failedMessage:
        "Le paiement n'a pas pu être confirmé. Vous pouvez réessayer.",

      notFoundMessage:
        "Aucune inscription ou transaction correspondante n'a été trouvée.",

      receipt: "Récapitulatif du paiement",
      participant: "Participant",
      event: "Événement",
      registrationId: "Numéro d'inscription",
      paymentId: "Numéro de transaction",
      amount: "Montant payé",
      method: "Méthode de paiement",
      date: "Date de transaction",
      status: "Statut",

      paid: "Payé",
      simulated: "Paiement simulé",
      cib: "Carte CIB",
      dahabia: "Carte EDAHABIA",

      backDashboard: "Retour au tableau de bord",
      tryAgain: "Réessayer le paiement",
      documents: "Voir mon inscription",

      downloadReceipt: "Télécharger le reçu PDF",
      downloading: "Génération du reçu...",
      pdfTitle: "REÇU ÉLECTRONIQUE DE PAIEMENT",
      pdfParticipant: "Participant",
      pdfEmail: "Adresse e-mail",
      pdfEvent: "Nom de la conférence",
      pdfRegistration: "Numéro d'inscription",
      pdfTransaction: "Référence de transaction",
      pdfAmount: "Montant payé",
      pdfMethod: "Méthode de paiement",
      pdfDate: "Date de paiement",
      pdfStatus: "Statut",
      pdfDemo:
        "Mode démonstration : aucune somme réelle n'a été débitée.",
      pdfFooter:
        "Plateforme de gestion des événements scientifiques",

      pdfError:
        "Impossible de générer le reçu PDF. Veuillez réessayer.",

      footer:
        "Plateforme de gestion des événements scientifiques",

      demoNotice:
        "Mode démonstration : aucune somme réelle n'a été débitée.",

      loading: "Chargement du résultat...",
      unavailable: "Information non disponible",
      retryInfo: "Vérifiez votre inscription avant de réessayer.",
    },

    en: {
      brand: "UBMA NOVA",
      dashboard: "Dashboard",
      titleSuccess: "Payment Confirmed!",
      titleFailed: "Payment Failed",
      titleNotFound: "No Payment Found",

      successMessage:
        "Your simulated payment was completed successfully. Your registration is now confirmed.",

      failedMessage:
        "Your payment could not be confirmed. You can try again.",

      notFoundMessage:
        "No matching registration or transaction was found.",

      receipt: "Payment Summary",
      participant: "Participant",
      event: "Event",
      registrationId: "Registration ID",
      paymentId: "Transaction ID",
      amount: "Amount Paid",
      method: "Payment Method",
      date: "Transaction Date",
      status: "Status",

      paid: "Paid",
      simulated: "Simulated Payment",
      cib: "CIB Card",
      dahabia: "EDAHABIA Card",

      backDashboard: "Back to Dashboard",
      tryAgain: "Try Payment Again",
      documents: "View My Registration",

      downloadReceipt: "Download PDF Receipt",
      downloading: "Generating receipt...",
      pdfTitle: "ELECTRONIC PAYMENT RECEIPT",
      pdfParticipant: "Participant",
      pdfEmail: "Email Address",
      pdfEvent: "Conference Name",
      pdfRegistration: "Registration Number",
      pdfTransaction: "Transaction Reference",
      pdfAmount: "Amount Paid",
      pdfMethod: "Payment Method",
      pdfDate: "Payment Date",
      pdfStatus: "Status",
      
      pdfFooter:
        "Scientific Events Management Platform",

      pdfError:
        "Could not generate the PDF receipt. Please try again.",

      footer:
        "Scientific Events Management Platform",

      

      loading: "Loading payment result...",
      unavailable: "Information unavailable",
      retryInfo: "Check your registration before trying again.",
    },
  };

  const t = translations[language];

  // Load language and verify payment from Firestore
  useEffect(() => {
    let cancelled = false;

    async function loadPaymentResult() {
      try {
        const savedLanguage =
          localStorage.getItem("annova-language");

        const selectedLanguage =
          savedLanguage === "en" ? "en" : "fr";

        if (!cancelled) {
          setLanguage(selectedLanguage);
        }

        // Get registration ID from URL or localStorage
        const params = new URLSearchParams(
          window.location.search
        );

        const registrationId =
          params.get("id") ||
          localStorage.getItem("annova-registration-id");

        if (!registrationId) {
          if (!cancelled) {
            setResultStatus("not-found");
          }
          return;
        }

        // Get registration from Firestore
        const registrationRef = doc(
          db,
          "registrations",
          registrationId
        );

        const registrationSnapshot =
          await getDoc(registrationRef);

        if (!registrationSnapshot.exists()) {
          if (!cancelled) {
            setResultStatus("not-found");
          }
          return;
        }

        const registrationData = {
          id: registrationSnapshot.id,
          ...registrationSnapshot.data(),
        };

        if (cancelled) return;

        // A user may only view the result of their own payment.
        const currentUser = auth.currentUser;

        if (
          !currentUser ||
          registrationData.participantId !== currentUser.uid
        ) {
          setResultStatus("not-found");
          return;
        }

        setRegistration(registrationData);

        // Check registration payment status
        const registrationPaymentStatus =
          registrationData.paymentStatus;

        const isRegistrationPaid =
          registrationPaymentStatus === "Simulated" ||
          registrationPaymentStatus === "Paid";

        if (!isRegistrationPaid) {
          setResultStatus("failed");
          return;
        }

        // Get payment document ID or transaction reference
        const paymentId =
          registrationData.payment?.id ||
          registrationData.payment?.transactionReference;

        if (!paymentId) {
          setResultStatus("not-found");
          return;
        }

        // Get payment document
        const paymentRef = doc(
          db,
          "payments",
          paymentId
        );

        const paymentSnapshot = await getDoc(paymentRef);

        if (!paymentSnapshot.exists()) {
          setResultStatus("not-found");
          return;
        }

        const paymentData = {
          id: paymentSnapshot.id,
          ...paymentSnapshot.data(),
        };

        // Verify payment ownership
        if (
          paymentData.registrationId !== registrationId
        ) {
          setResultStatus("not-found");
          return;
        }

        // Verify payment status
        const validPayment =
          (
            registrationPaymentStatus === "Simulated" &&
            (
              paymentData.status === "SIMULATED" ||
              paymentData.status === "PAID"
            )
          ) ||
          (
            registrationPaymentStatus === "Paid" &&
            paymentData.status === "PAID"
          );

        if (!validPayment) {
          setResultStatus("not-found");
          return;
        }

        if (!cancelled) {
          setPayment(paymentData);
          setResultStatus("success");
        }

      } catch (error) {
        console.error(
          "Could not load payment result:",
          error
        );

        if (!cancelled) {
          setResultStatus("not-found");
        }
      }
    }

    loadPaymentResult();

    return () => {
      cancelled = true;
    };
  }, []);

  // Change language
  const changeLanguage = (newLanguage) => {
    setLanguage(newLanguage);
    localStorage.setItem(
      "annova-language",
      newLanguage
    );
  };

  // Format Firestore Timestamp or JavaScript Date
  const formatDate = (dateValue) => {
    if (!dateValue) return t.unavailable;

    let date;

    if (typeof dateValue.toDate === "function") {
      date = dateValue.toDate();
    } else {
      date = new Date(dateValue);
    }

    if (Number.isNaN(date.getTime())) {
      return t.unavailable;
    }

    return date.toLocaleString(
      language === "fr" ? "fr-FR" : "en-US",
      {
        dateStyle: "medium",
        timeStyle: "short",
      }
    );
  };

  // Get the payment amount
  const getPaymentAmount = () => {
    return (
      payment?.amount ??
      registration?.payment?.amount ??
      registration?.pricing?.finalPrice ??
      registration?.fee
    );
  };

  // Get the payment currency
  const getPaymentCurrency = () => {
    return (
      payment?.currency ||
      registration?.payment?.currency ||
      registration?.pricing?.currency ||
      registration?.currency ||
      "DZD"
    );
  };

  // Format amount
  const formatAmount = (amount, currency) => {
    const numericAmount = Number(amount);

    if (!Number.isFinite(numericAmount)) {
      return t.unavailable;
    }

    return `${numericAmount.toLocaleString(
      language === "fr" ? "fr-FR" : "en-US"
    )} ${currency || "DZD"}`;
  };

  // Translate payment method
  const getPaymentMethod = (method) => {
    if (method === "cib") return t.cib;

    if (
      method === "dahabia" ||
      method === "edahabia"
    ) {
      return t.dahabia;
    }

    return method || t.unavailable;
  };

  // Get transaction reference
  const getTransactionReference = () => {
    return (
      payment?.transactionReference ||
      registration?.payment?.transactionReference ||
      payment?.id ||
      registration?.payment?.id ||
      t.unavailable
    );
  };

  // Get payment date
  const getPaymentDate = () => {
    return (
      payment?.createdAt ||
      registration?.payment?.createdAt ||
      null
    );
  };

  // Get conference name
  const getEventName = () => {
    return (
      registration?.event?.name ||
      registration?.event?.title ||
      registration?.eventName ||
      t.unavailable
    );
  };

  // Get participant name
  const getParticipantName = () => {
    return (
      registration?.participant?.fullName ||
      [
        registration?.participant?.firstName,
        registration?.participant?.lastName,
      ]
        .filter(Boolean)
        .join(" ") ||
      t.unavailable
    );
  };

  // Generate and download PDF receipt
  const handleDownloadReceipt = async () => {
    if (
      !registration ||
      !payment ||
      resultStatus !== "success"
    ) {
      return;
    }

    try {
      setIsDownloading(true);

      // Load jsPDF only when the user clicks the button
      const { jsPDF } = await import("jspdf");

      const pdf = new jsPDF();

      const participantName = getParticipantName();

      const participantEmail =
        registration.participant?.email ||
        t.unavailable;

      const eventName = getEventName();

      const registrationReference =
        registration.id || t.unavailable;

      const transactionReference =
        getTransactionReference();

      const amount = formatAmount(
        getPaymentAmount(),
        getPaymentCurrency()
      );

      const method = getPaymentMethod(
        payment.method ||
        registration.payment?.method
      );

      const transactionDate = formatDate(
        getPaymentDate()
      );

      const status = t.paid;

      // PDF header
      pdf.setFillColor(11, 31, 58);
      pdf.rect(0, 0, 210, 43, "F");

      pdf.setTextColor(255, 255, 255);
      pdf.setFont("helvetica", "bold");
      pdf.setFontSize(23);
      pdf.text("UBMA NOVA", 20, 20);

      pdf.setFont("helvetica", "normal");
      pdf.setFontSize(11);
      pdf.text(t.pdfTitle, 20, 31);

      // Payment status badge
      pdf.setFillColor(220, 252, 231);
      pdf.roundedRect(155, 13, 35, 12, 3, 3, "F");

      pdf.setTextColor(22, 101, 52);
      pdf.setFont("helvetica", "bold");
      pdf.setFontSize(10);
      pdf.text("PAYE", 172.5, 21, {
        align: "center",
      });

      // Receipt details
      const details = [
        [t.pdfEvent, eventName],
        [t.pdfParticipant, participantName],
        [t.pdfEmail, participantEmail],
        [t.pdfRegistration, registrationReference],
        [t.pdfAmount, amount],
        [t.pdfDate, transactionDate],
        [t.pdfTransaction, transactionReference],
        [t.pdfMethod, method],
        [t.pdfStatus, status],
      ];

      let y = 59;

      pdf.setFontSize(10);

      details.forEach(([label, value]) => {
        const safeValue = String(value || t.unavailable);

        pdf.setFont("helvetica", "bold");
        pdf.setTextColor(80, 90, 105);

        const labelLines = pdf.splitTextToSize(
          label,
          55
        );

        pdf.text(labelLines, 20, y);

        pdf.setFont("helvetica", "normal");
        pdf.setTextColor(11, 31, 58);

        const valueLines = pdf.splitTextToSize(
          safeValue,
          105
        );

        pdf.text(valueLines, 80, y);

        const lineCount = Math.max(
          labelLines.length,
          valueLines.length
        );

        y += Math.max(12, lineCount * 6 + 5);

        if (y > 245) {
          pdf.addPage();
          y = 25;
        }
      });

      // Demo notice
      y += 8;

      if (y > 255) {
        pdf.addPage();
        y = 25;
      }

      pdf.setFillColor(255, 248, 230);
      pdf.roundedRect(
        15,
        y,
        180,
        22,
        3,
        3,
        "F"
      );

      pdf.setFont("helvetica", "normal");
      pdf.setFontSize(9);
      pdf.setTextColor(130, 85, 20);

      const demoLines = pdf.splitTextToSize(
        t.pdfDemo,
        165
      );

      pdf.text(demoLines, 22, y + 9);

      // Footer on every page
      const pageCount = pdf.internal.getNumberOfPages();

      for (
        let pageNumber = 1;
        pageNumber <= pageCount;
        pageNumber++
      ) {
        pdf.setPage(pageNumber);

        pdf.setFont("helvetica", "normal");
        pdf.setFontSize(8);
        pdf.setTextColor(130, 140, 150);

        pdf.text(
          t.pdfFooter,
          105,
          285,
          { align: "center" }
        );
      }

      // Download PDF
      pdf.save(
        `UBMA-NOVA-Receipt-${registration.id}.pdf`
      );

    } catch (error) {
      console.error(
        "PDF generation error:",
        error
      );

      alert(t.pdfError);

    } finally {
      setIsDownloading(false);
    }
  };

  const isSuccess = resultStatus === "success";
  const isFailed = resultStatus === "failed";

  // Loading state
  if (resultStatus === "loading") {
    return (
      <div className="w-full min-h-screen flex items-center justify-center bg-slate-50">
        <div className="text-center">
          <div className="w-12 h-12 border-4 border-teal-500 border-t-transparent rounded-full animate-spin mx-auto mb-4" />

          <p className="text-slate-600">
            {t.loading}
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="w-full min-h-screen flex flex-col bg-slate-50 text-slate-800">

      {/* Shared Header */}
      <Header variant="participant" />

      {/* Main - Centered Content */}
      <main className="annova-content w-full flex-1 flex items-center justify-center px-4 py-10 sm:px-6">

        {/* Content Wrapper */}
        <div className="w-full max-w-4xl mx-auto">

          {/* Result Card */}
          <div className="w-full bg-white rounded-2xl shadow-md border border-slate-100 overflow-hidden">

            <div className="p-6 sm:p-12 text-center">

              {/* Status Icon */}
              <div
                className={`w-24 h-24 mx-auto mb-6 rounded-full flex items-center justify-center ${
                  isSuccess
                    ? "bg-green-100 text-green-600"
                    : isFailed
                    ? "bg-red-100 text-red-600"
                    : "bg-amber-100 text-amber-600"
                }`}
              >
                {isSuccess ? (
                  <CheckCircle2
                    size={56}
                    strokeWidth={2.5}
                  />
                ) : isFailed ? (
                  <XCircle
                    size={56}
                    strokeWidth={2.5}
                  />
                ) : (
                  <AlertTriangle
                    size={56}
                    strokeWidth={2.5}
                  />
                )}
              </div>

              {/* Result Title */}
              <h1 className="text-2xl sm:text-4xl font-bold text-[#0B1F3A] mb-4">
                {isSuccess
                  ? t.titleSuccess
                  : isFailed
                  ? t.titleFailed
                  : t.titleNotFound}
              </h1>

              <p className="max-w-2xl mx-auto text-slate-500 leading-7">
                {isSuccess
                  ? t.successMessage
                  : isFailed
                  ? t.failedMessage
                  : t.notFoundMessage}
              </p>


              {/* Failed information */}
              {isFailed && (
                <div className="mt-6 inline-flex items-center justify-center flex-wrap gap-2 bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-lg text-sm">
                  <AlertTriangle size={18} />
                  {t.retryInfo}
                </div>
              )}

            </div>

            {/* Payment Details */}
            {isSuccess && registration && payment && (
              <div className="border-t border-slate-100 p-6 sm:p-10">

                <h2 className="text-xl font-bold text-[#0B1F3A] mb-6">
                  {t.receipt}
                </h2>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">

                  <Detail
                    label={t.participant}
                    value={getParticipantName()}
                  />

                  <Detail
                    label={t.event}
                    value={getEventName()}
                  />

                  <Detail
                    label={t.registrationId}
                    value={registration.id}
                    breakAll
                  />

                  <Detail
                    label={t.paymentId}
                    value={getTransactionReference()}
                    breakAll
                  />

                  <Detail
                    label={t.amount}
                    value={formatAmount(
                      getPaymentAmount(),
                      getPaymentCurrency()
                    )}
                    highlight
                  />

                  <Detail
                    label={t.method}
                    value={getPaymentMethod(
                      payment.method ||
                      registration.payment?.method
                    )}
                  />

                  <Detail
                    label={t.date}
                    value={formatDate(getPaymentDate())}
                  />

                  <Detail
                    label={t.status}
                    value={t.paid}
                    status
                  />

                </div>
              </div>
            )}

            {/* Actions */}
            <div className="w-full bg-slate-50 border-t border-slate-100 p-5 sm:p-8 flex flex-col sm:flex-row flex-wrap items-center justify-center gap-4">

              {isSuccess ? (
                <>
                  {/* PDF Download Button */}
                  <button
                    type="button"
                    onClick={handleDownloadReceipt}
                    disabled={
                      isDownloading ||
                      !registration ||
                      !payment
                    }
                    className="w-full sm:w-auto min-w-0 flex items-center justify-center gap-2 bg-[#0B1F3A] hover:bg-[#15345b] disabled:opacity-60 disabled:cursor-not-allowed text-white font-semibold px-6 py-3 rounded-lg text-center transition"
                  >
                    <Download size={18} />

                    {isDownloading
                      ? t.downloading
                      : t.downloadReceipt}
                  </button>

                  <Link
                    href={
                      registration
                        ? `/participant/RegistrationDetails?id=${encodeURIComponent(
                            registration.id
                          )}`
                        : "/profile"
                    }
                    className="w-full sm:w-auto min-w-0 flex items-center justify-center gap-2 bg-teal-600 hover:bg-teal-700 text-white font-semibold px-6 py-3 rounded-lg text-center transition"
                  >
                    <FileText size={18} />
                    {t.documents}
                  </Link>

                  <Link
                    href="/profile"
                    className="w-full sm:w-auto min-w-0 flex items-center justify-center border border-slate-300 hover:bg-slate-100 text-[#0B1F3A] font-semibold px-6 py-3 rounded-lg text-center transition"
                  >
                    {t.backDashboard}
                  </Link>
                </>
              ) : (
                <>
                  <Link
                    href={
                      registration
                        ? `/participant/Payment?id=${encodeURIComponent(
                            registration.id
                          )}`
                        : "/profile"
                    }
                    className="w-full sm:w-auto min-w-0 flex items-center justify-center gap-2 bg-teal-600 hover:bg-teal-700 text-white font-semibold px-6 py-3 rounded-lg text-center transition"
                  >
                    <CreditCard size={18} />
                    {t.tryAgain}
                  </Link>

                  <Link
                    href="/profile"
                    className="w-full sm:w-auto min-w-0 flex items-center justify-center gap-2 border border-slate-300 hover:bg-slate-100 text-[#0B1F3A] font-semibold px-6 py-3 rounded-lg text-center transition"
                  >
                    <ArrowLeft size={18} />
                    {t.backDashboard}
                  </Link>
                </>
              )}

            </div>
          </div>

          {/* Footer */}
          <p className="text-center text-slate-400 text-sm mt-8">
            © {new Date().getFullYear()} UBMA NOVA — {t.footer}
          </p>

        </div>
      </main>
    </div>
  );
}

// Reusable detail component
function Detail({
  label,
  value,
  highlight,
  status,
  breakAll,
}) {
  return (
    <div className="min-w-0 bg-slate-50 rounded-xl p-4 border border-slate-100">

      <p className="text-sm text-slate-500 mb-2">
        {label}
      </p>

      <p
        className={`font-semibold ${
          highlight
            ? "text-teal-700 text-xl"
            : status
            ? "text-green-600"
            : "text-[#0B1F3A]"
        } ${breakAll ? "break-all" : "break-words"}`}
      >
        {value || "—"}
      </p>

    </div>
  );
}
