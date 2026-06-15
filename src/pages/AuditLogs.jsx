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

        const createdAt =
          log.createdAt?.toDate?.()
            ? log.createdAt.toDate()
            : null;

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
    CREATE_CASE: "⚖️ إنشاء قضية",
    UPDATE_CASE: "✏️ تعديل قضية",
    DELETE_CASE: "🗑️ حذف قضية",

    CREATE_SESSION: "📅 إنشاء جلسة",
    UPDATE_SESSION: "✏️ تعديل جلسة",
    DELETE_SESSION: "🗑️ حذف جلسة",

    CREATE_TASK: "✅ إنشاء مهمة",
    UPDATE_TASK_STATUS: "🔄 تحديث حالة مهمة",

    MOVE_CALENDAR_EVENT: "📅 نقل حدث بالتقويم",
    VIEW_CALENDAR_EVENT: "👁️ عرض حدث",

    ADD_INCOME: "💰 إضافة إيراد",
    ADD_EXPENSE: "💸 إضافة مصروف",
    DELETE_MONEY_RECORD: "🗑️ حذف حركة مالية",

    GLOBAL_SEARCH: "🔍 بحث بالنظام",
  };

  const users = [
    ...new Set(
      logs
        .map((log) => log.userName)
        .filter(Boolean)
    ),
  ];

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