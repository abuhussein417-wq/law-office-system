import { useEffect, useState, useMemo } from "react";
import { collection, query, orderBy, limit, onSnapshot } from "firebase/firestore";
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid, Cell } from "recharts";
import { useTranslation } from "react-i18next";
import { db } from "../firebase";
import { useDashboardStats } from "../hooks/useDashboardStats";

const ACTION_LABELS = {
  CREATE_USER: "➕ إنشاء مستخدم", UPDATE_USER: "✏️ تعديل مستخدم", DELETE_USER: "🚫 حذف مستخدم",
  CREATE_CLIENT: "➕ إنشاء عميل", UPDATE_CLIENT: "✏️ تعديل عميل", DELETE_CLIENT: "🗑️ حذف عميل",
  CREATE_CASE: "➕ إنشاء قضية", UPDATE_CASE: "✏️ تعديل قضية", DELETE_CASE: "🗑️ حذف قضية",
  CREATE_SESSION: "📅 إنشاء جلسة", UPDATE_SESSION: "📅 تعديل جلسة", DELETE_SESSION: "🗑️ حذف جلسة",
  CREATE_TASK: "✅ إنشاء مهمة", UPDATE_TASK: "✏️ تعديل مهمة", DELETE_TASK: "🗑️ حذف مهمة",
  UPDATE_ROLE: "👤 تغيير دور مستخدم", UPDATE_PERMISSION: "🔐 تعديل صلاحية", LOGIN: "🔓 تسجيل دخول", LOGOUT: "🔒 تسجيل خروج",
};

const COLLECTIONS_CONFIG = [
  { key: "clients", ref: collection(db, "clients") },
  { key: "cases", ref: collection(db, "cases") },
  { key: "sessions", ref: collection(db, "sessions") },
  { key: "money", ref: collection(db, "money") },
  { key: "logs", ref: query(collection(db, "activity_logs"), orderBy("createdAt", "desc"), limit(10)) },
  { key: "files", ref: collection(db, "caseFiles") },
  { key: "tasks", ref: collection(db, "tasks") },
  { key: "users", ref: collection(db, "users") },
];

export default function Dashboard() {
  const { t, i18n } = useTranslation();
  const [data, setData] = useState({ clients: [], cases: [], sessions: [], money: [], activities: [], files: [], tasks: [], users: [] });
  const [loaded, setLoaded] = useState({ clients: false, cases: false, sessions: false, money: false, logs: false, files: false, tasks: false, users: false });
  const today = useMemo(() => { const d = new Date(); d.setHours(0, 0, 0, 0); return d; }, []);
  const stats = useDashboardStats(data, today);
  const isArabic = i18n.language.startsWith("ar");
  const currencyFormatter = useMemo(() => new Intl.NumberFormat("ar-EG"), []);
  const isLoading = useMemo(() => !Object.values(loaded).every(Boolean), [loaded]);
  
  const todayStr = useMemo(() => today.toISOString().split("T")[0], [today]);

  const tomorrowStr = useMemo(() => {
    const d = new Date(today);
    d.setDate(d.getDate() + 1);
    return d.toISOString().split("T")[0];
  }, [today]);

  const nextWeekDate = useMemo(() => {
    const d = new Date(today);
    d.setDate(d.getDate() + 7);
    return d;
  }, [today]);

  useEffect(() => {
    const unsubFns = COLLECTIONS_CONFIG.map(({ key, ref }) => onSnapshot(ref, (s) => {
      const formattedData = s.docs.map(d => ({ id: d.id, ...d.data() }));
      setData(prev => ({ ...prev, [key === "logs" ? "activities" : key]: formattedData }));
      setLoaded(prev => ({ ...prev, [key]: true }));
    }, (error) => {
      console.error(`Error loading ${key}:`, error);
      setLoaded(prev => ({ ...prev, [key]: true }));
    }));
    return () => unsubFns.forEach((unsub) => { if (typeof unsub === "function") unsub(); });
  }, []);

  const dashboardCards = useMemo(() => [
    { title: t("dashboard.clients", "العملاء"), val: stats.clientsCount, color: "text-indigo-600 dark:text-indigo-400", icon: "👨‍💼" },
    { title: t("dashboard.totalCases", "إجمالي القضايا"), val: stats.casesCount, color: "text-purple-600 dark:text-purple-400", icon: "⚖️" },
    { title: t("dashboard.openCases", "القضايا المفتوحة"), val: stats.openCases, color: "text-orange-600 dark:text-orange-400", icon: "📂" },
    { title: t("dashboard.closedCases", "القضايا المغلقة"), val: stats.closedCases, color: "text-gray-600 dark:text-gray-400", icon: "✅" },
    { title: t("todaySessions", "جلسات اليوم"), val: stats.todaySessions, color: "text-blue-600 dark:text-blue-400", icon: "📅" },
    { title: t("dashboard.users", "المستخدمون"), val: stats.usersCount, color: "text-cyan-600 dark:text-cyan-400", icon: "👥" },
    { title: t("dashboard.files", "الملفات"), val: stats.filesCount, color: "text-teal-600 dark:text-teal-400", icon: "📁" },
  ], [stats, t]);

  const sessionStatusData = useMemo(() => {
    const counts = Object.create(null);
    counts.upcoming = 0; counts.completed = 0; counts.postponed = 0;
    for (const s of data.sessions) {
      if (s.status === "قادمة") counts.upcoming++;
      else if (s.status === "تمت") counts.completed++;
      else if (s.status === "مؤجلة") counts.postponed++;
    }
    return [{ name: t("upcoming", "قادمة"), عدد: counts.upcoming, fill: "#10b981" }, { name: t("completed", "تمت"), عدد: counts.completed, fill: "#3b82f6" }, { name: t("postponed", "مؤجلة"), عدد: counts.postponed, fill: "#f59e0b" }];
  }, [data.sessions, t]);

  const todaySessionsList = useMemo(() => {
    return data.sessions
      .filter((s) => s.date === todayStr)
      .sort((a, b) => (a.time || "").localeCompare(b.time || ""));
  }, [data.sessions, todayStr]);

  const tomorrowSessionsList = useMemo(() => {
    return data.sessions
      .filter((s) => s.date === tomorrowStr)
      .sort((a, b) => (a.time || "").localeCompare(b.time || ""));
  }, [data.sessions, tomorrowStr]);

  const weeklySessionsList = useMemo(() => {
    return data.sessions
      .filter((s) => {
        if (!s.date) return false;
        const sessionDate = new Date(s.date);
        sessionDate.setHours(0, 0, 0, 0);
        return sessionDate >= today && sessionDate <= nextWeekDate;
      })
      .sort((a, b) => {
        const dateCompare = (a.date || "").localeCompare(b.date || "");
        if (dateCompare !== 0) return dateCompare;
        return (a.time || "").localeCompare(b.time || "");
      });
  }, [data.sessions, today, nextWeekDate]);

  const overdueTasksList = useMemo(() => {
    return data.tasks.filter((task) => {
      if (!task.date) return false;
      return (
        task.date < todayStr &&
        task.status !== "completed" &&
        task.status !== "مكتملة"
      );
    });
  }, [data.tasks, todayStr]);

  const weeklyTasksList = useMemo(() => {
    return data.tasks.filter((task) => {
      if (!task.date) return false;
      const taskDate = new Date(task.date);
      taskDate.setHours(0, 0, 0, 0);
      return (
        taskDate >= today &&
        taskDate <= nextWeekDate &&
        task.status !== "completed" &&
        task.status !== "مكتملة"
      );
    });
  }, [data.tasks, today, nextWeekDate]);

  if (isLoading) return <div className="p-10 text-center dark:text-white">🔄 {t("loading", "جاري التحميل...")}</div>;

  return (
    <div className="max-w-[1700px] mx-auto px-6 py-8 lg:px-10 lg:py-10 space-y-10 bg-gray-50 dark:bg-gray-950 min-h-screen transition-colors duration-300" dir={isArabic ? "rtl" : "ltr"}>
     
      {/* Cards Section */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
        {dashboardCards.map((item, idx) => (
          <div
            key={idx}
            className="
              bg-white dark:bg-gray-900
              p-6
              rounded-3xl
              border border-gray-100 dark:border-gray-800
              shadow-md hover:shadow-xl
              hover:-translate-y-1.5
              transition-all
              duration-300
              flex flex-col justify-between
              min-h-[160px]
            "
          >
            <div className="text-4xl mb-4">
              {item.icon}
            </div>

            <div>
              <h3 className="text-sm font-medium text-gray-500 dark:text-gray-400 tracking-wide">
                {item.title}
              </h3>

              <p className={`text-4xl font-bold mt-1.5 ${item.color}`}>
                {item.val}
              </p>
            </div>
          </div>
        ))}
      </div>

      {/* Daily Legal Brief Section */}
      <div className="bg-white dark:bg-gray-900 p-6 sm:p-8 rounded-3xl shadow-md border border-gray-100 dark:border-gray-800">
        <h2 className="text-2xl font-extrabold mb-6 dark:text-white flex items-center gap-2">
          <span>⚖️</span> {t("dashboard.dailyLegalBrief", "الملخص القانوني اليومي")}
        </h2>

        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-5 gap-8">

          {/* جلسات اليوم */}
          <div className="border border-gray-200 dark:border-gray-800 bg-gray-50/50 dark:bg-gray-950/50 rounded-3xl p-6 shadow-sm hover:shadow-md transition-all duration-300 flex flex-col justify-between min-h-[360px]">
            <div>
              <h3 className="font-bold text-blue-600 dark:text-blue-400 mb-5 flex items-center justify-between text-base">
                <span>📅 {t("dashboard.todaySessions", "جلسات اليوم")}</span>
                <span className="bg-blue-100 dark:bg-blue-900/40 text-blue-700 dark:text-blue-300 text-xs px-2.5 py-1 rounded-full">{todaySessionsList.length}</span>
              </h3>

              {todaySessionsList.length === 0 ? (
                <p className="text-gray-500 text-sm py-8 text-center">{t("dashboard.noSessionsToday", "لا توجد جلسات اليوم")}</p>
              ) : (
                <div className="space-y-4 max-h-[260px] overflow-y-auto scrollbar-thin scrollbar-thumb-gray-300 dark:scrollbar-thumb-gray-700 pr-1">
                  {todaySessionsList.slice(0, 5).map((session) => (
                    <div key={session.id} className="border-b border-gray-200 dark:border-gray-800 pb-4 text-sm space-y-1 last:border-0">
                      <p className="font-semibold text-gray-800 dark:text-gray-200">🕒 {session.time || "--:--"}</p>
                      <p className="text-gray-600 dark:text-gray-400">⚖️ {session.caseNumber}</p>
                      <p className="text-gray-500 text-xs">{session.clientName}</p>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>

          {/* جلسات الغد */}
          <div className="border border-gray-200 dark:border-gray-800 bg-gray-50/50 dark:bg-gray-950/50 rounded-3xl p-6 shadow-sm hover:shadow-md transition-all duration-300 flex flex-col justify-between min-h-[360px]">
            <div>
              <h3 className="font-bold text-green-600 dark:text-green-400 mb-5 flex items-center justify-between text-base">
                <span>📅 {t("dashboard.tomorrowSessions", "جلسات الغد")}</span>
                <span className="bg-green-100 dark:bg-green-900/40 text-green-700 dark:text-green-300 text-xs px-2.5 py-1 rounded-full">{tomorrowSessionsList.length}</span>
              </h3>

              {tomorrowSessionsList.length === 0 ? (
                <p className="text-gray-500 text-sm py-8 text-center">{t("dashboard.noSessionsTomorrow", "لا توجد جلسات غداً")}</p>
              ) : (
                <div className="space-y-4 max-h-[260px] overflow-y-auto scrollbar-thin scrollbar-thumb-gray-300 dark:scrollbar-thumb-gray-700 pr-1">
                  {tomorrowSessionsList.slice(0, 5).map((session) => (
                    <div key={session.id} className="border-b border-gray-200 dark:border-gray-800 pb-4 text-sm space-y-1 last:border-0">
                      <p className="font-semibold text-gray-800 dark:text-gray-200">🕒 {session.time || "--:--"}</p>
                      <p className="text-gray-600 dark:text-gray-400">⚖️ {session.caseNumber}</p>
                      <p className="text-gray-500 text-xs">{session.clientName}</p>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>

          {/* جلسات الأسبوع */}
          <div className="border border-gray-200 dark:border-gray-800 bg-gray-50/50 dark:bg-gray-950/50 rounded-3xl p-6 shadow-sm hover:shadow-md transition-all duration-300 flex flex-col justify-between min-h-[360px]">
            <div>
              <h3 className="font-bold text-purple-600 dark:text-purple-400 mb-5 flex items-center justify-between text-base">
                <span>📆 {t("dashboard.weeklySessions", "جلسات الأسبوع")}</span>
                <span className="bg-purple-100 dark:bg-purple-900/40 text-purple-700 dark:text-purple-300 text-xs px-2.5 py-1 rounded-full">{weeklySessionsList.length}</span>
              </h3>

              {weeklySessionsList.length === 0 ? (
                <p className="text-gray-500 text-sm py-8 text-center">{t("dashboard.noSessionsWeekly", "لا توجد جلسات هذا الأسبوع")}</p>
              ) : (
                <div className="space-y-4 max-h-[260px] overflow-y-auto scrollbar-thin scrollbar-thumb-gray-300 dark:scrollbar-thumb-gray-700 pr-1">
                  {weeklySessionsList.slice(0, 5).map((session) => (
                    <div key={session.id} className="border-b border-gray-200 dark:border-gray-800 pb-4 text-sm space-y-1 last:border-0">
                      <p className="text-xs font-medium text-purple-500">{session.date}</p>
                      <p className="font-semibold text-gray-800 dark:text-gray-200">⚖️ {session.caseNumber}</p>
                      <p className="text-gray-600 dark:text-gray-400 text-xs">{session.clientName}</p>
                      <p className="text-gray-500 text-xs">🕒 {session.time || "--:--"}</p>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>

          {/* المهام المتأخرة */}
          <div className="border border-gray-200 dark:border-gray-800 bg-gray-50/50 dark:bg-gray-950/50 rounded-3xl p-6 shadow-sm hover:shadow-md transition-all duration-300 flex flex-col justify-between min-h-[360px]">
            <div>
              <h3 className="font-bold text-red-600 dark:text-red-400 mb-5 flex items-center justify-between text-base">
                <span>🚨 {t("dashboard.overdueTasks", "مهام متأخرة")}</span>
                <span className="bg-red-100 dark:bg-red-900/40 text-red-700 dark:text-red-300 text-xs px-2.5 py-1 rounded-full">{overdueTasksList.length}</span>
              </h3>

              {overdueTasksList.length === 0 ? (
                <p className="text-gray-500 text-sm py-8 text-center">{t("dashboard.noOverdueTasks", "لا توجد مهام متأخرة")}</p>
              ) : (
                <div className="space-y-4 max-h-[260px] overflow-y-auto scrollbar-thin scrollbar-thumb-gray-300 dark:scrollbar-thumb-gray-700 pr-1">
                  {overdueTasksList.slice(0, 5).map((task) => (
                    <div key={task.id} className="border-b border-gray-200 dark:border-gray-800 pb-4 text-sm space-y-1 last:border-0">
                      <p className="font-semibold text-gray-800 dark:text-gray-200">{task.title}</p>
                      <p className="text-gray-600 dark:text-gray-400 text-xs">{task.employee}</p>
                      <p className="text-gray-500 text-xs">{task.date}</p>
                      <p className="text-xs font-medium text-red-500">🔥 {task.priority}</p>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>

          {/* مهام الأسبوع */}
          <div className="border border-gray-200 dark:border-gray-800 bg-gray-50/50 dark:bg-gray-950/50 rounded-3xl p-6 shadow-sm hover:shadow-md transition-all duration-300 flex flex-col justify-between min-h-[360px]">
            <div>
              <h3 className="font-bold text-orange-600 dark:text-orange-400 mb-5 flex items-center justify-between text-base">
                <span>📝 {t("dashboard.weeklyTasks", "مهام الأسبوع")}</span>
                <span className="bg-orange-100 dark:bg-orange-900/40 text-orange-700 dark:text-orange-300 text-xs px-2.5 py-1 rounded-full">{weeklyTasksList.length}</span>
              </h3>

              {weeklyTasksList.length === 0 ? (
                <p className="text-gray-500 text-sm py-8 text-center">{t("dashboard.noWeeklyTasks", "لا توجد مهام هذا الأسبوع")}</p>
              ) : (
                <div className="space-y-4 max-h-[260px] overflow-y-auto scrollbar-thin scrollbar-thumb-gray-300 dark:scrollbar-thumb-gray-700 pr-1">
                  {weeklyTasksList.slice(0, 5).map((task) => (
                    <div key={task.id} className="border-b border-gray-200 dark:border-gray-800 pb-4 text-sm space-y-1 last:border-0">
                      <p className="font-semibold text-gray-800 dark:text-gray-200">{task.title}</p>
                      <p className="text-gray-600 dark:text-gray-400 text-xs">{task.employee}</p>
                      <p className="text-gray-500 text-xs">{task.date}</p>
                      <p className="text-xs font-medium text-orange-500">🔥 {task.priority}</p>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>

        </div>
      </div>

      {/* Financial & Metrics Section */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 items-stretch gap-8">
        <div className="bg-emerald-50 dark:bg-emerald-950/30 border border-emerald-100 dark:border-emerald-900/50 p-6 rounded-3xl shadow-sm hover:shadow-lg hover:-translate-y-1 transition-all duration-300 flex flex-col justify-between h-full">
          <h3 className="font-bold text-emerald-800 dark:text-emerald-300 mb-3 text-base">💰 {t("dashboard.totalIncome", "إجمالي الإيرادات")}</h3>
          <p className="text-3xl font-extrabold text-emerald-900 dark:text-emerald-100">{currencyFormatter.format(stats.totalIncome)} ج.م</p>
        </div>

        <div className="bg-green-50 dark:bg-green-950/30 border border-green-100 dark:border-green-900/50 p-6 rounded-3xl shadow-sm hover:shadow-lg hover:-translate-y-1 transition-all duration-300 flex flex-col justify-between h-full">
          <h3 className="font-bold text-green-800 dark:text-green-300 mb-3 text-base">📈 {t("dashboard.monthlyIncome", "إيرادات الشهر")}</h3>
          <p className="text-3xl font-extrabold text-green-900 dark:text-green-100">{currencyFormatter.format(stats.incomeThisMonth)} ج.م</p>
        </div>

        <div className="bg-blue-50 dark:bg-blue-950/30 border border-blue-100 dark:border-blue-900/50 p-6 rounded-3xl shadow-sm hover:shadow-lg hover:-translate-y-1 transition-all duration-300 flex flex-col justify-between h-full">
          <h3 className="font-bold text-blue-800 dark:text-blue-300 mb-3 text-base">⚖️ {t("dashboard.avgIncomePerCase", "متوسط الإيراد للقضية")}</h3>
          <p className="text-3xl font-extrabold text-blue-900 dark:text-blue-100">{currencyFormatter.format(stats.averageIncomePerCase)} ج.م</p>
        </div>

        <div className="bg-white dark:bg-gray-900 p-6 rounded-3xl shadow-md border border-gray-100 dark:border-gray-800 hover:shadow-lg hover:-translate-y-1 transition-all duration-300 flex flex-col justify-between h-full">
          <div>
            <div className="flex justify-between items-center mb-4">
              <h3 className="font-bold dark:text-white text-base">📋 {t("dashboard.taskCompletionRate", "نسبة إنجاز المهام")}</h3>
              <span className="font-extrabold text-green-600 bg-green-50 dark:bg-green-950/50 px-2.5 py-1 rounded-full text-sm">{stats.completionRate}%</span>
            </div>
            <div className="w-full bg-gray-100 dark:bg-gray-800 rounded-full h-3.5 overflow-hidden">
              <div className="bg-green-500 h-3.5 rounded-full transition-all duration-700" style={{ width: `${stats.completionRate}%` }} />
            </div>
          </div>
          <div className="flex justify-between mt-4 text-xs font-medium text-gray-500 dark:text-gray-400">
            <span>✅ {t("dashboard.completedTasks", "مكتملة")}: {stats.completedTasks}</span>
            <span>⏳ {t("dashboard.openTasks", "مفتوحة")}: {stats.openTasks}</span>
          </div>
        </div>
      </div>

      {/* Charts and Details Section (3 elements in the row: Session Status, Case Status, Overdue Sessions) */}
      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-8 items-stretch">
        
        {/* 1. Session Status Chart (Expanded on the Right) */}
        <div className="bg-white dark:bg-gray-900 p-7 rounded-3xl shadow-md hover:shadow-lg hover:-translate-y-1 transition-all duration-300 border border-gray-100 dark:border-gray-800 flex flex-col justify-between h-[480px] xl:col-span-2">
          <h3 className="font-bold mb-4 dark:text-white text-lg">📅 {t("dashboard.sessionStatus", "حالة الجلسات")}</h3>
          <div className="flex-1 w-full pt-2">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart
                data={sessionStatusData}
                margin={{ top: 10, right: 30, left: 10, bottom: 5 }}
              >
                <CartesianGrid strokeDasharray="3 3" opacity={0.15} horizontal={true} vertical={false} />
                <XAxis dataKey="name" tick={{ fontSize: 13 }} />
                <YAxis tick={{ fontSize: 13 }} domain={[0, 'auto']} />
                <Tooltip
                  contentStyle={{
                    borderRadius: 12,
                    border: "1px solid #e5e7eb",
                    background: "#fff",
                    boxShadow: "0 10px 25px rgba(0,0,0,.1)",
                  }}
                />
                <Bar
                  dataKey="عدد"
                  radius={[12, 12, 0, 0]}
                  maxBarSize={85}
                  isAnimationActive
                  animationDuration={1200}
                  animationEasing="ease-out"
                >
                  {sessionStatusData.map((entry, index) => (
                    <Cell key={index} fill={entry.fill} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* 2. Case Status Breakdown */}
        <div className="bg-white dark:bg-gray-900 p-7 rounded-3xl shadow-md hover:shadow-lg hover:-translate-y-1 transition-all duration-300 border border-gray-100 dark:border-gray-800 flex flex-col justify-between h-[480px] xl:col-span-1">
          <h3 className="font-bold mb-4 dark:text-white text-lg">⚖️ {t("dashboard.caseStatus", "حالة القضايا")}</h3>
          <div className="space-y-6 my-auto">
            <div className="space-y-2">
              <div className="flex justify-between text-sm font-medium dark:text-gray-300">
                <span>📂 {t("dashboard.openCases", "مفتوحة")}</span>
                <span className="font-bold">{stats.openCases}</span>
              </div>
              <div className="bg-orange-100 dark:bg-orange-950/50 h-3.5 rounded-full overflow-hidden">
                <div className="bg-orange-500 h-3.5 rounded-full transition-all duration-500" style={{ width: `${stats.casesCount ? (stats.openCases / stats.casesCount) * 100 : 0}%` }} />
              </div>
            </div>

            <div className="space-y-2">
              <div className="flex justify-between text-sm font-medium dark:text-gray-300">
                <span>✅ {t("dashboard.closedCases", "مغلقة")}</span>
                <span className="font-bold">{stats.closedCases}</span>
              </div>
              <div className="bg-green-100 dark:bg-green-950/50 h-3.5 rounded-full overflow-hidden">
                <div className="bg-green-500 h-3.5 rounded-full transition-all duration-500" style={{ width: `${stats.casesCount ? (stats.closedCases / stats.casesCount) * 100 : 0}%` }} />
              </div>
            </div>
          </div>
        </div>

        {/* 3. Overdue Sessions Alert */}
        <div className="bg-red-50/70 dark:bg-red-950/20 border border-red-100 dark:border-red-900/40 p-7 rounded-3xl shadow-md hover:shadow-lg hover:-translate-y-1 transition-all duration-300 h-[480px] flex flex-col justify-center text-center xl:col-span-1">
          <h3 className="font-bold text-red-600 dark:text-red-400 text-xl mb-3">🚨 {t("dashboard.overdueSessions", "الجلسات المتأخرة")}</h3>
          <p className="text-6xl font-extrabold text-red-500 my-4">{stats.overdueSessions}</p>
          <p className="text-sm text-gray-500 dark:text-gray-400">{t("dashboard.overdueSessionsDesc", "جلسات تحتاج متابعة فورية")}</p>
        </div>

      </div>

      {/* Recent Activities Log (Placed at the bottom as full width row) */}
      <div className="bg-white dark:bg-gray-900 p-7 rounded-3xl shadow-md hover:shadow-lg transition-all duration-300 border border-gray-100 dark:border-gray-800">
        <h2 className="text-xl font-bold mb-4 dark:text-white">📜 {t("dashboard.recentActivities", "آخر النشاطات")}</h2>
        <div className="max-h-[300px] overflow-y-auto scrollbar-thin scrollbar-thumb-gray-300 dark:scrollbar-thumb-gray-700 space-y-4 pr-1">
          {data.activities.length === 0 ? (
            <div className="text-center text-gray-500 py-8">{t("dashboard.noActivities", "لا توجد نشاطات")}</div>
          ) : (
            data.activities.map((item) => (
              <div key={item.id} className="border-b border-gray-100 dark:border-gray-800 pb-4 last:border-0">
                <p className="font-medium text-sm dark:text-gray-200">{ACTION_LABELS[item.action] || item.action}</p>
                <p className="text-xs text-gray-400 mt-0.5">{item.targetName || "-"}</p>
                <div className="flex justify-between text-xs text-gray-500 mt-1.5">
                  <span>{item.userName || t("dashboard.unknownUser", "مستخدم غير معروف")}</span>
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