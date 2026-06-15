import { useEffect, useState, useMemo } from "react";
import { collection, query, orderBy, limit, onSnapshot } from "firebase/firestore";
import { db } from "../firebase";
import { useTranslation } from "react-i18next";
import { useAuth } from "../context/AuthContext";

const actionLabels = {
  CREATE_USER: "➕ إنشاء مستخدم", UPDATE_USER: "✏️ تعديل مستخدم", DELETE_USER: "🚫 حذف مستخدم",
  CREATE_CLIENT: "➕ إنشاء عميل", UPDATE_CLIENT: "✏️ تعديل عميل", DELETE_CLIENT: "🗑️ حذف عميل",
  CREATE_CASE: "➕ إنشاء قضية", UPDATE_CASE: "✏️ تعديل قضية", DELETE_CASE: "🗑️ حذف قضية",
  CREATE_SESSION: "📅 إنشاء جلسة", UPDATE_SESSION: "📅 تعديل جلسة", DELETE_SESSION: "🗑️ حذف جلسة",
  CREATE_TASK: "✅ إنشاء مهمة", UPDATE_TASK: "✏️ تعديل مهمة", DELETE_TASK: "🗑️ حذف مهمة",
  UPDATE_ROLE: "👤 تغيير دور مستخدم", UPDATE_PERMISSION: "🔐 تعديل صلاحية",
  LOGIN: "🔓 تسجيل دخول", LOGOUT: "🔒 تسجيل خروج",
  CREATE_MONEY: "💰 إضافة حركة مالية",
UPDATE_MONEY: "✏️ تعديل حركة مالية",
DELETE_MONEY: "🗑️ حذف حركة مالية",


CREATE_NOTIFICATION: "🔔 إنشاء إشعار",
DELETE_NOTIFICATION: "❌ حذف إشعار",

CREATE_BACKUP: "💾 إنشاء نسخة احتياطية",
RESTORE_BACKUP: "♻️ استعادة نسخة احتياطية",
VIEW_CLIENT: "👁️ عرض ملف عميل",EXPORT_CLIENTS: "📊 تصدير العملاء",
VIEW_CASE: "👁️ عرض قضية",
VIEW_SESSION: "👁️ عرض جلسة",
VIEW_TASK: "👁️ عرض مهمة",
VIEW_CLIENT: "👁️ عرض ملف عميل",
EXPORT_CASES: "📊 تصدير القضايا",
EXPORT_SESSIONS: "📊 تصدير الجلسات",
EXPORT_TASKS: "📊 تصدير المهام",
EXPORT_CLIENTS: "📊 تصدير العملاء",
EXPORT_CLIENTS: "📊 تصدير العملاء Excel",
OPEN_CLIENT_PROFILE: "📂 فتح ملف العميل",
VIEW_CASE: "👁️ عرض قضية",
EXPORT_CASES_EXCEL: "📊 تصدير القضايا Excel",
EXPORT_CASES_PDF: "📄 تصدير القضايا PDF",
VIEW_SESSION: "👁️ عرض جلسة",
MARK_NOTIFICATION_READ: "👁️ قراءة إشعار",
MARK_ALL_NOTIFICATIONS_READ: "👁️ قراءة جميع الإشعارات",

DELETE_NOTIFICATION: "🗑️ حذف إشعار",
DELETE_ALL_NOTIFICATIONS: "🗑️ حذف جميع الإشعارات",
CREATE_TASK: "✅ إنشاء مهمة",
UPDATE_TASK: "✏️ تعديل مهمة",
DELETE_TASK: "🗑️ حذف مهمة",

UPDATE_TASK_STATUS: "📌 تغيير حالة مهمة",
ADD_TASK_COMMENT: "💬 إضافة تعليق على مهمة",
VIEW_TASK: "👁️ عرض مهمة",
MOVE_CALENDAR_EVENT: "📅 نقل حدث بالتقويم",
  VIEW_CALENDAR_EVENT: "👁️ عرض حدث",
  UPDATE_TASK_STATUS: "✅ تحديث حالة مهمة",
  CREATE_CASE: "⚖️ إنشاء قضية",
  UPDATE_CASE: "✏️ تعديل قضية",
  DELETE_CASE: "🗑️ حذف قضية",
};

const typeIcons = {
  USER: "👤", CLIENT: "🧑‍💼", CASE: "⚖️", SESSION: "📅", TASK: "✅",
  MONEY: "💰",
NOTIFICATION: "🔔",
BACKUP: "💾",
};

export default function ActivityLogs() {
  const { t, i18n } = useTranslation();
  const { hasPermission } = useAuth();
  const [logs, setLogs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [filterType, setFilterType] = useState("all");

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

  return "border-r-gray-300";
};

  useEffect(() => {
    const q = query(collection(db, "activity_logs"), orderBy("createdAt", "desc"), limit(200));
    
    const unsubscribe = onSnapshot(q, (snapshot) => {
      setLogs(snapshot.docs.map((doc) => ({ id: doc.id, ...doc.data() })));
      setLoading(false);
    }, (error) => {
      console.error("Error fetching logs:", error);
      setLoading(false);
    });

    return () => unsubscribe();
  }, []);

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

  if (!hasPermission("canViewActivityLogs")) return <div className="p-10 text-center text-3xl font-bold dark:text-white">🚫 لا تملك صلاحية الوصول</div>;
  if (loading) return <div className="p-10 text-center text-xl dark:text-white">{t("loading")}...</div>;

  return (
    <div className="p-4 md:p-10" dir={isArabic ? "rtl" : "ltr"}>
      <div className="flex flex-col md:flex-row justify-between items-center gap-5 mb-10">
        <h1 className="text-4xl font-bold dark:text-white">📜 {t("activityLogs")}</h1>
        <div className="bg-black text-white px-6 py-3 rounded-2xl">{t("totalLogs")}: {sortedLogs.length}</div>
      </div>

      <div className="flex flex-col md:flex-row gap-4 mb-10">
        <input
          type="text"
          placeholder="البحث بالعملية، المستخدم، البريد، أو العنصر..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          className="flex-1 border p-4 rounded-2xl shadow-sm dark:bg-gray-800 dark:border-gray-700 dark:text-white"
        />
        <select
          className="border p-4 rounded-2xl dark:bg-gray-800 dark:text-white"
          value={filterType}
          onChange={(e) => setFilterType(e.target.value)}
        >
          <option value="all">الكل</option>
          <option value="CREATE">إنشاء</option>
          <option value="UPDATE">تعديل</option>
          <option value="DELETE">حذف</option>
          <option value="LOGIN">تسجيل دخول</option>
          <option value="LOGOUT">تسجيل خروج</option>
          <option value="VIEW">عرض</option>
          <option value="EXPORT">تصدير</option>
          <option value="RESTORE">استعادة</option>
        </select>
      </div>

      <div className="grid grid-cols-1 gap-4">
        {sortedLogs.length === 0 && (
          <div className="bg-white dark:bg-gray-900 p-10 rounded-3xl shadow text-center text-gray-500">
            لا توجد سجلات مطابقة للبحث
          </div>
        )}

        {sortedLogs.map((log) => {
          const logDate = log.createdAt?.toDate?.() ? log.createdAt.toDate() : log.localTimestamp ? new Date(log.localTimestamp) : null;
          return (
            <div key={log.id} className={`bg-white dark:bg-gray-900 p-6 rounded-3xl shadow border-r-8 ${getLogColor(log.action)}`}>
              <div className="flex justify-between items-start mb-3">
                <h2 className="text-xl font-bold dark:text-white">{actionLabels[log.action] || log.action}</h2>
                <span className="text-xs text-gray-400">{logDate ? logDate.toLocaleString("ar-EG") : "---"}</span>
              </div>
              <div className="flex flex-col gap-1 text-sm text-gray-600 dark:text-gray-300">
                <span className="font-semibold">👤 {log.userName || "مستخدم غير معروف"}</span>
                {log.userEmail && <span>📧 {log.userEmail}</span>}
              </div>
              <div className="mt-3 text-sm text-gray-500">
{typeIcons[log.entityType] || "📄"} النوع: {log.entityType || "-"}              </div>
              <div className="mt-1 text-sm text-gray-500">العنصر: {log.targetName || "-"}</div>
              {Object.keys(log.details || {}).length > 0 && (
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
                <div>💻 النظام: {log.platform || "-"}</div>
                <div>🌐 اللغة: {log.language || "-"}</div>
                {log.device && <div className="mt-1 break-all">📱 الجهاز: {log.device}</div>}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}