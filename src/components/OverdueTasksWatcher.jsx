import { useEffect } from "react";
import { collection, onSnapshot } from "firebase/firestore";
import { db } from "../firebase";
import { useAuth } from "../context/AuthContext";
import { createNotification } from "../context/NotificationContext";

export default function OverdueTasksWatcher() {
  const { user } = useAuth();

  useEffect(() => {
    if (!user?.uid) return;

    const unsubscribe = onSnapshot(
      collection(db, "tasks"),
      async (snapshot) => {
        const tasks = snapshot.docs.map((doc) => ({
          id: doc.id,
          ...doc.data(),
        }));

        const today = new Date();
        today.setHours(0, 0, 0, 0);

        const todayStr =
          today.toISOString().split("T")[0];

        const overdueTasks = tasks.filter(
          (task) =>
            task.date &&
            task.date < todayStr &&
            task.status !== "completed"
        );

        const notificationKey =
          `daily-overdue-tasks-${todayStr}`;

        if (localStorage.getItem(notificationKey)) {
          return;
        }

        try {
          if (overdueTasks.length > 0) {
            await createNotification({
              userId: user.uid,
              title: "⚠️ مهام متأخرة",
              message: `لديك ${overdueTasks.length} مهمة متأخرة تحتاج متابعة`,
              type: "TASK",
              priority: "high",
            });

            localStorage.setItem(
              notificationKey,
              "sent"
            );

            console.log(
              "✅ Overdue Tasks Notification Created"
            );
          }
        } catch (error) {
          console.error(
            "❌ Overdue Tasks Error:",
            error
          );
        }
      }
    );

    return () => unsubscribe();
  }, [user]);

  return null;
}