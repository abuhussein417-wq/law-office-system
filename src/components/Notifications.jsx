import { useState, useEffect, useRef } from "react";
import { useNavigate } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { useNotifications } from "../context/NotificationContext";

export default function Notifications() {
  const navigate = useNavigate();
  const { t, i18n } = useTranslation();

  const {
    notifications,
    unreadCount,
    markAsRead,
    markAllAsRead,
    deleteNotification,
    deleteAllNotifications,
  } = useNotifications();

  const [filter, setFilter] = useState("ALL");
  const [search, setSearch] = useState("");

  const [open, setOpen] = useState(false);
  const dropdownRef = useRef(null);

  useEffect(() => {
    const handleClickOutside = (event) => {
      if (
        dropdownRef.current &&
        !dropdownRef.current.contains(event.target)
      ) {
        setOpen(false);
      }
    };

    document.addEventListener("mousedown", handleClickOutside);

    return () => {
      document.removeEventListener(
        "mousedown",
        handleClickOutside
      );
    };
  }, []);

 const getNotificationIcon = (type) => {
  switch (type) {
    case "CASE":
      return "⚖️";

    case "SESSION":
      return "📅";

    case "TASK":
      return "✅";

    case "MONEY":
      return "💰";

    case "BACKUP":
      return "💾";

    case "SYSTEM":
      return "⚙️";

    default:
      return "🔔";
  }
};

  const getPriorityClass = (priority) => {
    switch (priority) {
      case "critical":
        return "border-r-4 border-red-600";

      case "high":
        return "border-r-4 border-orange-500";

      case "normal":
        return "border-r-4 border-blue-500";

      default:
        return "";
    }
  };

  const getPriorityLabel = (priority) => {
    switch (priority) {
      case "critical":
        return "🔴 " + t("notifications.priorityCritical", "Critical");

      case "high":
        return "🟠 " + t("notifications.priorityHigh", "High");

      case "normal":
        return "🔵 " + t("notifications.priorityNormal", "Normal");

      default:
        return "";
    }
  };

  const filteredNotifications = notifications.filter(
    (n) =>
      (filter === "ALL" || n.type === filter) &&
      (n.message || "")
        .toLowerCase()
        .includes(search.toLowerCase())
  );
  
  const sortedNotifications = [...filteredNotifications].sort(
  (a, b) => {
    const order = {
      critical: 3,
      high: 2,
      normal: 1,
    };

    return (
      (order[b.priority] || 0) -
      (order[a.priority] || 0)
    );
  }
);

const formatDate = (value) => {
  if (!value) return "";

  const date =
    typeof value?.toDate === "function"
      ? value.toDate()
      : new Date(value);

  return isNaN(date.getTime())
    ? ""
    : date.toLocaleString(i18n.language === "ar" ? "ar-EG" : "en-US");
};
  return (
    <div className="relative" ref={dropdownRef}>
      {/* زر الجرس */}
      <button
        onClick={() => setOpen(!open)}
        className="relative bg-indigo-600 hover:bg-indigo-700 text-white p-3 rounded-xl transition"
      >
        🔔

        {unreadCount > 0 && (
          <span className="absolute -top-2 -right-2 bg-red-500 text-white text-xs font-bold rounded-full min-w-[20px] h-5 flex items-center justify-center px-1">
            {unreadCount}
          </span>
        )}
      </button>

      {/* قائمة الإشعارات */}
      {open && (
        <div className="absolute left-0 mt-3 w-96 bg-white dark:bg-gray-900 rounded-2xl shadow-2xl border dark:border-gray-700 z-50">
          
          <div className="space-y-4 p-4 border-b dark:border-gray-700">
            <div className="flex justify-between items-center">
              <h2 className="font-bold text-lg dark:text-white">
                🔔 {t("notifications.title", "Notifications")}
              </h2>

              <div className="flex gap-2">
                {notifications.length > 0 && (
                  <>
                    <button
                      onClick={markAllAsRead}
                      className="text-xs text-blue-600"
                    >
                      {t("notifications.markAllRead", "Mark all as read")}
                    </button>

                    <button
                      onClick={deleteAllNotifications}
                      className="text-xs text-red-500"
                    >
                      {t("notifications.deleteAll", "Delete all")}
                    </button>
                  </>
                )}
              </div>
            </div>

            <div className="grid gap-3 md:grid-cols-2">
              <select
                value={filter}
                onChange={(e) => setFilter(e.target.value)}
                className="w-full border rounded-lg p-2"
              >
                <option value="ALL">{t("notifications.filterAll", "All notifications")}</option>
                <option value="CASE">{t("notifications.filterCase", "Cases")}</option>
                <option value="SESSION">{t("notifications.filterSession", "Sessions")}</option>
                <option value="TASK">{t("notifications.filterTask", "Tasks")}</option>
                <option value="MONEY">{t("notifications.filterMoney", "Finance")}</option>
                <option value="BACKUP">{t("notifications.filterBackup", "Backups")}</option>
                <option value="SYSTEM">{t("notifications.filterSystem", "System")}</option>
              </select>

              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder={t("notifications.search", "Search notifications...")}
                className="w-full p-2 border rounded-lg"
              />
            </div>
          </div>

          <div className="max-h-96 overflow-y-auto">
            {sortedNotifications.length === 0 ? (
              <div className="p-6 text-center text-gray-500">
                {t("notifications.empty", "No notifications")}
              </div>
            ) : 
            (
               sortedNotifications.map((item) => (
                  <div
                  key={item.id}
                  onClick={async () => {
                    if (!item.read) {
                      await markAsRead(item.id);
                    }

                    if (item.route) {
                      setOpen(false);
                      navigate(item.route);
                    }
                  }}
                  className={`p-4 border-b dark:border-gray-700 ${getPriorityClass(
                    item.priority
                  )} ${
                    item.read
                    ? "bg-white dark:bg-gray-900"
                     : "bg-indigo-50 dark:bg-indigo-900/20"
                  } cursor-pointer transition hover:bg-gray-100 dark:hover:bg-gray-800`}
                >
                  <div className="dark:text-white flex flex-col gap-2">
                    <div className="flex flex-col gap-1">

  <span className="flex items-center gap-2">
    <span>{getNotificationIcon(item.type)}</span>

    <span className="font-semibold">
      {item.title || item.type}
    </span>
  </span>

  <span className="text-sm text-gray-600 dark:text-gray-300">
    {item.message}
  </span>

</div>
                    {item.priority && (
                      <span className="inline-flex items-center rounded-full bg-gray-100 px-2 py-1 text-xs text-gray-700 dark:bg-gray-800 dark:text-gray-200">
                        {getPriorityLabel(item.priority)}
                      </span>
                    )}
                  </div>
                  {item.createdBy && (
  <p className="text-xs text-gray-500">
    {t("notifications.createdBy", "Created by")}: {item.createdBy}
  </p>
)}

                  <div className="flex justify-between items-center mt-2">
                    <small className="text-gray-500">
  {formatDate(item.createdAt)}
</small>

                    <div className="flex gap-2">
                      {!item.read && (
                        <button
                          onClick={(e) => {
                            e.stopPropagation();
                            markAsRead(item.id);
                          }}
                          className="text-blue-600 text-sm"
                        >
                          {t("notifications.markRead", "Read")}
                        </button>
                      )}

                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          deleteNotification(item.id);
                        }}
                        className="text-red-500 text-sm"
                      >
                        {t("notifications.delete", "Delete")}
                      </button>
                    </div>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      )}
    </div>
  );
}