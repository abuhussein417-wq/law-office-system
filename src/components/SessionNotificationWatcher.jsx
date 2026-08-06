import { useEffect } from "react";
import { useTranslation } from "react-i18next";
import { collection, onSnapshot } from "firebase/firestore";
import { db } from "../firebase";
import { useAuth } from "../context/AuthContext";
import { createNotification } from "../context/NotificationContext";

export default function SessionNotificationWatcher() {
  const { user } = useAuth();
  const { t } = useTranslation();

  useEffect(() => {
    if (!user?.uid) return;

    const unsubscribe = onSnapshot(
      collection(db, "sessions"),
      async (snapshot) => {
        const sessions = snapshot.docs.map((doc) => ({
          id: doc.id,
          ...doc.data(),
        }));

        const today = new Date();
        today.setHours(0, 0, 0, 0);

        const todayStr =
          today.toISOString().split("T")[0];

        const tomorrow = new Date(today);
        tomorrow.setDate(
          tomorrow.getDate() + 1
        );

        const tomorrowStr =
          tomorrow.toISOString().split("T")[0];

        const nextWeek = new Date(today);
        nextWeek.setDate(
          nextWeek.getDate() + 7
        );

        const nextWeekStr =
          nextWeek.toISOString().split("T")[0];

        const todaySessions = sessions.filter(
          (s) =>
            s.status === "قادمة" &&
            s.date === todayStr
        );

        const tomorrowSessions =
          sessions.filter(
            (s) =>
              s.status === "قادمة" &&
              s.date === tomorrowStr
          );

        const weeklySessions =
          sessions.filter(
            (s) =>
              s.status === "قادمة" &&
              s.date >= todayStr &&
              s.date <= nextWeekStr
          );

        // منع التكرار مرة واحدة يومياً
        const notificationKey =
          `daily-session-brief-${todayStr}`;

        if (
          localStorage.getItem(notificationKey)
        ) {
          return;
        }

        try {
          const notifications = [];

          if (todaySessions.length > 0) {
            notifications.push(
              createNotification({
                userId: user.uid,
                title: t("notifications.todaySessionsTitle", "📅 Today's Sessions"),
                message: t("notifications.todaySessionsMessage", "You have {{count}} session today", { count: todaySessions.length }),
                type: "SESSION",
                priority: "high",
              })
            );
          }

          if (tomorrowSessions.length > 0) {
            notifications.push(
              createNotification({
                userId: user.uid,
                title: t("notifications.tomorrowSessionsTitle", "📆 Tomorrow's Sessions"),
                message: t("notifications.tomorrowSessionsMessage", "You have {{count}} session tomorrow", { count: tomorrowSessions.length }),
                type: "SESSION",
                priority: "normal",
              })
            );
          }

          if (weeklySessions.length > 0) {
            notifications.push(
              createNotification({
                userId: user.uid,
                title: t("notifications.weeklySessionsTitle", "📋 Sessions This Week"),
                message: t("notifications.weeklySessionsMessage", "You have {{count}} sessions in the next week", { count: weeklySessions.length }),
                type: "SESSION",
                priority: "normal",
              })
            );
          }

          if (notifications.length > 0) {
            await Promise.all(notifications);

            localStorage.setItem(
              notificationKey,
              "sent"
            );

            console.log(
              "✅ Session Notifications Created"
            );
          }
        } catch (error) {
          console.error(
            "❌ Session Notification Error:",
            error
          );
        }
      }
    );

    return () => unsubscribe();
  }, [user]);

  return null;
}