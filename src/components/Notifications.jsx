import { useState, useEffect, useRef } from "react";
import { useNotifications } from "../context/NotificationContext";

export default function Notifications() {
  const {
    notifications,
    unreadCount,
    markAsRead,
    markAllAsRead,
    deleteNotification,
    deleteAllNotifications,
  } = useNotifications();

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
          
          <div className="flex justify-between items-center p-4 border-b dark:border-gray-700">
            <h2 className="font-bold text-lg dark:text-white">
              🔔 الإشعارات
            </h2>

            <div className="flex gap-2">
              {notifications.length > 0 && (
                <>
                  <button
                    onClick={markAllAsRead}
                    className="text-xs text-blue-600"
                  >
                    قراءة الكل
                  </button>

                  <button
                    onClick={deleteAllNotifications}
                    className="text-xs text-red-500"
                  >
                    حذف الكل
                  </button>
                </>
              )}
            </div>
          </div>

          <div className="max-h-96 overflow-y-auto">
            {notifications.length === 0 ? (
              <div className="p-6 text-center text-gray-500">
                لا توجد إشعارات
              </div>
            ) : (
              notifications.map((item) => (
                <div
                  key={item.id}
                  className={`p-4 border-b dark:border-gray-700 ${
                    item.read
                      ? "bg-white dark:bg-gray-900"
                      : "bg-yellow-50 dark:bg-yellow-900/20"
                  }`}
                >
                  <p className="dark:text-white">
                    {item.message}
                  </p>

                  <div className="flex justify-between items-center mt-2">
                    <small className="text-gray-500">
                      {item.createdAt?.toDate
                        ? item.createdAt
                            .toDate()
                            .toLocaleString("ar-EG")
                        : ""}
                    </small>

                    <div className="flex gap-2">
                      {!item.read && (
                        <button
                          onClick={() =>
                            markAsRead(item.id)
                          }
                          className="text-blue-600 text-sm"
                        >
                          قراءة
                        </button>
                      )}

                      <button
                        onClick={() =>
                          deleteNotification(item.id)
                        }
                        className="text-red-500 text-sm"
                      >
                        حذف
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