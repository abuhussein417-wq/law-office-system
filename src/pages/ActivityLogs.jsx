import { useEffect, useState, useMemo } from "react";
import {
  collection,
  query,
  orderBy,
  onSnapshot,
  getDocs,
  deleteDoc,
} from "firebase/firestore";
import { db } from "../firebase";
import { useTranslation } from "react-i18next";
import { useAuth } from "../context/AuthContext";

const actionLabels = {
  // Auth
  LOGIN: "🔓 تسجيل دخول",
  LOGOUT: "🔒 تسجيل خروج",

  // Users
  CREATE_USER: "➕ إنشاء مستخدم",
  UPDATE_USER: "✏️ تعديل مستخدم",
  DELETE_USER: "🗑️ حذف مستخدم",
  UPDATE_ROLE: "👤 تغيير دور مستخدم",
  UPDATE_PERMISSION: "🔐 تعديل صلاحية",

  // Clients
  CREATE_CLIENT: "➕ إنشاء عميل",
  UPDATE_CLIENT: "✏️ تعديل عميل",
  DELETE_CLIENT: "🗑️ حذف عميل",
  VIEW_CLIENT: "👁️ عرض العميل",
  VIEW_CLIENT_PROFILE: "📂 فتح ملف العميل",
  VIEW_CLIENT_DETAILS: "📋 عرض تفاصيل العميل",
  EXPORT_CLIENTS_EXCEL: "📊 تصدير العملاء Excel",
  EXPORT_CLIENTS_PDF: "📄 تصدير العملاء PDF",

  // Cases
  CREATE_CASE: "⚖️ إنشاء قضية",
  UPDATE_CASE: "✏️ تعديل قضية",
  DELETE_CASE: "🗑️ حذف قضية",
  VIEW_CASE: "👁️ عرض قضية",
  EXPORT_CASES_EXCEL: "📊 تصدير القضايا Excel",
  EXPORT_CASES_PDF: "📄 تصدير القضايا PDF",

  // Sessions
  CREATE_SESSION: "📅 إنشاء جلسة",
  UPDATE_SESSION: "✏️ تعديل جلسة",
  DELETE_SESSION: "🗑️ حذف جلسة",
  VIEW_SESSION: "👁️ عرض جلسة",
  CHANGE_SESSION_STATUS: "📌 تغيير حالة الجلسة",
  OPEN_SESSION_FORM: "📝 فتح نموذج الجلسة",
  EXPORT_SESSIONS_EXCEL: "📊 تصدير الجلسات Excel",
  EXPORT_SESSIONS_PDF: "📄 تصدير الجلسات PDF",

  // Tasks
  CREATE_TASK: "✅ إنشاء مهمة",
  UPDATE_TASK: "✏️ تعديل مهمة",
  DELETE_TASK: "🗑️ حذف مهمة",
  VIEW_TASK: "👁️ عرض مهمة",
  UPDATE_TASK_STATUS: "📌 تغيير حالة مهمة",
  ADD_TASK_COMMENT: "💬 إضافة تعليق",

  // Money
  CREATE_MONEY: "💰 إضافة حركة مالية",
  UPDATE_MONEY: "✏️ تعديل حركة مالية",
  DELETE_MONEY: "🗑️ حذف حركة مالية",

  // Notifications
  CREATE_NOTIFICATION: "🔔 إنشاء إشعار",
  MARK_NOTIFICATION_READ: "👁️ قراءة إشعار",
  MARK_ALL_NOTIFICATIONS_READ: "👁️ قراءة جميع الإشعارات",
  DELETE_NOTIFICATION: "🗑️ حذف إشعار",
  DELETE_ALL_NOTIFICATIONS: "🗑️ حذف جميع الإشعارات",

  // Backup
  CREATE_BACKUP: "💾 إنشاء نسخة احتياطية",
  RESTORE_BACKUP: "♻️ استعادة نسخة احتياطية",

  // Calendar
  MOVE_CALENDAR_EVENT: "📅 نقل حدث بالتقويم",
  VIEW_CALENDAR_EVENT: "👁️ عرض حدث",

  UPLOAD_CASE_FILES: "📁 رفع ملفات القضية",
  EDIT_CASE_FORM_OPEN: "✏️ فتح نموذج تعديل القضية",
  CANCEL_CASE_EDIT: "❌ إلغاء تعديل القضية",
  OPEN_CLIENT_PROFILE: "📂 فتح ملف العميل",

  ADD_INCOME: "💰 إضافة إيراد",
  ADD_EXPENSE: "💸 إضافة مصروف",
  UPDATE_MONEY_RECORD: "✏️ تعديل حركة مالية",
  DELETE_MONEY_RECORD: "🗑️ حذف حركة مالية",
  EXPORT_MONEY_EXCEL: "📊 تصدير المالية Excel",
};

const typeIcons = {
  USER: "👤",
  CLIENT: "🧑‍💼",
  CASE: "⚖️",
  SESSION: "📅",
  TASK: "✅",
  MONEY: "💰",
  NOTIFICATION: "🔔",
  BACKUP: "💾",
  AI: "🤖",
  REPORT: "📊",
  AUDIT: "📜",
  CALENDAR: "🗓️",
  CASE_FILE: "📁",
  SEARCH: "🔍",
  FILE: "📁",
  AUTH: "🔐",
};

export default function ActivityLogs() {
  const { t, i18n } = useTranslation();
  const { hasPermission } = useAuth();
  const [logs, setLogs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [filterType, setFilterType] = useState("all");
  const [visibleCount, setVisibleCount] = useState(20);

  const isArabic = i18n.language === "ar";

  const getLogColor = (action = "") => {
    if (action.includes("DELETE")) return "border-r-red-500";
    if (action.includes("CREATE")) return "border-r-green-500";
    if (action.includes("UPDATE")) return "border-r-blue-500";
    if (action.includes("VIEW")) return "border-r-cyan-500";
    if (action.includes("EXPORT")) return "border-r-purple-500";
    if (action.includes("RESTORE")) return "border-r-yellow-500";
    if (action === "LOGIN") return "border-r-emerald-500";
    if (action === "LOGOUT") return "border-r-orange-500";
    if (action.includes("CHANGE")) return "border-r-indigo-500";

    return "border-r-gray-300";
  };

  const getSeverityBadge = (severity) => {
    switch (severity) {
      case "high":
        return "bg-red-100 text-red-700";
      case "medium":
        return "bg-yellow-100 text-yellow-700";
      default:
        return "bg-green-100 text-green-700";
    }
  };

  useEffect(() => {
    const q = query(collection(db, "activity_logs"), orderBy("createdAt", "desc"));
    
    const unsubscribe = onSnapshot(q, (snapshot) => {
      setLogs(snapshot.docs.map((doc) => ({ id: doc.id, ...doc.data() })));
      setLoading(false);
    }, (error) => {
      console.error("Error fetching logs:", error);
      setLoading(false);
    });

    return () => unsubscribe();
  }, []);

  const deleteAllLogs = async () => {
    if (!window.confirm(t("confirmDeleteAllLogs") || "هل تريد حذف جميع سجلات العمليات؟")) return;

    try {
      const snapshot = await getDocs(collection(db, "activity_logs"));

      await Promise.all(
        snapshot.docs.map((doc) => deleteDoc(doc.ref))
      );

      alert(t("logsDeletedSuccessfully") || "✅ تم حذف جميع السجلات");
    } catch (error) {
      console.error(error);
      alert(t("logsDeleteFailed") || "❌ فشل حذف السجلات");
    }
  };

  const sortedLogs = useMemo(() => {
    const term = search?.trim()?.toLowerCase() || "";
    
    const filtered = logs.filter((log) => {
      const action = log.action || "";
      const matchesSearch =
        action.toLowerCase().includes(term) ||
        (log.entityType || "").toLowerCase().includes(term) ||
        (log.userName || "").toLowerCase().includes(term) ||
        (log.userEmail || "").toLowerCase().includes(term) ||
        (log.targetName || "").toLowerCase().includes(term);
      
      const matchesFilter = filterType === "all" || action.startsWith(filterType) || action === filterType;
      return matchesSearch && matchesFilter;
    });

    return [...filtered].sort((a, b) => {
      const aTime = a.createdAt?.seconds || new Date(a.localTimestamp).getTime() / 1000;
      const bTime = b.createdAt?.seconds || new Date(b.localTimestamp).getTime() / 1000;
      return bTime - aTime;
    });
  }, [logs, search, filterType]);

  const displayedLogs = useMemo(() => {
    return sortedLogs.slice(0, visibleCount);
  }, [sortedLogs, visibleCount]);

  if (!hasPermission("canViewActivityLogs")) return <div className="p-10 text-center text-3xl font-bold dark:text-white">{t("noPermission") || "🚫 لا تملك صلاحية الوصول"}</div>;
  if (loading) return <div className="p-10 text-center text-xl dark:text-white">{t("loading")}...</div>;

  return (
    <div className="p-4 md:p-10" dir="rtl">
      <div className="flex flex-col sm:flex-row justify-between items-center gap-4 mb-6">
        <div className="bg-black text-white px-6 py-3 rounded-2xl">
          {t("totalLogs") || "إجمالي السجلات"}: {sortedLogs.length}
        </div>

        {/* زر حذف جميع السجلات */}
        <button
          onClick={deleteAllLogs}
          className="bg-red-600 hover:bg-red-700 text-white px-5 py-3 rounded-2xl shadow transition duration-200 text-sm font-semibold flex items-center gap-2"
        >
          🗑️ {t("deleteAllLogs") || "حذف جميع السجلات"}
        </button>
      </div>

      <div className="flex flex-col md:flex-row gap-4 mb-10">
        <input
          type="text"
          placeholder={t("searchLogsPlaceholder") || "البحث بالعملية، المستخدم، البريد، أو العنصر..."}
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          className="flex-1 border p-4 rounded-2xl shadow-sm dark:bg-gray-800 dark:border-gray-700 dark:text-white"
        />
        <select
          className="border p-4 rounded-2xl dark:bg-gray-800 dark:text-white"
          value={filterType}
          onChange={(e) => setFilterType(e.target.value)}
        >
          <option value="all">{t("all") || "الكل"}</option>
          <option value="CREATE">{t("create") || "إنشاء"}</option>
          <option value="UPDATE">{t("update") || "تعديل"}</option>
          <option value="DELETE">{t("delete") || "حذف"}</option>
          <option value="LOGIN">{t("login") || "تسجيل دخول"}</option>
          <option value="LOGOUT">{t("logout") || "تسجيل خروج"}</option>
          <option value="VIEW">{t("view") || "عرض"}</option>
          <option value="EXPORT">{t("export") || "تصدير"}</option>
          <option value="CHANGE">{t("changeStatus") || "تغيير حالة"}</option>
          <option value="RESTORE">{t("restore") || "استعادة"}</option>
        </select>
      </div>

      <div className="grid grid-cols-1 gap-4">
        {sortedLogs.length === 0 && (
          <div className="bg-white dark:bg-gray-900 p-10 rounded-3xl shadow text-center text-gray-500">
            {t("noMatchingLogs") || "لا توجد سجلات مطابقة للبحث"}
          </div>
        )}

        {displayedLogs.map((log) => {
          const logDate = log.createdAt?.toDate?.() ? log.createdAt.toDate() : log.localTimestamp ? new Date(log.localTimestamp) : null;
          return (
            <div key={log.id} className={`bg-white dark:bg-gray-900 p-6 rounded-3xl shadow border-r-8 ${getLogColor(log.action)}`}>
              <div className="flex justify-between items-start mb-3">
                <div>
                  <h2 className="text-xl font-bold dark:text-white">
                    {actionLabels[log.action] || log.action}
                  </h2>
                  <span
                    className={`inline-block mt-2 px-3 py-1 rounded-full text-xs font-bold ${getSeverityBadge(
                      log.severity
                    )}`}
                  >
                    {log.severity || "low"}
                  </span>
                </div>
                <span className="text-xs text-gray-400">
                  {logDate ? logDate.toLocaleString("ar-EG") : "---"}
                </span>
              </div>
              <div className="flex flex-col gap-1 text-sm text-gray-600 dark:text-gray-300">
                <span className="font-semibold">👤 {log.userName || t("unknownUser") || "مستخدم غير معروف"}</span>
                {log.userEmail && <span>📧 {log.userEmail}</span>}
              </div>
              <div className="mt-3 text-sm text-gray-500">
                {typeIcons[log.entityType] || "📄"} {t("type") || "النوع"}: {log.entityType || "-"}
              </div>
              <div className="mt-1 text-sm text-gray-500">{t("item") || "العنصر"}: {log.targetName || "-"}</div>
              
              {log.details && Object.keys(log.details).length > 0 && (
                <div className="mt-3 p-3 bg-gray-100 dark:bg-gray-800 rounded-xl text-sm dark:text-gray-200 max-h-40 overflow-y-auto">
                  {Object.entries(log.details || {}).map(([key, value]) => (
                    <div key={key} className="flex justify-between items-center gap-2 py-1 border-b border-gray-200 dark:border-gray-700">
                      <span className="font-semibold">{key}</span>
                      <span className="text-right break-all">
                        {typeof value === "object" ? (
                          <pre className="text-[10px]">{JSON.stringify(value, null, 2)}</pre>
                        ) : String(value)}
                      </span>
                    </div>
                  ))}
                </div>
              )}
              <div className="mt-3 text-xs text-gray-400 border-t pt-2">
                <div>💻 {t("system") || "النظام"}: {log.platform || "-"}</div>
                <div>🌐 {t("language") || "اللغة"}: {log.language || "-"}</div>
                {log.device && <div className="mt-1 break-all">📱 {t("device") || "الجهاز"}: {log.device}</div>}
              </div>
            </div>
          );
        })}

        {visibleCount < sortedLogs.length && (
          <div className="text-center mt-6">
            <button
              onClick={() => setVisibleCount((prev) => prev + 20)}
              className="bg-blue-600 hover:bg-blue-700 text-white font-bold py-3 px-8 rounded-2xl shadow transition duration-200"
            >
              {t("showMore") || "عرض المزيد"} ({sortedLogs.length - visibleCount} {t("remaining") || "متبقي"})
            </button>
          </div>
        )}
      </div>
    </div>
  );
}