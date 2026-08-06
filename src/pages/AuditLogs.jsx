import { useEffect, useMemo, useState } from "react";
import { collection, onSnapshot } from "firebase/firestore";
import { db } from "../firebase";
import { exportAuditExcel } from "../utils/exportAuditExcel";

export default function AuditLogs() {
  const [logs, setLogs] = useState([]);
  const [search, setSearch] = useState("");
  const [dateFrom, setDateFrom] = useState("");
  const [dateTo, setDateTo] = useState("");
  const [selectedUser, setSelectedUser] = useState("");
  const [loading, setLoading] = useState(true);


  useEffect(() => {
  const unsubscribe = onSnapshot(
    collection(db, "activity_logs"),

    (snapshot) => {
      const data = snapshot.docs.map((doc) => ({
        id: doc.id,
        ...doc.data(),
      }));

      setLogs(data);
      setLoading(false);
    },

    (error) => {
      console.error("Error loading audit logs:", error);
      setLoading(false);
    }
  );

  return () => unsubscribe();
}, []);
  const filteredLogs = useMemo(() => {
    return logs
      .filter((log) => {
        const text = `
          ${log.action || ""}
          ${log.entityType || ""}
          ${log.targetName || ""}
          ${log.userName || ""}
        `.toLowerCase();

        if (
          search &&
          !text.includes(search.toLowerCase())
        ) {
          return false;
        }

        if (
          selectedUser &&
          log.userName !== selectedUser
        ) {
          return false;
        }

       const getLogDate = (log) => {
  if (log.createdAt?.toDate) {
    return log.createdAt.toDate();
  }

  if (log.localTimestamp) {
    return new Date(log.localTimestamp);
  }

  return null;
};
        if (
          dateFrom &&
          createdAt &&
          createdAt < new Date(dateFrom)
        ) {
          return false;
        }

        if (dateTo && createdAt) {
          const endDate = new Date(dateTo);
          endDate.setHours(
            23,
            59,
            59,
            999
          );

          if (createdAt > endDate) {
            return false;
          }
        }

        return true;
      })
      .sort((a, b) => {
        const dateA =
          a.createdAt?.toDate?.()?.getTime?.() || 0;

        const dateB =
          b.createdAt?.toDate?.()?.getTime?.() || 0;

        return dateB - dateA;
      });
  }, [logs, search, dateFrom, dateTo, selectedUser]);

  const totalLogs = logs.length;

  const getActionColor = (action) => {
    if (action?.includes("CREATE"))
      return "text-green-600";

    if (action?.includes("UPDATE"))
      return "text-blue-600";

    if (action?.includes("DELETE"))
      return "text-red-600";

    if (action?.includes("VIEW"))
      return "text-gray-600";

    return "text-indigo-600";
  };

 const actionLabels = {
  // Users
  CREATE_USER: "➕ إنشاء مستخدم",
  UPDATE_USER: "✏️ تعديل مستخدم",
  DELETE_USER: "🗑️ حذف مستخدم",
  UPDATE_ROLE: "👤 تغيير دور مستخدم",
  UPDATE_PERMISSION: "🔐 تعديل صلاحية",

  // Auth
  LOGIN: "🔓 تسجيل دخول",
  LOGOUT: "🔒 تسجيل خروج",

  // Clients
  CREATE_CLIENT: "➕ إنشاء عميل",
  UPDATE_CLIENT: "✏️ تعديل عميل",
  DELETE_CLIENT: "🗑️ حذف عميل",
  VIEW_CLIENT: "👁️ عرض ملف عميل",
  OPEN_CLIENT_PROFILE: "📂 فتح ملف العميل",

  // Cases
  CREATE_CASE: "⚖️ إنشاء قضية",
  UPDATE_CASE: "✏️ تعديل قضية",
  DELETE_CASE: "🗑️ حذف قضية",
  VIEW_CASE: "👁️ عرض قضية",

  // Sessions
  CREATE_SESSION: "📅 إنشاء جلسة",
  UPDATE_SESSION: "✏️ تعديل جلسة",
  DELETE_SESSION: "🗑️ حذف جلسة",
  VIEW_SESSION: "👁️ عرض جلسة",

  // Tasks
  CREATE_TASK: "✅ إنشاء مهمة",
  UPDATE_TASK: "✏️ تعديل مهمة",
  DELETE_TASK: "🗑️ حذف مهمة",
  UPDATE_TASK_STATUS: "📌 تحديث حالة مهمة",
  ADD_TASK_COMMENT: "💬 إضافة تعليق",
  VIEW_TASK: "👁️ عرض مهمة",

  // Calendar
  MOVE_CALENDAR_EVENT: "📅 نقل حدث بالتقويم",
  VIEW_CALENDAR_EVENT: "👁️ عرض حدث",

  // Money
  CREATE_MONEY: "💰 إضافة حركة مالية",
  UPDATE_MONEY: "✏️ تعديل حركة مالية",
  DELETE_MONEY: "🗑️ حذف حركة مالية",
  ADD_INCOME: "💰 إضافة إيراد",
  ADD_EXPENSE: "💸 إضافة مصروف",
  DELETE_MONEY_RECORD: "🗑️ حذف حركة مالية",

  // Notifications
  CREATE_NOTIFICATION: "🔔 إنشاء إشعار",
  DELETE_NOTIFICATION: "🗑️ حذف إشعار",
  DELETE_ALL_NOTIFICATIONS: "🗑️ حذف جميع الإشعارات",
  MARK_NOTIFICATION_READ: "👁️ قراءة إشعار",
  MARK_ALL_NOTIFICATIONS_READ: "👁️ قراءة جميع الإشعارات",

  // Backup
  CREATE_BACKUP: "💾 إنشاء نسخة احتياطية",
  RESTORE_BACKUP: "♻️ استعادة نسخة احتياطية",

  // Export
  EXPORT_CLIENTS: "📊 تصدير العملاء",
  EXPORT_CLIENTS_EXCEL: "📊 تصدير العملاء Excel",
  EXPORT_CASES: "📊 تصدير القضايا",
  EXPORT_CASES_EXCEL: "📊 تصدير القضايا Excel",
  EXPORT_CASES_PDF: "📄 تصدير القضايا PDF",
  EXPORT_SESSIONS: "📊 تصدير الجلسات",
  EXPORT_TASKS: "📊 تصدير المهام",

  // Search
  GLOBAL_SEARCH: "🔍 بحث بالنظام",
};
  const users = useMemo(
  () =>
    [...new Set(
      logs
        .map((log) => log.userName)
        .filter(Boolean)
    )].sort(),
  [logs]
);

  const uniqueUsers = new Set(
    logs.map((l) => l.userName).filter(Boolean)
  ).size;

  const caseLogs = logs.filter(
    (l) => l.entityType === "CASE"
  ).length;

  const moneyLogs = logs.filter(
    (l) => l.entityType === "MONEY"
  ).length;

  if (loading) {
    return (
      <div className="p-10 text-center">
        جاري تحميل السجلات...
      </div>
    );
  }

  return (
    <div
      className="p-6 bg-gray-50 min-h-screen"
      dir="rtl"
    >
      <h1 className="text-3xl font-bold mb-8">
        📜 سجل التدقيق
      </h1>

      {/* KPI */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-8">
        <div className="bg-indigo-600 text-white p-5 rounded-2xl">
          <h3>إجمالي السجلات</h3>
          <p className="text-3xl font-bold">
            {totalLogs}
          </p>
        </div>

        <div className="bg-green-600 text-white p-5 rounded-2xl">
          <h3>المستخدمون</h3>
          <p className="text-3xl font-bold">
            {uniqueUsers}
          </p>
        </div>

        <div className="bg-orange-600 text-white p-5 rounded-2xl">
          <h3>عمليات القضايا</h3>
          <p className="text-3xl font-bold">
            {caseLogs}
          </p>
        </div>

        <div className="bg-red-600 text-white p-5 rounded-2xl">
          <h3>العمليات المالية</h3>
          <p className="text-3xl font-bold">
            {moneyLogs}
          </p>
        </div>
      </div>

      {/* Filters */}
      <div className="bg-white p-5 rounded-2xl shadow mb-6">
        <div className="grid md:grid-cols-3 gap-4">
          <input
            type="text"
            placeholder="بحث..."
            value={search}
            onChange={(e) =>
              setSearch(e.target.value)
            }
            className="border p-3 rounded-xl"
          />

          <select
            value={selectedUser}
            onChange={(e) =>
              setSelectedUser(e.target.value)
            }
            className="border p-3 rounded-xl"
          >
            <option value="">كل المستخدمين</option>
            {users.map((user) => (
              <option key={user} value={user}>
                {user}
              </option>
            ))}
          </select>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <input
              type="date"
              value={dateFrom}
              onChange={(e) =>
                setDateFrom(e.target.value)
              }
              className="border p-3 rounded-xl"
            />

            <input
              type="date"
              value={dateTo}
              onChange={(e) =>
                setDateTo(e.target.value)
              }
              className="border p-3 rounded-xl"
            />
          </div>
        </div>
      </div>

      <div className="mb-4 flex items-center justify-between gap-4">
        <button
          onClick={() => exportAuditExcel(filteredLogs)}
          className="bg-green-600 text-white px-5 py-3 rounded-xl"
        >
          📊 تصدير Excel
        </button>
        <div className="text-sm text-gray-600">
          عدد النتائج: {filteredLogs.length}
        </div>
      </div>

      {/* Table */}
      <div className="bg-white rounded-2xl shadow overflow-auto">
        <table className="w-full">
          <thead>
            <tr className="bg-gray-100">
              <th className="p-3">التاريخ</th>
              <th className="p-3">المستخدم</th>
              <th className="p-3">الإجراء</th>
              <th className="p-3">النوع</th>
              <th className="p-3">العنصر</th>
            </tr>
          </thead>

          <tbody>
            {filteredLogs.map((log) => (
              <tr
                key={log.id}
                className="border-b hover:bg-gray-50"
              >
                <td className="p-3">
                  {log.createdAt?.toDate
                    ? log.createdAt
                        .toDate()
                        .toLocaleString("ar-EG")
                    : "-"}
                </td>

                <td className="p-3">
                  {log.userName || "-"}
                </td>

                <td className={`p-3 font-medium ${getActionColor(log.action)}`}>
                  {actionLabels[log.action] || log.action}
                </td>

                <td className="p-3">
                  {log.entityType}
                </td>

                <td className="p-3">
                  {log.targetName || "-"}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}