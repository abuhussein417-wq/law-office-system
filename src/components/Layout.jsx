import { useState } from "react";
import { Link, Outlet, useLocation, useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import Notifications from "./Notifications";
export default function Layout() {
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const location = useLocation();
  const navigate = useNavigate();
  const { user, hasPermission, logout } = useAuth();

  const handleLogout = async () => {
    await logout();
    navigate("/login");
  };

  const menuItems = [
    { path: "/dashboard", icon: "📊", label: "لوحة التحكم" },
    { path: "/clients", icon: "👨‍💼", label: "العملاء", permission: "canViewClients" },
    { path: "/cases", icon: "⚖️", label: "القضايا", permission: "canViewCases" },
    { path: "/sessions", icon: "📅", label: "الجلسات", permission: "canViewSessions" },
    { path: "/tasks", icon: "✅", label: "المهام", permission: "canViewTasks" },
    { path: "/kanban", icon: "📋", label: "لوحة المهام", permission: "canViewTasks" },
    { path: "/analytics", icon: "📈", label: "التحليلات", permission: "canViewAnalytics" },
    { path: "/money", icon: "💰", label: "النظام المالي", permission: "canViewMoney" },
    { path: "/search", icon: "🔍", label: "البحث", permission: "canViewSearch", },
    {
  path: "/calendar",
  icon: "🗓️",
  label: "التقويم",
  permission: "canViewCalendar",
},
    { path: "/casefiles", icon: "📁", label: "ملفات القضايا", permission: "canViewCaseFiles" },
   {
  path: "/ai",
  icon: "🤖",
  label: "المساعد الذكي",
  permission: "canViewAI",
},
    {
  path: "/ai-analytics",
  icon: "📊",
  label: "تحليلات الذكاء الاصطناعي",
  permission: "canViewAIAnalytics",
},

    {
  path: "/ai-history",
  icon: "🧠",
  label: "سجل الذكاء الاصطناعي",
  permission: "canViewAIHistory",
},
    { path: "/users", icon: "👥", label: "المستخدمون", permission: "canViewUsers" },
    { path: "/activity-logs", icon: "📜", label: "سجل العمليات", permission: "canViewActivityLogs" },
    { path: "/backup", icon: "💾", label: "النسخ الاحتياطي", permission: "canViewBackup" },
   {
  path: "/Reportspage",
  icon: "📋",
  label: "التقارير",
   permission: "canViewReports"

  
},
   {
  path: "/audit-logs",
  icon: "📜",
  label: "سجل التدقيق",
  permission: "canViewAuditLogs",
}
  ];

  return (
    <div dir="rtl" className="flex h-screen bg-gray-100 dark:bg-gray-950">
      <aside className={`fixed md:relative top-0 right-0 z-50 h-full w-72 bg-white dark:bg-gray-900 shadow-lg flex flex-col overflow-y-auto transition-transform duration-300 ${sidebarOpen ? "translate-x-0" : "translate-x-full md:translate-x-0"}`}>
        <div>
          <div className="p-6 text-center border-b relative">
            <div className="text-5xl mb-2">⚖️</div>
            <h1 className="font-bold text-xl text-indigo-600">المحامي الذكي</h1>
            <button onClick={() => setSidebarOpen(false)} className="md:hidden absolute top-4 left-4 text-xl">✕</button>
          </div>

          <nav className="p-4 space-y-2">
            {menuItems
              .filter((item) => !item.permission || hasPermission(item.permission))
              .map((item) => {
                const isActive = location.pathname === item.path || location.pathname.startsWith(item.path + "/");
                return (
                  <Link
                    key={item.path}
                    to={item.path}
                    onClick={() => setSidebarOpen(false)}
                    className={`flex items-center gap-3 p-3 rounded-xl transition-all ${
                      isActive ? "bg-indigo-600 text-white" : "hover:bg-gray-100 dark:hover:bg-gray-800 dark:text-gray-300"
                    }`}
                  >
                    <span>{item.icon}</span>
                    <span>{item.label}</span>
                  </Link>
                );
              })}
          </nav>
        </div>

        <div className="p-4 border-t mt-auto dark:border-gray-800">
          <div className="bg-gray-100 dark:bg-gray-800 p-3 rounded-xl text-center">
            <p className="text-xs text-gray-500">المستخدم الحالي</p>
            <p className="font-bold truncate dark:text-white">{user?.email || "مستخدم"}</p>
          </div>
          <button
            onClick={handleLogout}
            className="mt-3 w-full bg-red-500 hover:bg-red-600 text-white p-3 rounded-xl transition-colors"
          >
            🚪 تسجيل الخروج
          </button>
        </div>
      </aside>

      <div className="flex-1 flex flex-col overflow-hidden w-full">
        <header className="bg-white dark:bg-gray-900 shadow px-6 py-4 flex justify-between items-center">
          <button onClick={() => setSidebarOpen(true)} className="md:hidden text-2xl dark:text-white">☰</button>
          <h2 className="font-bold text-lg dark:text-white hidden md:block">نظام إدارة مكتب المحاماة</h2>
<div className="flex items-center gap-3">
  <Notifications />
</div>        </header>

        <main className="flex-1 overflow-y-auto p-6">
          <Outlet />
        </main>
      </div>
    </div>
  );
}