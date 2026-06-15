import { useEffect, useState, useMemo } from "react";
import { collection, onSnapshot } from "firebase/firestore";
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid, PieChart, Pie, Cell, Legend } from "recharts";
import { useTranslation } from "react-i18next";
import { db, auth } from "../firebase";
import { logActivity } from "../utils/logActivity";
import * as XLSX from "xlsx";
import pdfMake from "pdfmake/build/pdfmake";
import pdfFonts from "pdfmake/build/vfs_fonts";

pdfMake.vfs = pdfFonts.vfs;

export default function ReportsPage() {
  const { t, i18n } = useTranslation();
  const [data, setData] = useState({ clients: [], cases: [], sessions: [], money: [], tasks: [], users: [], logs: [] });
  const [loaded, setLoaded] = useState({ clients: false, cases: false, sessions: false, money: false, tasks: false, users: false });
  const [dateFrom, setDateFrom] = useState("");
  const [dateTo, setDateTo] = useState("");

  const isArabic = i18n.language === "ar";
  const loading = !Object.values(loaded).every(Boolean);

  useEffect(() => {
    const collections = ["clients", "cases", "sessions", "money", "tasks", "users", "activity_logs"];
    const unsubFns = collections.map((col) => 
      onSnapshot(collection(db, col), (s) => {
        const formatted = s.docs.map(d => ({ id: d.id, ...d.data() }));
        setData(prev => ({ ...prev, [col]: formatted }));
        setLoaded((prev) => ({ ...prev, [col]: true }));
      })
    );
    return () => unsubFns.forEach(fn => fn());
  }, []);

  // سجل عرض التقارير عند فتح الصفحة
  useEffect(() => {
    logActivity({
      action: "VIEW_REPORTS",
      user: auth.currentUser,
      entityType: "REPORT",
      targetName: "Reports Dashboard",
    });
  }, []);

  const filteredMoney = useMemo(() => {
    return data.money.filter((m) => {
      if (!m.date) return false;
      const current = new Date(m.date);
      if (dateFrom && current < new Date(dateFrom)) return false;
      if (dateTo && current > new Date(dateTo)) return false;
      return true;
    });
  }, [data.money, dateFrom, dateTo]);

  const totalIncome = filteredMoney.filter(m => m.type === "income").reduce((acc, m) => acc + Number(m.amount || 0), 0);
  const totalExpenses = filteredMoney.filter(m => m.type === "expense").reduce((acc, m) => acc + Number(m.amount || 0), 0);
  const netProfit = totalIncome - totalExpenses;
  const openCases = data.cases.filter(c => c.status !== "مغلقة").length;
  const closedCases = data.cases.filter(c => c.status === "مغلقة").length;

  // الإحصائيات الجديدة
  const upcomingSessions = data.sessions.filter(s => s.date && new Date(s.date) >= new Date()).length;
  const delayedTasks = data.tasks.filter(t => t.status === "متأخرة" || t.status === "late").length;
  const completedTasks = data.tasks.filter(t => t.status === "مكتملة" || t.status === "completed").length;
  const completionRate = data.tasks.length > 0 ? Math.round((completedTasks / data.tasks.length) * 100) : 0;

  const financialTrend = useMemo(() => {
    const months = ["يناير", "فبراير", "مارس", "أبريل", "مايو", "يونيو", "يوليو", "أغسطس", "سبتمبر", "أكتوبر", "نوفمبر", "ديسمبر"];
    return months.map((month, index) => {
      const filtered = filteredMoney.filter(m => new Date(m.date).getMonth() === index);
      return {
        name: month,
        دخل: filtered.filter(m => m.type === "income").reduce((s, m) => s + Number(m.amount || 0), 0),
        مصروف: filtered.filter(m => m.type === "expense").reduce((s, m) => s + Number(m.amount || 0), 0)
      };
    });
  }, [filteredMoney]);

  const casesStats = [{ name: "مفتوحة", value: openCases }, { name: "مغلقة", value: closedCases }];

  const topLawyers = useMemo(() => {
    const map = {};
    data.cases.forEach(c => {
      if (c.assignedTo) map[c.assignedTo] = (map[c.assignedTo] || 0) + 1;
    });
    return Object.entries(map).map(([name, count]) => ({ name, count })).sort((a, b) => b.count - a.count).slice(0, 5);
  }, [data.cases]);

  const exportToPDF = () => {
    const documentDefinition = {
      pageDirection: "rtl",

      content: [
        {
          text: "تقرير مكتب المحاماة",
          style: "header",
          alignment: "center",
        },

        {
          margin: [0, 20, 0, 0],

          table: {
            widths: ["*", "*"],

            body: [
              ["التقرير", "القيمة"],

              ["الإيرادات", totalIncome],
              ["المصروفات", totalExpenses],
              ["صافي الربح", netProfit],

              ["القضايا المفتوحة", openCases],
              ["القضايا المغلقة", closedCases],

              ["الجلسات القادمة", upcomingSessions],

              ["المهام المتأخرة", delayedTasks],

              ["المهام المكتملة", completedTasks],

              ["نسبة الإنجاز", `${completionRate}%`],
            ],
          },
        },
      ],

      styles: {
        header: {
          fontSize: 18,
          bold: true,
        },
      },

      defaultStyle: {
        alignment: "right",
      },
    };

    pdfMake
      .createPdf(documentDefinition)
      .download("LawOfficeReport.pdf");

    logActivity({
      action: "EXPORT_REPORT_PDF",
      user: auth.currentUser,
      entityType: "REPORT",
      targetName: "PDF Report",
    });
  };

  const exportToExcel = () => {
    const wsData = [
      ["التقرير", "القيمة"],
      ["الإيرادات", totalIncome],
      ["المصروفات", totalExpenses],
      ["صافي الربح", netProfit],
      ["القضايا المفتوحة", openCases],
      ["القضايا المغلقة", closedCases],
      ["الجلسات القادمة", upcomingSessions],
      ["المهام المتأخرة", delayedTasks],
      ["المهام المكتملة", completedTasks],
      ["نسبة الإنجاز", `${completionRate}%`],
    ];

    const workbook = XLSX.utils.book_new();
    const worksheet = XLSX.utils.aoa_to_sheet(wsData);
    XLSX.utils.book_append_sheet(workbook, worksheet, "Report");
    XLSX.writeFile(workbook, "LawOfficeReport.xlsx");

    logActivity({
      action: "EXPORT_REPORT_EXCEL",
      user: auth.currentUser,
      entityType: "REPORT",
      targetName: "Excel Report",
    });
  };

  if (loading) return <div className="p-10 text-center">🔄 جاري التحميل...</div>;

  return (
    <div className="p-6 space-y-8 bg-gray-50 dark:bg-gray-950 min-h-screen" dir={isArabic ? "rtl" : "ltr"}>
      <div className="flex justify-between items-center flex-wrap gap-4">
        <h1 className="text-3xl font-bold dark:text-white">{t("reports")}</h1>
        <div className="flex gap-2">
            <button onClick={exportToPDF} className="bg-red-600 text-white px-4 py-2 rounded-lg">📄 PDF</button>
            <button onClick={exportToExcel} className="bg-green-600 text-white px-4 py-2 rounded-lg">📊 Excel</button>
            <button onClick={() => {
                logActivity({
                  action: "PRINT_REPORT",
                  user: auth.currentUser,
                  entityType: "REPORT",
                  targetName: "Printed Report",
                });

                window.print();
              }}
              className="bg-blue-600 text-white px-4 py-2 rounded-lg">
              🖨️ طباعة
            </button>
        </div>
      </div>

      <div className="flex gap-4 bg-white dark:bg-gray-900 p-4 rounded-xl shadow-sm">
        <input type="date" onChange={(e) => setDateFrom(e.target.value)} className="border p-2 rounded dark:bg-gray-800" />
        <input type="date" onChange={(e) => setDateTo(e.target.value)} className="border p-2 rounded dark:bg-gray-800" />
      </div>

      {/* الشبكة المحدثة للكروت */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <div className="bg-green-100 p-4 rounded-xl"><h3>الإيرادات</h3><p className="text-xl font-bold">{new Intl.NumberFormat("ar-EG").format(totalIncome)} ج.م</p></div>
        <div className="bg-red-100 p-4 rounded-xl"><h3>المصروفات</h3><p className="text-xl font-bold">{new Intl.NumberFormat("ar-EG").format(totalExpenses)} ج.م</p></div>
        <div className="bg-blue-100 p-4 rounded-xl"><h3>صافي الربح</h3><p className="text-xl font-bold">{new Intl.NumberFormat("ar-EG").format(netProfit)} ج.م</p></div>
        <div className="bg-purple-100 p-4 rounded-xl"><h3>القضايا المفتوحة</h3><p className="text-2xl font-bold">{openCases}</p></div>
        <div className="bg-orange-100 p-4 rounded-xl"><h3>الجلسات القادمة</h3><p className="text-2xl font-bold">{upcomingSessions}</p></div>
        <div className="bg-pink-100 p-4 rounded-xl"><h3>المهام المتأخرة</h3><p className="text-2xl font-bold">{delayedTasks}</p></div>
        <div className="bg-cyan-100 p-4 rounded-xl"><h3>المهام المكتملة</h3><p className="text-2xl font-bold">{completedTasks}</p></div>
        <div className="bg-teal-100 p-4 rounded-xl"><h3>نسبة الإنجاز</h3><p className="text-2xl font-bold">{completionRate}%</p></div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
        <div className="bg-white dark:bg-gray-900 p-6 rounded-3xl h-80 shadow">
          <h3 className="font-bold mb-4 dark:text-white">📈 الإيرادات مقابل المصروفات</h3>
          <ResponsiveContainer width="100%" height="80%">
            <BarChart data={financialTrend}>
              <CartesianGrid strokeDasharray="3 3" />
              <XAxis dataKey="name" />
              <YAxis />
              <Tooltip />
              <Legend />
              <Bar dataKey="دخل" fill="#10b981" />
              <Bar dataKey="مصروف" fill="#ef4444" />
            </BarChart>
          </ResponsiveContainer>
        </div>
        <div className="bg-white dark:bg-gray-900 p-6 rounded-3xl h-80 shadow">
          <h3 className="font-bold mb-4 dark:text-white">⚖️ حالة القضايا</h3>
          <ResponsiveContainer width="100%" height="80%">
            <PieChart>
              <Pie data={casesStats} dataKey="value" nameKey="name" label>
                <Cell fill="#10b981" /><Cell fill="#ef4444" />
              </Pie>
              <Legend />
            </PieChart>
          </ResponsiveContainer>
        </div>
      </div>

      <div className="bg-white dark:bg-gray-900 p-6 rounded-3xl shadow">
        <h3 className="font-bold text-xl mb-4 dark:text-white">👨‍⚖️ أكثر المحامين نشاطاً</h3>
        {topLawyers.length === 0 ? <p className="dark:text-gray-400">لا توجد بيانات</p> : topLawyers.map((lawyer, index) => (
          <div key={index} className="flex justify-between border-b py-2 dark:border-gray-700">
            <span className="dark:text-white">{lawyer.name}</span>
            <span className="font-bold text-indigo-600">{lawyer.count} قضية</span>
          </div>
        ))}
      </div>
    </div>
  );
}

