import { useEffect, useState, useMemo } from "react";
import { collection, query, orderBy, limit, onSnapshot } from "firebase/firestore";
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid, Cell } from "recharts";
import { useTranslation } from "react-i18next";
import { db } from "../firebase";
import { useDashboardStats } from "../hooks/useDashboardStats";

const actionLabels = {
  CREATE_USER: "➕ إنشاء مستخدم", UPDATE_USER: "✏️ تعديل مستخدم", DELETE_USER: "🚫 حذف مستخدم",
  CREATE_CLIENT: "➕ إنشاء عميل", UPDATE_CLIENT: "✏️ تعديل عميل", DELETE_CLIENT: "🗑️ حذف عميل",
  CREATE_CASE: "➕ إنشاء قضية", UPDATE_CASE: "✏️ تعديل قضية", DELETE_CASE: "🗑️ حذف قضية",
  CREATE_SESSION: "📅 إنشاء جلسة", UPDATE_SESSION: "📅 تعديل جلسة", DELETE_SESSION: "🗑️ حذف جلسة",
  CREATE_TASK: "✅ إنشاء مهمة", UPDATE_TASK: "✏️ تعديل مهمة", DELETE_TASK: "🗑️ حذف مهمة",
  UPDATE_ROLE: "👤 تغيير دور مستخدم", UPDATE_PERMISSION: "🔐 تعديل صلاحية",
  LOGIN: "🔓 تسجيل دخول", LOGOUT: "🔒 تسجيل خروج",
};

export default function Dashboard() {
  const { t, i18n } = useTranslation();
  const [data, setData] = useState({
    clients: [], cases: [], sessions: [], money: [], activities: [], files: [], tasks: [], users: []
  });
  const [loaded, setLoaded] = useState({ clients: false, cases: false, sessions: false, money: false, logs: false, files: false, tasks: false, users: false });
  
  const today = useMemo(() => { const d = new Date(); d.setHours(0, 0, 0, 0); return d; }, []);
  const stats = useDashboardStats(data, today);
const isArabic = i18n.language.startsWith("ar");

  useEffect(() => {
    const collectionsConfig = [
      { key: "clients", ref: collection(db, "clients") },
      { key: "cases", ref: collection(db, "cases") },
      { key: "sessions", ref: collection(db, "sessions") },
      { key: "money", ref: collection(db, "money") },
      { key: "logs", ref: query(collection(db, "activity_logs"), orderBy("createdAt", "desc"), limit(10)) },
      { key: "files", ref: collection(db, "caseFiles") },
      { key: "tasks", ref: collection(db, "tasks") },
      { key: "users", ref: collection(db, "users") },
    ];
    const unsubFns = collectionsConfig.map(({ key, ref }) => 
      onSnapshot(ref, (s) => {
        const formattedData = key === "money" ? s.docs.map(d => d.data()) : s.docs.map(d => ({id: d.id, ...d.data()}));
        setData(prev => ({ ...prev, [key === "logs" ? "activities" : key]: formattedData }));
        setLoaded(prev => ({ ...prev, [key]: true }));
      })
    );
    return () => unsubFns.forEach((unsub) => { if (typeof unsub === "function") unsub(); });
  }, []);

  const dashboardCards = useMemo(() => [
    { title: "العملاء", val: stats.clientsCount, color: "text-indigo-600", icon: "👨‍💼" },
    { title: "إجمالي القضايا", val: stats.casesCount, color: "text-purple-600", icon: "⚖️" },
    { title: "القضايا المفتوحة", val: stats.openCases, color: "text-orange-600", icon: "📂" },
    { title: "القضايا المغلقة", val: stats.closedCases, color: "text-gray-600", icon: "✅" },
    { title: "جلسات اليوم", val: stats.todaySessions, color: "text-blue-600", icon: "📅" },
    { title: "المستخدمون", val: stats.usersCount, color: "text-cyan-600", icon: "👥" },
    { title: "الملفات", val: stats.filesCount, color: "text-teal-600", icon: "📁" },
  ], [stats]);

 const sessionStatusData = useMemo(() => {
  let upcoming = 0;
  let completed = 0;
  let postponed = 0;

  for (const s of data.sessions) {
    switch (s.status) {
      case "قادمة":
        upcoming++;
        break;

      case "تمت":
        completed++;
        break;

      case "مؤجلة":
        postponed++;
        break;

      default:
        break;
    }
  }

  return [
    {
      name: "قادمة",
      عدد: upcoming,
      fill: "#10b981",
    },
    {
      name: "تمت",
      عدد: completed,
      fill: "#3b82f6",
    },
    {
      name: "مؤجلة",
      عدد: postponed,
      fill: "#f59e0b",
    },
  ];
}, [data.sessions]);
  if (!Object.values(loaded).every(v => v)) return <div className="p-10 text-center dark:text-white">🔄 {t("loading")}...</div>;

  return (
    <div className="p-6 space-y-8 bg-gray-50 dark:bg-gray-950 min-h-screen" dir={isArabic ? "rtl" : "ltr"}>
      <h1 className="text-3xl font-bold dark:text-white">📊 {t("dashboard")}</h1>
      <div className="grid grid-cols-1 md:grid-cols-3 lg:grid-cols-7 gap-4">
        {dashboardCards.map((item, idx) => (
          <div key={idx} className="bg-white dark:bg-gray-900 p-6 rounded-2xl shadow hover:shadow-xl hover:-translate-y-1 transition-all duration-300">
            <div className="text-3xl mb-2">{item.icon}</div>
            <h3 className="text-gray-500 text-sm">{item.title}</h3>
            <p className={`text-xl font-bold ${item.color}`}>{item.val}</p>
          </div>
        ))}
      </div>
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-emerald-100 p-6 rounded-2xl">
          <h3 className="font-bold mb-2">💰 إجمالي الإيرادات</h3>
          <p className="text-3xl font-bold">{new Intl.NumberFormat("ar-EG").format(stats.totalIncome)} ج.م</p>
        </div>
        <div className="bg-green-100 p-6 rounded-2xl">
          <h3 className="font-bold mb-2">📈 إيرادات الشهر</h3>
          <p className="text-3xl font-bold">{new Intl.NumberFormat("ar-EG").format(stats.incomeThisMonth)} ج.م</p>
        </div>
        <div className="bg-blue-100 p-6 rounded-2xl">
          <h3 className="font-bold mb-2">⚖️ متوسط الإيراد للقضية</h3>
          <p className="text-3xl font-bold">{new Intl.NumberFormat("ar-EG").format(stats.averageIncomePerCase)} ج.م</p>
        </div>
        <div className="bg-white dark:bg-gray-900 p-6 rounded-2xl shadow">
          <div className="flex justify-between mb-3">
            <h3 className="font-bold dark:text-white">📋 نسبة إنجاز المهام</h3>
            <span className="font-bold text-green-600">{stats.completionRate}%</span>
          </div>
          <div className="w-full bg-gray-200 rounded-full h-4 overflow-hidden">
            <div className="bg-green-500 h-4 transition-all duration-700" style={{ width: `${stats.completionRate}%` }} />
          </div>
          <div className="flex justify-between mt-3 text-sm text-gray-500">
            <span>✅ مكتملة: {stats.completedTasks}</span>
            <span>⏳ مفتوحة: {stats.tasksCount}</span>
          </div>
        </div>
      </div>
      <div className="grid grid-cols-1 lg:grid-cols-4 gap-8">
        {/* حالة الجلسات */}
        <div className="bg-white dark:bg-gray-900 p-6 rounded-2xl shadow h-80">
          <h3 className="font-bold mb-4 dark:text-white">📅 حالة الجلسات</h3>
          <ResponsiveContainer width="100%" height="90%">
            <BarChart data={sessionStatusData}>
              <CartesianGrid strokeDasharray="3 3" />
              <XAxis dataKey="name" />
              <YAxis />
              <Tooltip />
              <Bar dataKey="عدد">
                {sessionStatusData.map((entry, index) => <Cell key={index} fill={entry.fill} />)}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </div>

        {/* حالة القضايا */}
        <div className="bg-white dark:bg-gray-900 p-6 rounded-2xl shadow h-80">
          <h3 className="font-bold mb-4 dark:text-white">⚖️ حالة القضايا</h3>
          <div className="space-y-6 mt-8">
            <div>
              <div className="flex justify-between mb-2"><span>📂 مفتوحة</span><span>{stats.openCases}</span></div>
              <div className="bg-orange-200 h-4 rounded-full">
                <div className="bg-orange-500 h-4 rounded-full" style={{ width: `${stats.casesCount ? (stats.openCases / stats.casesCount) * 100 : 0}%` }} />
              </div>
            </div>
            <div>
              <div className="flex justify-between mb-2"><span>✅ مغلقة</span><span>{stats.closedCases}</span></div>
              <div className="bg-green-200 h-4 rounded-full">
                <div className="bg-green-500 h-4 rounded-full" style={{ width: `${stats.casesCount ? (stats.closedCases / stats.casesCount) * 100 : 0}%` }} />
              </div>
            </div>
          </div>
        </div>

        {/* الجلسات المتأخرة */}
        <div className="bg-red-50 dark:bg-red-900/20 p-6 rounded-2xl shadow h-80 flex flex-col justify-center">
          <h3 className="font-bold text-red-600 text-xl mb-4">🚨 الجلسات المتأخرة</h3>
          <p className="text-6xl font-bold text-red-500">{stats.overdueSessions}</p>
          <p className="text-sm text-gray-500 mt-4">جلسات تحتاج متابعة فورية</p>
        </div>

        {/* آخر النشاطات */}
        <div className="bg-white dark:bg-gray-900 p-6 rounded-2xl shadow h-80 overflow-y-auto">
          <h2 className="text-xl font-bold mb-4 dark:text-white">📜 آخر النشاطات</h2>
          {data.activities.length === 0 ? (
            <div className="text-center text-gray-500 py-10">لا توجد نشاطات</div>
          ) : (
            data.activities.map((item) => (
              <div key={item.id} className="border-b py-3 dark:border-gray-700">
                <p className="font-medium dark:text-white">{actionLabels[item.action] || item.action}</p>
                <p className="text-xs text-gray-400 mt-1">{item.targetName || "-"}</p>
                <div className="flex justify-between text-sm text-gray-500 mt-1">
                  <span>{item.userName || "مستخدم غير معروف"}</span>
                  <span>{item.createdAt?.toDate?.() ? item.createdAt.toDate().toLocaleDateString("ar-EG") : "---"}</span>
                </div>
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
}