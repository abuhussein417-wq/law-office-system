import { useEffect, useState, useMemo } from "react";
import { collection, onSnapshot } from "firebase/firestore";
import { db, auth } from "../firebase";
import { logActivity } from "../utils/logActivity";
import { useAuth } from "../context/AuthContext";
import {
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  LabelList
} from "recharts";
import { useTranslation } from "react-i18next";
import i18n from "../i18n";

export default function DashboardAnalytics() {
  const { t } = useTranslation();
  const { user } = useAuth();
  
  // تجميع الحالات في كائن واحد لتسهيل الإدارة
  const [data, setData] = useState({
    tasks: [],
    clients: [],
    cases: [],
    sessions: [],
    money: [],
    logs: []
  });
  
  const [loading, setLoading] = useState(true);

  // استخدام onSnapshot لجلب وتحديث كل الـ Collections بشكل حيوي وفوري
  useEffect(() => {
    if (!user?.uid) return;

    const collections = [
      "tasks",
      "clients",
      "cases",
      "sessions",
      "money",
      "activity_logs",
    ];
    const unsubs = [];

    collections.forEach((colName) => {
     const stateKey =
  colName === "activity_logs"
    ? "logs"
    : colName;

const unsub = onSnapshot(
  collection(db, colName),
  (snapshot) => {
    setData((prev) => ({
      ...prev,
      [stateKey]: snapshot.docs.map((doc) => ({
        id: doc.id,
        ...doc.data(),
      })),
    }));
  },
  (error) =>
    console.error(
      `Error fetching ${colName}:`,
      error
    )
);
      unsubs.push(unsub);
    });

    // إخفاء التحميل بعد ثانية لضمان بدء تدفق البيانات
    const timeout = setTimeout(() => setLoading(false), 1000);

    return () => {
      unsubs.forEach((unsub) => unsub());
      clearTimeout(timeout);
    };
  }, [user]);

  useEffect(() => {
    if (user?.uid) {
      logActivity({
        action: "VIEW_DASHBOARD_ANALYTICS",
        user: auth.currentUser,
        entityType: "DASHBOARD",
        targetName: "Analytics Dashboard",
      });
    }
  }, [user]);

  // معالجة البيانات وتحويلها إلى إحصائيات
  const stats = useMemo(() => {
    const { tasks, clients, cases, sessions, money, logs } = data;

    // إحصائيات المهام
    let completedTasks = 0, inProgressTasks = 0, delayedTasks = 0;
    tasks.forEach((task) => {
      if (task.status === "completed" || task.status === "مكتملة") completedTasks++;
      else if (task.status === "inProgress" || task.status === "قيد التنفيذ") inProgressTasks++;
      else if (task.status === "late" || task.status === "متأخرة") delayedTasks++;
    });
    const taskCompletionRate = tasks.length > 0 ? Math.round((completedTasks / tasks.length) * 100) : 0;

    // إحصائيات القضايا
    let openCases = 0, closedCases = 0;
    cases.forEach((c) => {
      if (c.status === "مفتوحة" || c.status === "open") openCases++;
      else if (c.status === "مغلقة" || c.status === "closed") closedCases++;
    });

    // الإحصائيات المالية
    const totalIncome = money
      .filter((m) => m.type === "income" || m.type === "إيراد")
      .reduce((acc, curr) => acc + Number(curr.amount || 0), 0);
      
    const totalExpenses = money
      .filter((m) => m.type === "expense" || m.type === "مصروف")
      .reduce((acc, curr) => acc + Number(curr.amount || 0), 0);
      
    const netProfit = totalIncome - totalExpenses;

    const today = new Date();
    const upcomingSessions = sessions.filter(
      (s) =>
        s.date && new Date(s.date) >= today
    ).length;

    return {
      totalTasks: tasks.length, completedTasks, inProgressTasks, delayedTasks, taskCompletionRate,
      totalClients: clients.length,
      totalCases: cases.length, openCases, closedCases,
      totalSessions: sessions.length,
      totalIncome, totalExpenses, netProfit,
      totalLogs: logs?.length || 0,
      upcomingSessions
    };
  }, [data]);

  // تجهيز بيانات الرسوم البيانية
  const taskPieData = [
    { name: t("completed", "مكتملة"), value: stats.completedTasks },
    { name: t("inProgress", "قيد التنفيذ"), value: stats.inProgressTasks },
    { name: t("late", "متأخرة"), value: stats.delayedTasks },
  ];

  const casePieData = [
    { name: t("openCases", "قضايا مفتوحة"), value: stats.openCases },
    { name: t("closedCases", "قضايا مغلقة"), value: stats.closedCases },
  ];

  const financialBarData = [
    { 
      name: t("financials", "المالية"), 
      [t("income", "إيرادات")]: stats.totalIncome, 
      [t("expenses", "مصروفات")]: stats.totalExpenses, 
      [t("netProfit", "صافي الربح")]: stats.netProfit 
    },
  ];

  // لوحة الألوان
  const COLORS = {
    success: "#22c55e",
    warning: "#f59e0b",
    danger: "#ef4444",
    info: "#3b82f6",
    purple: "#8b5cf6",
    teal: "#14b8a6"
  };

  if (loading) {
    return <div className="p-10 text-center text-xl font-bold dark:text-white">🔄 جاري تهيئة تحليلات المكتب المتقدمة...</div>;
  }

  return (
    <div className="p-4 md:p-8 bg-gray-50 dark:bg-gray-950 min-h-screen" dir="rtl">
      <h1 className="text-3xl md:text-4xl font-bold mb-8 text-gray-800 dark:text-white flex items-center gap-3">
        📊 {t("advancedAnalytics", "لوحة القيادة والتحليلات")}
      </h1>

      {/* الكروت الإحصائية العلوية (النظرة العامة) */}
      <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-4 mb-8">
        <div className="bg-white dark:bg-gray-900 p-4 rounded-2xl shadow-sm border border-gray-100 dark:border-gray-800">
          <h3 className="text-sm text-gray-500 dark:text-gray-400 mb-1">👨‍💼 إجمالي العملاء</h3>
          <h2 className="text-2xl font-bold text-gray-800 dark:text-white">{stats.totalClients}</h2>
        </div>
        <div className="bg-white dark:bg-gray-900 p-4 rounded-2xl shadow-sm border border-gray-100 dark:border-gray-800">
          <h3 className="text-sm text-gray-500 dark:text-gray-400 mb-1">⚖️ إجمالي القضايا</h3>
          <h2 className="text-2xl font-bold text-gray-800 dark:text-white">{stats.totalCases}</h2>
        </div>
        <div className="bg-white dark:bg-gray-900 p-4 rounded-2xl shadow-sm border border-gray-100 dark:border-gray-800">
          <h3 className="text-sm text-gray-500 dark:text-gray-400 mb-1">📅 الجلسات المجدولة</h3>
          <h2 className="text-2xl font-bold text-gray-800 dark:text-white">{stats.totalSessions}</h2>
        </div>
        <div className="bg-white dark:bg-gray-900 p-4 rounded-2xl shadow-sm border border-gray-100 dark:border-gray-800">
          <h3 className="text-sm text-gray-500 dark:text-gray-400 mb-1">📜 السجلات</h3>
          <h2 className="text-2xl font-bold text-gray-800 dark:text-white">{stats.totalLogs}</h2>
        </div>
        <div className="bg-green-50 dark:bg-green-900/20 p-4 rounded-2xl shadow-sm border border-green-100 dark:border-green-900">
          <h3 className="text-sm text-green-600 dark:text-green-400 mb-1">💰 الإيرادات</h3>
          <h2 className="text-2xl font-bold text-green-700 dark:text-green-300">{stats.totalIncome.toLocaleString()}</h2>
        </div>
        <div className="bg-red-50 dark:bg-red-900/20 p-4 rounded-2xl shadow-sm border border-red-100 dark:border-red-900">
          <h3 className="text-sm text-red-600 dark:text-red-400 mb-1">💸 المصروفات</h3>
          <h2 className="text-2xl font-bold text-red-700 dark:text-red-300">{stats.totalExpenses.toLocaleString()}</h2>
        </div>
        <div className={`${stats.netProfit >= 0 ? 'bg-blue-50 dark:bg-blue-900/20 border-blue-100 dark:border-blue-900 text-blue-700 dark:text-blue-300' : 'bg-orange-50 dark:bg-orange-900/20 border-orange-100 dark:border-orange-900 text-orange-700 dark:text-orange-300'} p-4 rounded-2xl shadow-sm border`}>
          <h3 className="text-sm opacity-80 mb-1">📊 صافي الربح</h3>
          <h2 className="text-2xl font-bold">{stats.netProfit.toLocaleString()}</h2>
        </div>
      </div>

      {/* مؤشر إنجاز المهام */}
      <div className="bg-white dark:bg-gray-900 p-6 rounded-3xl shadow-sm border border-gray-100 dark:border-gray-800 mb-8">
        <div className="flex justify-between items-end mb-4">
          <h2 className="text-xl font-bold text-gray-800 dark:text-white">{t("taskCompletionRate", "معدل إنجاز المهام المكتبية")}</h2>
          <span className="text-2xl font-bold text-green-500">{stats.taskCompletionRate}%</span>
        </div>
        <div className="w-full bg-gray-100 dark:bg-gray-800 rounded-full h-4 overflow-hidden">
          <div
            className="bg-gradient-to-r from-green-400 to-green-500 h-4 transition-all duration-1000 ease-out"
            style={{ width: `${stats.taskCompletionRate}%` }}
          />
        </div>
        <div className="flex gap-6 mt-4 text-sm">
          <span className="text-green-600 dark:text-green-400">● مكتملة: {stats.completedTasks}</span>
          <span className="text-blue-600 dark:text-blue-400">● قيد التنفيذ: {stats.inProgressTasks}</span>
          <span className="text-red-600 dark:text-red-400">● متأخرة: {stats.delayedTasks}</span>
        </div>
      </div>

      {/* الرسوم البيانية المتقدمة */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        
        {/* الأداء المالي */}
        <div
  className="
    lg:col-span-2
    bg-white dark:bg-gray-900
    p-6
    rounded-3xl
    border border-gray-200 dark:border-gray-800
    shadow-lg
    hover:shadow-xl
    transition-all
    duration-300
  "
>
          <div className="flex items-center gap-3 mb-6">
    <span className="text-4xl">📈</span>

    <div>
        <h2 className="text-2xl font-bold text-gray-800 dark:text-white">
            الأداء المالي
        </h2>

        <p className="text-sm text-gray-500">
            الإيرادات والمصروفات وصافي الربح
        </p>
    </div>
</div>
          <ResponsiveContainer width="100%" height={350}>
  <BarChart
    data={financialBarData}
    margin={{
      top: 35,
      right: 30,
      left: 25,
      bottom: 15,
    }}
  >
    <CartesianGrid
      strokeDasharray="3 3"
      opacity={0.2}
    />

    <XAxis
      dataKey="name"
      tick={{ fontSize: 14 }}
    />

    <YAxis
      width={70}
      tickFormatter={(value) =>
        Number(value).toLocaleString()
      }
    />

    <Tooltip
      formatter={(value) =>
        Number(value).toLocaleString()
      }
      contentStyle={{
  borderRadius: 16,
  border: "1px solid #e5e7eb",
  background: "#fff",
  boxShadow: "0 10px 25px rgba(0,0,0,.12)",
}}
    />

  <Legend
  verticalAlign="bottom"
  wrapperStyle={{
    paddingTop: 20,
  }}
/>

    <Bar
      dataKey={t("income", "إيرادات")}
      fill={COLORS.success}
      radius={[8, 8, 0, 0]}
      maxBarSize={60}
      isAnimationActive
animationDuration={1200}
animationEasing="ease-out"
    >
      <LabelList
        dataKey={t("income", "إيرادات")}
        position="top"
        formatter={(v) =>
          Number(v).toLocaleString()
        }
      />
    </Bar>

    <Bar
      dataKey={t("expenses", "مصروفات")}
      fill={COLORS.danger}
      radius={[8, 8, 0, 0]}
      maxBarSize={60}
    >
      <LabelList
        dataKey={t("expenses", "مصروفات")}
        position="top"
        formatter={(v) =>
          Number(v).toLocaleString()
        }
      />
    </Bar>

    <Bar
      dataKey={t("netProfit", "صافي الربح")}
      fill={COLORS.info}
      radius={[8, 8, 0, 0]}
      maxBarSize={60}
    >
      <LabelList
        dataKey={t("netProfit", "صافي الربح")}
        position="top"
        formatter={(v) =>
          Number(v).toLocaleString()
        }
      />
    </Bar>

  </BarChart>
</ResponsiveContainer>
        </div>

        {/* توزيع القضايا */}
        <div
  className="
    bg-white dark:bg-gray-900
    p-6
    rounded-3xl
    border border-gray-200 dark:border-gray-800
    shadow-lg
    hover:shadow-xl
    transition-all
    duration-300
  "
>
          <div className="flex items-center gap-3 mb-6">
  <div className="text-4xl">⚖️</div>

  <div>
    <h2 className="text-2xl font-bold text-gray-800 dark:text-white">
      حالة القضايا
    </h2>

    <p className="text-sm text-gray-500 dark:text-gray-400">
      توزيع القضايا المفتوحة والمغلقة
    </p>
  </div>
</div>
          <ResponsiveContainer width="100%" height={350}>
            <PieChart>
              <Pie
                data={casePieData}
                dataKey="value"
                innerRadius={75}
outerRadius={110}
paddingAngle={4}
               label={({ name, percent }) =>
  `${name} ${(percent * 100).toFixed(0)}%`
}
labelLine={false}
isAnimationActive
animationDuration={1200}
              >
                <Cell fill={COLORS.teal} />
                <Cell fill={COLORS.purple} />
              </Pie>
              <Tooltip
  formatter={(value) => [`${value} قضية`, "العدد"]}
  contentStyle={{
    borderRadius: 16,
    border: "1px solid #e5e7eb",
    background: "#fff",
    boxShadow: "0 10px 25px rgba(0,0,0,.12)",
  }}
/>
              <Legend verticalAlign="bottom" height={36} />
            </PieChart>
          </ResponsiveContainer>
        </div>

      </div>
    </div>
  );
}