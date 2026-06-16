import { createContext, useContext, useEffect, useState, useRef } from "react";
import {
  collection,
  query,
  where,
  onSnapshot,
  updateDoc,
  doc,
  deleteDoc,
  orderBy,
  addDoc,
  serverTimestamp,
  writeBatch,
} from "firebase/firestore";
import { db } from "../firebase";
import { useAuth } from "../context/AuthContext";
import { logActivity } from "../utils/logActivity";

export const NOTIFICATION_TYPES = {
  CASE: "CASE",
  SESSION: "SESSION",
  TASK: "TASK",
  MONEY: "MONEY",
  BACKUP: "BACKUP",
  SYSTEM: "SYSTEM",
  GENERAL: "GENERAL",
};

const NotificationContext = createContext();

export const useNotifications = () => useContext(NotificationContext);

export const NotificationProvider = ({ children }) => {
  const { user } = useAuth();

  const [notifications, setNotifications] = useState([]);
  const prevUnreadCount = useRef(0);

  useEffect(() => {
    if (!user?.uid) {
      setNotifications([]);
      return;
    }

    const q = query(
      collection(db, "notifications"),
      where("userId", "==", user.uid),
      orderBy("createdAt", "desc")
    );

    const unsubscribe = onSnapshot(
      q,
      (snapshot) => {
        const fetchedNotifications = snapshot.docs.map((doc) => ({
          id: doc.id,
          ...doc.data(),
        }));

        const currentUnreadCount = fetchedNotifications.filter(
          (n) => !n.read
        ).length;

        if (
          prevUnreadCount.current > 0 &&
          currentUnreadCount > prevUnreadCount.current
        ) {
          const audio = new Audio("/notification.mp3");
          audio.play().catch(() => {});
        }

        prevUnreadCount.current = currentUnreadCount;
        setNotifications(fetchedNotifications);
      },
      (error) => {
        console.error("Notifications Error:", error);
      }
    );

    return () => unsubscribe();
  }, [user]);

  const unreadCount = notifications.filter((n) => !n.read).length;

  useEffect(() => {
    document.title =
      unreadCount > 0
        ? `(${unreadCount}) المحامي الذكي`
        : "المحامي الذكي";
  }, [unreadCount]);

  const markAsRead = async (id) => {
    try {
      await updateDoc(doc(db, "notifications", id), {
        read: true,
      });

      await logActivity({
        action: "MARK_NOTIFICATION_READ",
        user,
        entityType: "NOTIFICATION",
        targetId: id,
        targetName: "Notification",
      });
    } catch (error) {
      console.error(error);
    }
  };

  const markAllAsRead = async () => {
    try {
      const batch = writeBatch(db);

      notifications
        .filter((n) => !n.read)
        .forEach((n) => {
          batch.update(doc(db, "notifications", n.id), {
            read: true,
          });
        });

      await batch.commit();

      await logActivity({
        action: "MARK_ALL_NOTIFICATIONS_READ",
        user,
        entityType: "NOTIFICATION",
        targetName: "All Notifications",
      });
    } catch (error) {
      console.error(error);
    }
  };

  const deleteNotification = async (id) => {
    try {
      await deleteDoc(doc(db, "notifications", id));

      await logActivity({
        action: "DELETE_NOTIFICATION",
        user,
        entityType: "NOTIFICATION",
        targetId: id,
        targetName: "Notification",
      });
    } catch (error) {
      console.error(error);
    }
  };

  const deleteAllNotifications = async () => {
    try {
      const batch = writeBatch(db);

      notifications.forEach((n) => {
        batch.delete(doc(db, "notifications", n.id));
      });

      await batch.commit();

      await logActivity({
        action: "DELETE_ALL_NOTIFICATIONS",
        user,
        entityType: "NOTIFICATION",
        targetName: "All Notifications",
      });
    } catch (error) {
      console.error(error);
    }
  };

  const getNotificationsByType = (type) => {
    return notifications.filter((n) => n.type === type);
  };

  return (
    <NotificationContext.Provider
      value={{
        notifications,
        unreadCount,
        hasUnread: unreadCount > 0,
        markAsRead,
        markAllAsRead,
        deleteNotification,
        deleteAllNotifications,
        getNotificationsByType,
      }}
    >
      {children}
    </NotificationContext.Provider>
  );
};

export const createNotification = async ({
  userId,
  message,
  type = "GENERAL",
  route = "",
  targetId = "",
  priority = "normal",
  createdBy = "",
  createdById = "",
}) => {
  if (!userId) return;

  try {
    await addDoc(collection(db, "notifications"), {
      userId,

      message,

      type,

      priority,

      route,

      targetId,

      createdBy,

      createdById,

      read: false,

      createdAt: serverTimestamp(),
    });
  } catch (error) {
    console.error("Error creating notification:", error);
  }
};

export default NotificationProvider;