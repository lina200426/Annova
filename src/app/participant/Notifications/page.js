
"use client";

import { useEffect, useState, useRef } from "react";
import { useRouter } from "next/navigation";

import {
  Bell,
  ClipboardList,
  CheckCheck,
  Check,
  CircleCheck,
  CircleX,
  Info,
  ArrowLeft,
  LoaderCircle,
  AlertTriangle,
} from "lucide-react";

import { onAuthStateChanged } from "firebase/auth";

import {
  collection,
  query,
  where,
  onSnapshot,
  doc,
  updateDoc,
  writeBatch,
} from "firebase/firestore";

import { auth, db } from "@/lib/firebase";
import Header from "@/components/layout/Header";
import useLanguage from "@/lib/useLanguage";

// Get localized text
function getText(value, language) {
  if (!value) return "";

  if (typeof value === "string") return value;

  return value[language] || value.fr || value.en || "";
}

// Format notification date
function formatDate(timestamp, language) {
  if (!timestamp?.toDate) return "";

  const date = timestamp.toDate();

  return new Intl.DateTimeFormat(
    language === "fr" ? "fr-FR" : "en-US",
    {
      day: "2-digit",
      month: "short",
      year: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    }
  ).format(date);
}

// Get notification icon
function getNotificationIcon(type) {
  switch (type) {
    case "registration_created":
      return ClipboardList;

    case "payment_success":
      return CircleCheck;

    case "payment_failed":
      return CircleX;

    default:
      return Info;
  }
}

// Get notification color
function getNotificationColor(type) {
  switch (type) {
    case "registration_created":
      return {
        background: "#eff6ff",
        color: "#2563eb",
      };

    case "payment_success":
      return {
        background: "#ecfdf5",
        color: "#059669",
      };

    case "payment_failed":
      return {
        background: "#fef2f2",
        color: "#dc2626",
      };

    default:
      return {
        background: "#f3f4f6",
        color: "#64748b",
      };
  }
}

export default function NotificationsPage() {
  const router = useRouter();

  const { language, isLoaded } = useLanguage();

  const isFrench = language === "fr";

  // Keep the latest language available inside callbacks
  const isFrenchRef = useRef(isFrench);

  useEffect(() => {
    isFrenchRef.current = isFrench;
  }, [isFrench]);

  const [notifications, setNotifications] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [currentUser, setCurrentUser] = useState(null);
  const [pendingIds, setPendingIds] = useState([]);
  const [markingAll, setMarkingAll] = useState(false);

  // Authentication and real-time notifications listener
  useEffect(() => {
    let notificationsUnsubscribe = null;

    const authUnsubscribe = onAuthStateChanged(auth, (user) => {
      if (notificationsUnsubscribe) {
        notificationsUnsubscribe();
        notificationsUnsubscribe = null;
      }

      if (!user) {
        setCurrentUser(null);
        setNotifications([]);
        setLoading(false);

        router.replace("/auth?returnUrl=/participant/Notifications");
        return;
      }

      setCurrentUser(user);
      setLoading(true);
      setError("");

      // Get only the current user's notifications
      const notificationsQuery = query(
        collection(db, "notifications"),
        where("userId", "==", user.uid)
      );

      notificationsUnsubscribe = onSnapshot(
        notificationsQuery,
        (snapshot) => {
          const notificationList = snapshot.docs.map((item) => ({
            id: item.id,
            ...item.data(),
          }));

          // Sort notifications from newest to oldest
          notificationList.sort((a, b) => {
            const dateA = a.createdAt?.toMillis?.() || 0;
            const dateB = b.createdAt?.toMillis?.() || 0;

            return dateB - dateA;
          });

          setNotifications(notificationList);
          setLoading(false);
          setError("");
        },
        (err) => {
          console.error("Notifications error:", err);

          setError(
            isFrenchRef.current
              ? "Impossible de charger les notifications."
              : "Unable to load notifications."
          );

          setLoading(false);
        }
      );
    });

    return () => {
      authUnsubscribe();

      if (notificationsUnsubscribe) {
        notificationsUnsubscribe();
      }
    };
  }, [router]);

  // Count unread notifications
  const unreadCount = notifications.filter(
    (notification) => !notification.isRead
  ).length;

  // Mark one notification as read
  const handleMarkAsRead = async (notificationId) => {
    if (!currentUser) return;

    setPendingIds((previous) => [...previous, notificationId]);

    try {
      await updateDoc(
        doc(db, "notifications", notificationId),
        {
          isRead: true,
        }
      );
    } catch (err) {
      console.error("Error marking notification as read:", err);

      alert(
        isFrench
          ? "Une erreur est survenue. Veuillez réessayer."
          : "An error occurred. Please try again."
      );
    } finally {
      setPendingIds((previous) =>
        previous.filter((id) => id !== notificationId)
      );
    }
  };

  // Mark all notifications as read
  const handleMarkAllAsRead = async () => {
    if (!currentUser || unreadCount === 0 || markingAll) return;

    setMarkingAll(true);

    try {
      const unreadNotifications = notifications.filter(
        (notification) => !notification.isRead
      );

      // Firestore batches support up to 500 writes.
      // Use smaller batches for safety.
      for (let i = 0; i < unreadNotifications.length; i += 450) {
        const batch = writeBatch(db);

        const chunk = unreadNotifications.slice(i, i + 450);

        chunk.forEach((notification) => {
          const notificationRef = doc(
            db,
            "notifications",
            notification.id
          );

          batch.update(notificationRef, {
            isRead: true,
          });
        });

        await batch.commit();
      }
    } catch (err) {
      console.error("Error marking all notifications as read:", err);

      alert(
        isFrench
          ? "Impossible de marquer toutes les notifications comme lues."
          : "Unable to mark all notifications as read."
      );
    } finally {
      setMarkingAll(false);
    }
  };

  // Page translations
  const pageText = {
    title: "Notifications",

    subtitle: isFrench
      ? "Restez informé de toutes les activités de votre compte."
      : "Stay updated with all activities related to your account.",

    back: isFrench ? "Retour au tableau de bord" : "Back to Dashboard",

    all: isFrench ? "Toutes" : "All",

    unread: isFrench ? "Non lues" : "Unread",

    markAll: isFrench
      ? "Tout marquer comme lu"
      : "Mark all as read",

    emptyTitle: isFrench
      ? "Aucune notification"
      : "No notifications",

    emptyMessage: isFrench
      ? "Vous n'avez reçu aucune notification pour le moment."
      : "You haven't received any notifications yet.",

    loading: isFrench
      ? "Chargement des notifications..."
      : "Loading notifications...",

    read: isFrench ? "Lu" : "Read",

    markRead: isFrench ? "Marquer comme lu" : "Mark as read",

    registration: isFrench ? "Inscription" : "Registration",

    paymentSuccess: isFrench
      ? "Paiement confirmé"
      : "Payment successful",

    paymentFailed: isFrench
      ? "Paiement échoué"
      : "Payment failed",

    general: isFrench ? "Notification" : "Notification",
  };

  // Wait for language initialization
  if (!isLoaded) {
    return (
      <div
        style={{
          minHeight: "100vh",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
        }}
      >
        <LoaderCircle size={30} className="animate-spin" />
      </div>
    );
  }

  return (
    <>
      <Header variant="participant" />

      <main
        style={{
          minHeight: "100vh",
          background: "#f8fafc",
          padding: "40px 20px 70px",
        }}
      >
        <div
          style={{
            maxWidth: "1000px",
            margin: "0 auto",
          }}
        >
          {/* Back button */}
          <button
            type="button"
            onClick={() => router.push("/participant/Dashboard")}
            style={{
              display: "inline-flex",
              alignItems: "center",
              gap: "8px",
              border: "none",
              background: "transparent",
              color: "#64748b",
              cursor: "pointer",
              fontSize: "14px",
              marginBottom: "25px",
            }}
          >
            <ArrowLeft size={17} />
            {pageText.back}
          </button>

          {/* Page heading */}
          <div
            style={{
              display: "flex",
              justifyContent: "space-between",
              alignItems: "center",
              flexWrap: "wrap",
              gap: "20px",
              marginBottom: "30px",
            }}
          >
            <div>
              <div
                style={{
                  display: "flex",
                  alignItems: "center",
                  gap: "12px",
                  marginBottom: "8px",
                }}
              >
                <div
                  style={{
                    width: "48px",
                    height: "48px",
                    borderRadius: "14px",
                    background: "#eff6ff",
                    color: "#2563eb",
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                  }}
                >
                  <Bell size={24} />
                </div>

                <h1
                  style={{
                    fontSize: "30px",
                    fontWeight: "700",
                    color: "#0f172a",
                    margin: 0,
                  }}
                >
                  {pageText.title}
                </h1>
              </div>

              <p
                style={{
                  color: "#64748b",
                  fontSize: "15px",
                  margin: 0,
                }}
              >
                {pageText.subtitle}
              </p>
            </div>

            {unreadCount > 0 && (
              <button
                type="button"
                onClick={handleMarkAllAsRead}
                disabled={markingAll}
                style={{
                  display: "inline-flex",
                  alignItems: "center",
                  justifyContent: "center",
                  gap: "8px",
                  padding: "11px 16px",
                  borderRadius: "10px",
                  border: "1px solid #dbeafe",
                  background: "#ffffff",
                  color: "#2563eb",
                  fontSize: "13px",
                  fontWeight: "600",
                  cursor: markingAll ? "not-allowed" : "pointer",
                  opacity: markingAll ? 0.6 : 1,
                }}
              >
                {markingAll ? (
                  <LoaderCircle size={16} />
                ) : (
                  <CheckCheck size={17} />
                )}

                {pageText.markAll}
              </button>
            )}
          </div>

          {/* Statistics */}
          <div
            style={{
              display: "flex",
              gap: "15px",
              flexWrap: "wrap",
              marginBottom: "25px",
            }}
          >
            <div
              style={{
                background: "#ffffff",
                border: "1px solid #e2e8f0",
                borderRadius: "12px",
                padding: "16px 22px",
                minWidth: "145px",
              }}
            >
              <p
                style={{
                  color: "#64748b",
                  fontSize: "13px",
                  margin: "0 0 6px",
                }}
              >
                {pageText.all}
              </p>

              <strong
                style={{
                  color: "#0f172a",
                  fontSize: "25px",
                }}
              >
                {notifications.length}
              </strong>
            </div>

            <div
              style={{
                background: "#ffffff",
                border: "1px solid #e2e8f0",
                borderRadius: "12px",
                padding: "16px 22px",
                minWidth: "145px",
              }}
            >
              <p
                style={{
                  color: "#64748b",
                  fontSize: "13px",
                  margin: "0 0 6px",
                }}
              >
                {pageText.unread}
              </p>

              <strong
                style={{
                  color: "#2563eb",
                  fontSize: "25px",
                }}
              >
                {unreadCount}
              </strong>
            </div>
          </div>

          {/* Error message */}
          {error && (
            <div
              style={{
                display: "flex",
                alignItems: "center",
                gap: "10px",
                padding: "15px",
                borderRadius: "10px",
                background: "#fef2f2",
                color: "#b91c1c",
                marginBottom: "20px",
              }}
            >
              <AlertTriangle size={20} />
              {error}
            </div>
          )}

          {/* Loading */}
          {loading ? (
            <div
              style={{
                background: "#ffffff",
                border: "1px solid #e2e8f0",
                borderRadius: "14px",
                padding: "60px 20px",
                textAlign: "center",
                color: "#64748b",
              }}
            >
              <LoaderCircle
                size={32}
                style={{
                  margin: "0 auto 15px",
                }}
              />

              <p>{pageText.loading}</p>
            </div>
          ) : notifications.length === 0 ? (
            /* Empty state */
            <div
              style={{
                background: "#ffffff",
                border: "1px solid #e2e8f0",
                borderRadius: "16px",
                padding: "65px 20px",
                textAlign: "center",
              }}
            >
              <div
                style={{
                  width: "75px",
                  height: "75px",
                  borderRadius: "50%",
                  background: "#f1f5f9",
                  color: "#94a3b8",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  margin: "0 auto 20px",
                }}
              >
                <Bell size={34} />
              </div>

              <h2
                style={{
                  color: "#0f172a",
                  fontSize: "20px",
                  margin: "0 0 10px",
                }}
              >
                {pageText.emptyTitle}
              </h2>

              <p
                style={{
                  color: "#64748b",
                  fontSize: "14px",
                  margin: 0,
                }}
              >
                {pageText.emptyMessage}
              </p>
            </div>
          ) : (
            /* Notifications list */
            <div
              style={{
                display: "flex",
                flexDirection: "column",
                gap: "12px",
              }}
            >
              {notifications.map((notification) => {
                const Icon = getNotificationIcon(notification.type);

                const iconColor = getNotificationColor(
                  notification.type
                );

                const title = getText(
                  notification.title,
                  language
                );

                const message = getText(
                  notification.message,
                  language
                );

                const isPending = pendingIds.includes(
                  notification.id
                );

                let typeLabel = pageText.general;

                if (notification.type === "registration_created") {
                  typeLabel = pageText.registration;
                } else if (
                  notification.type === "payment_success"
                ) {
                  typeLabel = pageText.paymentSuccess;
                } else if (
                  notification.type === "payment_failed"
                ) {
                  typeLabel = pageText.paymentFailed;
                }

                return (
                  <article
                    key={notification.id}
                    style={{
                      display: "flex",
                      alignItems: "flex-start",
                      gap: "16px",
                      padding: "22px",
                      background: notification.isRead
                        ? "#ffffff"
                        : "#f8fbff",
                      border: notification.isRead
                        ? "1px solid #e2e8f0"
                        : "1px solid #bfdbfe",
                      borderRadius: "14px",
                      boxShadow: notification.isRead
                        ? "none"
                        : "0 2px 8px rgba(37, 99, 235, 0.04)",
                    }}
                  >
                    {/* Notification icon */}
                    <div
                      style={{
                        width: "46px",
                        height: "46px",
                        minWidth: "46px",
                        borderRadius: "12px",
                        background: iconColor.background,
                        color: iconColor.color,
                        display: "flex",
                        alignItems: "center",
                        justifyContent: "center",
                      }}
                    >
                      <Icon size={22} />
                    </div>

                    {/* Notification content */}
                    <div
                      style={{
                        flex: 1,
                        minWidth: 0,
                      }}
                    >
                      <div
                        style={{
                          display: "flex",
                          alignItems: "center",
                          flexWrap: "wrap",
                          gap: "8px",
                          marginBottom: "7px",
                        }}
                      >
                        <h3
                          style={{
                            color: "#0f172a",
                            fontSize: "16px",
                            fontWeight: "650",
                            margin: 0,
                          }}
                        >
                          {title}
                        </h3>

                        {!notification.isRead && (
                          <span
                            style={{
                              width: "8px",
                              height: "8px",
                              borderRadius: "50%",
                              background: "#2563eb",
                            }}
                          />
                        )}
                      </div>

                      <p
                        style={{
                          color: "#64748b",
                          fontSize: "14px",
                          lineHeight: "1.7",
                          margin: "0 0 12px",
                        }}
                      >
                        {message}
                      </p>

                      <div
                        style={{
                          display: "flex",
                          alignItems: "center",
                          flexWrap: "wrap",
                          gap: "12px",
                          color: "#94a3b8",
                          fontSize: "12px",
                        }}
                      >
                        <span>{typeLabel}</span>

                        <span>•</span>

                        <span>
                          {formatDate(
                            notification.createdAt,
                            language
                          )}
                        </span>
                      </div>
                    </div>

                    {/* Read status / action */}
                    <div
                      style={{
                        display: "flex",
                        alignItems: "center",
                        flexShrink: 0,
                      }}
                    >
                      {notification.isRead ? (
                        <span
                          style={{
                            display: "inline-flex",
                            alignItems: "center",
                            gap: "5px",
                            color: "#059669",
                            fontSize: "12px",
                            fontWeight: "600",
                          }}
                        >
                          <Check size={15} />
                          {pageText.read}
                        </span>
                      ) : (
                        <button
                          type="button"
                          onClick={() =>
                            handleMarkAsRead(notification.id)
                          }
                          disabled={isPending}
                          title={pageText.markRead}
                          style={{
                            display: "inline-flex",
                            alignItems: "center",
                            gap: "6px",
                            padding: "9px 12px",
                            border: "1px solid #dbeafe",
                            borderRadius: "9px",
                            background: "#ffffff",
                            color: "#2563eb",
                            fontSize: "12px",
                            fontWeight: "600",
                            cursor: isPending
                              ? "not-allowed"
                              : "pointer",
                            opacity: isPending ? 0.6 : 1,
                          }}
                        >
                          {isPending ? (
                            <LoaderCircle size={15} />
                          ) : (
                            <Check size={15} />
                          )}

                          {pageText.markRead}
                        </button>
                      )}
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </div>
      </main>
    </>
  );
}
