import { useEffect, useState, useMemo } from "react";
import { collection, getDocs } from "firebase/firestore";
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid, PieChart, Pie, Cell, Legend } from "recharts";
import { useTranslation } from "react-i18next";
import { db, auth } from "../firebase";
import { logActivity } from "../utils/logActivity";

import pdfMake from "pdfmake/build/pdfmake";
import pdfFonts from "pdfmake/build/vfs_fonts";
import { useAuth } from "../context/AuthContext";
import { exportCasesExcel } from "../utils/exportCasesExcel";
import { exportMoneyExcel } from "../utils/exportMoneyExcel";
import { exportDashboardPDF } from "../utils/exportPDF";
import { exportElementToPDF } from "../utils/pdfService";

pdfMake.vfs = pdfFonts.vfs;


export default function ReportsPage() {
  const { t, i18n } = useTranslation();
  const { hasPermission } = useAuth();
  const [data, setData] = useState({ clients: [], cases: [], sessions: [], money: [], tasks: [], users: [], activity_logs: [] });
  const [loading, setLoading] = useState(true);
  const [dateFrom, setDateFrom] = useState("");
  const [dateTo, setDateTo] = useState("");

  const isArabic = i18n.language.startsWith("ar");

  useEffect(() => {
    const fetchData = async () => {
      setLoading(true);
      try {
        const collections = ["clients", "cases", "sessions", "money", "tasks", "users", "activity_logs"];
        const results = {};
        
        await Promise.all(collections.map(async (col) => {
          const snap = await getDocs(collection(db, col));
          results[col] = snap.docs.map(d => ({ id: d.id, ...d.data() }));
        }));
        
        setData(results);
        if (auth.currentUser) {
          logActivity({ action: "VIEW_REPORTS", user: auth.currentUser, entityType: "REPORT", targetName: "Reports Dashboard" });
        }
      } catch (error) {
        console.error("Reports Load Error:", error);
      } finally {
        setLoading(false);
      }
    };

    fetchData();
  }, []);

  const reportStats = useMemo(() => {
    // 1. معالجة التاريخ بدقة (إصلاح Bug التوقيت)
    const startDate = dateFrom ? new Date(dateFrom) : null;
    const endDate = dateTo ? new Date(dateTo) : null;
    if (endDate) endDate.setHours(23, 59, 59, 999);

    const filteredMoney = data.money.filter((m) => {
      if (!m.date) return true;
      const d = new Date(m.date);
      return (!startDate || d >= startDate) && (!endDate || d <= endDate);
    });

    let totalIncome = 0, totalExpenses = 0, openCases = 0, closedCases = 0, upcomingSessions = 0, delayedTasks = 0, completedTasks = 0;
    const now = new Date();

    for (const m of filteredMoney) {
      const amt = Number(m.amount || 0);
      if (m.type === "income") totalIncome += amt;
      else totalExpenses += amt;
    }
    for (const c of data.cases) {
      if (c.status !== "مغلقة") openCases++; else closedCases++;
    }
    for (const s of data.sessions) {
      if (s.date && new Date(s.date) >= now) upcomingSessions++;
    }
    for (const t of data.tasks) {
      if (t.status === "متأخرة" || t.status === "late") delayedTasks++;
      if (t.status === "مكتملة" || t.status === "completed") completedTasks++;
    }

    return { 
      totalIncome, 
      totalExpenses, 
      netProfit: totalIncome - totalExpenses, 
      openCases, 
      closedCases, 
      upcomingSessions, 
      delayedTasks, 
      completedTasks, 
      completionRate: data.tasks.length ? Math.round((completedTasks / data.tasks.length) * 100) : 0 
    };
  }, [data, dateFrom, dateTo]);

const financialTrend = useMemo(() => {
  const months = Array.from({ length: 12 }, (_, i) => ({
    name: [
      "يناير",
      "فبراير",
      "مارس",
      "أبريل",
      "مايو",
      "يونيو",
      "يوليو",
      "أغسطس",
      "سبتمبر",
      "أكتوبر",
      "نوفمبر",
      "ديسمبر",
    ][i],
    دخل: 0,
    مصروف: 0,
  }));

  for (const item of data.money) {
    if (!item.date) continue;

    const m = new Date(item.date).getMonth();
    const amt = Number(item.amount || 0);

    if (item.type === "income") {
      months[m].دخل += amt;
    } else {
      months[m].مصروف += amt;
    }
  }

  return months;
}, [data.money]);
const dashboardCards = [
  {
    title: "👨‍💼 العملاء",
    value: data.clients.length,
    color: "bg-blue-500",
  },
  {
    title: "⚖️ القضايا",
    value: data.cases.length,
    color: "bg-indigo-500",
  },
  {
    title: "📅 الجلسات",
    value: data.sessions.length,
    color: "bg-cyan-500",
  },
  {
    title: "✅ المهام",
    value: data.tasks.length,
    color: "bg-green-500",
  },
  {
    title: "👥 المستخدمون",
    value: data.users.length,
    color: "bg-purple-500",
  },
  {
    title: "💰 الإيرادات",
    value: reportStats.totalIncome.toLocaleString(),
    color: "bg-emerald-600",
  },
  {
    title: "💸 المصروفات",
    value: reportStats.totalExpenses.toLocaleString(),
    color: "bg-red-500",
  },
  {
    title: "📈 صافي الربح",
    value: reportStats.netProfit.toLocaleString(),
    color: "bg-black",
  },
];

const topClients = [...data.clients]
  .slice(0, 5)
  .map((client) => ({
    name: client.name,
    cases: data.cases.filter(
      (c) => c.clientId === client.id
    ).length,
  }))
  .sort((a, b) => b.cases - a.cases);

const topCases = [...data.cases]
  .slice(0, 5)
  .map((item) => ({
    caseNumber: item.caseNumber,
    status: item.status,
  }));

const recentActivities = [...data.activity_logs]
  .sort((a, b) => {
    const aDate = a.createdAt?.seconds || 0;
    const bDate = b.createdAt?.seconds || 0;
    return bDate - aDate;
  })
  .slice(0, 10);

   if (!hasPermission("canViewReports")) {
  return (
    <div className="p-10 text-center text-red-500 text-xl">
      🚫 ليس لديك صلاحية الوصول للتقارير
    </div>
  );
}
  if (loading) return <div className="p-10 text-center dark:text-white">🔄 جاري تجهيز التقارير...</div>;

  return (
  <div
  id="reports-page"
  className="p-6 space-y-8 bg-gray-50 dark:bg-gray-950 min-h-screen"
  dir={isArabic ? "rtl" : "ltr"}
>
    <div className="flex flex-col md:flex-row justify-between gap-4">
      <h1 className="text-4xl font-bold dark:text-white">
        📊 مركز التقارير
      </h1>

<div className="pdf-hide flex gap-3">
          <button
          onClick={() => {
            exportCasesExcel(data.cases);

            logActivity({
              action: "EXPORT_CASES_EXCEL",
              user: auth.currentUser,
              entityType: "REPORT",
              targetName: "Cases Report",
            });
          }}
          className="bg-green-600 text-white px-4 py-2 rounded-xl"
        >
          📊 Excel
        </button>
<button
  onClick={() => exportMoneyExcel(data.money)}
  className="bg-blue-600 text-white px-4 py-2 rounded-xl"
>
  💰 Excel مالي
</button>
        <button
          onClick={async () => {
  await exportElementToPDF({
    elementId: "reports-page",
    fileName: "reports-report",
  });

  await logActivity({
    action: "EXPORT_REPORT_PDF",
    user: auth.currentUser,
    entityType: "REPORT",
    targetName: "Dashboard Report",
  });
}}
          
          className="bg-red-600 text-white px-4 py-2 rounded-xl"
        >
          📄 PDF
        </button>
      
      </div>
    </div>

    <div className="bg-white dark:bg-gray-900 p-5 rounded-2xl shadow">
      <div className="grid md:grid-cols-2 gap-4">
        <input
          type="date"
          value={dateFrom}
          onChange={(e) => setDateFrom(e.target.value)}
          className="border p-3 rounded-xl"
        />

        <input
          type="date"
          value={dateTo}
          onChange={(e) => setDateTo(e.target.value)}
          className="border p-3 rounded-xl"
        />
      </div>
    </div>

    <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-5">
      {dashboardCards.map((card) => (
        <div
          key={card.title}
          className={`${card.color} text-white p-6 rounded-3xl shadow-lg`}
        >
          <h2 className="text-lg mb-2">{card.title}</h2>

          <p className="text-3xl font-bold">
            {card.value}
          </p>
        </div>
      ))}
    </div>

    <div className="grid md:grid-cols-4 gap-5">
      <div className="bg-white dark:bg-gray-900 p-5 rounded-2xl shadow">
        <h3 className="font-bold mb-2 dark:text-white">
          القضايا المفتوحة
        </h3>

        <p className="text-3xl text-indigo-600">
          {reportStats.openCases}
        </p>
      </div>

      <div className="bg-white dark:bg-gray-900 p-5 rounded-2xl shadow">
        <h3 className="font-bold mb-2 dark:text-white">
          القضايا المغلقة
        </h3>

        <p className="text-3xl text-green-600">
          {reportStats.closedCases}
        </p>
      </div>

      <div className="bg-white dark:bg-gray-900 p-5 rounded-2xl shadow">
        <h3 className="font-bold mb-2 dark:text-white">
          الجلسات القادمة
        </h3>

        <p className="text-3xl text-blue-600">
          {reportStats.upcomingSessions}
        </p>
      </div>

      <div className="bg-white dark:bg-gray-900 p-5 rounded-2xl shadow">
        <h3 className="font-bold mb-2 dark:text-white">
          إنجاز المهام
        </h3>

        <p className="text-3xl text-orange-600">
          {reportStats.completionRate}%
        </p>
      </div>
    </div>

    <div className="bg-white dark:bg-gray-900 p-6 rounded-3xl shadow">
      <h2 className="font-bold text-xl mb-5 dark:text-white">
        📈 التحليل المالي السنوي
      </h2>

      <div style={{ width: "100%", height: 400 }}>
        <ResponsiveContainer>
          <BarChart data={financialTrend}>
            <CartesianGrid strokeDasharray="3 3" />
            <XAxis dataKey="name" />
            <YAxis />
            <Tooltip />
            <Legend />

            <Bar dataKey="دخل" fill="#16a34a" />
            <Bar dataKey="مصروف" fill="#dc2626" />
          </BarChart>
        </ResponsiveContainer>
      </div>
        </div>

    {/* Charts إضافية */}
    <div className="grid md:grid-cols-2 gap-6">

      <div className="bg-white dark:bg-gray-900 p-6 rounded-3xl shadow">
        <h2 className="font-bold text-xl mb-5 dark:text-white">
          ⚖️ توزيع القضايا
        </h2>

        <ResponsiveContainer width="100%" height={350}>
          <PieChart>
            <Pie
              data={[
                {
                  name: "مفتوحة",
                  value: reportStats.openCases,
                },
                {
                  name: "مغلقة",
                  value: reportStats.closedCases,
                },
              ]}
              dataKey="value"
              outerRadius={120}
              label
            >
              <Cell fill="#2563eb" />
              <Cell fill="#16a34a" />
            </Pie>

            <Tooltip />
            <Legend />
          </PieChart>
        </ResponsiveContainer>
      </div>

      <div className="bg-white dark:bg-gray-900 p-6 rounded-3xl shadow">
        <h2 className="font-bold text-xl mb-5 dark:text-white">
          ✅ حالة المهام
        </h2>

        <ResponsiveContainer width="100%" height={350}>
          <PieChart>
            <Pie
              data={[
                {
                  name: "مكتملة",
                  value: reportStats.completedTasks,
                },
                {
                  name: "متأخرة",
                  value: reportStats.delayedTasks,
                },
              ]}
              dataKey="value"
              outerRadius={120}
              label
            >
              <Cell fill="#16a34a" />
              <Cell fill="#dc2626" />
            </Pie>

            <Tooltip />
            <Legend />
          </PieChart>
        </ResponsiveContainer>
      </div>

    </div>

    {/* أفضل العملاء */}
    <div className="bg-white dark:bg-gray-900 p-6 rounded-3xl shadow">
      <h2 className="font-bold text-xl mb-5 dark:text-white">
        👨‍💼 أفضل العملاء
      </h2>

      <div className="space-y-3">
        {topClients.map((client) => (
          <div
            key={client.name}
            className="flex justify-between border-b pb-2"
          >
            <span>{client.name}</span>

            <span className="font-bold">
              {client.cases}
            </span>
          </div>
        ))}
      </div>
    </div>

    {/* أهم القضايا */}
    <div className="bg-white dark:bg-gray-900 p-6 rounded-3xl shadow">
      <h2 className="font-bold text-xl mb-5 dark:text-white">
        ⚖️ أهم القضايا
      </h2>

      <div className="space-y-3">
        {topCases.map((item) => (
          <div
            key={item.caseNumber}
            className="flex justify-between border-b pb-2"
          >
            <span>{item.caseNumber}</span>
            <span>{item.status}</span>
          </div>
        ))}
      </div>
    </div>

    {/* آخر العمليات */}
    <div className="bg-white dark:bg-gray-900 p-6 rounded-3xl shadow">
      <h2 className="font-bold text-xl mb-5 dark:text-white">
        📜 آخر العمليات
      </h2>

      <div className="space-y-3 max-h-96 overflow-auto">
        {recentActivities.map((log) => (
          <div
            key={log.id}
            className="border-b pb-2"
          >
            <div className="font-bold">
              {log.action}
            </div>

            <div className="text-sm text-gray-500">
              {log.targetName}
            </div>
          </div>
        ))}
      </div>
    </div>

  </div>
);
}