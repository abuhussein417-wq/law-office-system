import {
  createContext,
  useContext,
  useEffect,
  useState,
  useRef,
} from "react";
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
  getDocs,
} from "firebase/firestore";
import i18next from "i18next";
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

export const useNotifications = () => {
  const context = useContext(NotificationContext);

  if (!context) {
    throw new Error(
      "useNotifications must be used inside NotificationProvider"
    );
  }

  return context;
};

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
  currentUnreadCount >
  prevUnreadCount.current
) {
  try {
    const audio = new Audio("/notification.mp3");
    audio.play().catch(() => {});
  } catch {
    console.log("Notification sound blocked");
  }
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
        ? `(${unreadCount}) ${i18next.t("layout.appName", "Smart Lawyer")}`
        : i18next.t("layout.appName", "Smart Lawyer");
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
  title = "",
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
title,
      message,

      type,

      priority,

      route,

      targetId,

      createdBy,

      createdById,

      read: false,
      isArchived: false,

      createdAt: serverTimestamp(),
    });
   await logActivity({
  action: "CREATE_NOTIFICATION",
  entityType: "NOTIFICATION",
  targetId,
  targetName: message,
  user: {
  uid: createdById,
  email: createdBy,
  displayName: createdBy,
}
});
  } catch (error) {
    console.error("Error creating notification:", error);
  }
  
};
export const createGlobalNotification = async ({
  title = "",
  message,
  type = "GENERAL",
  route = "",
  targetId = "",
  priority = "normal",
  createdBy = "",
  createdById = "",
}) => {
  try {
   const usersSnapshot = await getDocs(
  collection(db, "users")
);

const users = usersSnapshot.docs;
const CHUNK_SIZE = 500;



for (let i = 0; i < users.length; i += CHUNK_SIZE) {
  const chunk = users.slice(i, i + CHUNK_SIZE);

  await Promise.all(
    chunk.map((userDoc) =>
      addDoc(collection(db, "notifications"), {
        userId: userDoc.id,

        title,
        message,
        type,
        route,
        targetId,
        priority,

        createdBy,
        createdById,

        read: false,
        isArchived: false,

        createdAt: serverTimestamp(),
      })
    )
  );
}
   

await logActivity({
  action: "CREATE_NOTIFICATION",
  entityType: "NOTIFICATION",
  targetId,
  targetName: message,
  user: {
    uid: createdById,
    email: createdBy,
    displayName: createdBy,
  },
});

} catch (error) {
  console.error(
    "Global Notification Error:",
    error
  );
}
};


export default NotificationProvider;