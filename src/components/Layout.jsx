import { useState } from "react";
import { Link, Outlet, useLocation, useNavigate } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { useAuth } from "../context/AuthContext";
import Notifications from "./Notifications";
export default function Layout() {
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const location = useLocation();
  const navigate = useNavigate();
  const { user, hasPermission, logout } = useAuth();
  const { t, i18n } = useTranslation();
  const isArabic = i18n.language === "ar";

  const handleLogout = async () => {
    await logout();
    navigate("/login");
  };

  const handleToggleLanguage = () => {
    const nextLang = isArabic ? "en" : "ar";
    i18n.changeLanguage(nextLang);
    localStorage.setItem("language", nextLang);
  };

 const menuItems = [
  { path: "/dashboard", icon: "📊", label: t("dashboard") },
  { path: "/clients", icon: "👨‍💼", label: t("clients"), permission: "canViewClients" },
  { path: "/cases", icon: "⚖️", label: t("cases"), permission: "canViewCases" },
  { path: "/sessions", icon: "📅", label: t("sessions"), permission: "canViewSessions" },
  { path: "/tasks", icon: "✅", label: t("tasks"), permission: "canViewTasks" },
  { path: "/kanban", icon: "📋", label: t("kanban"), permission: "canViewTasks" },
  { path: "/analytics", icon: "📈", label: t("analytics"), permission: "canViewAnalytics" },
  { path: "/money", icon: "💰", label: t("money"), permission: "canViewMoney" },
  { path: "/search", icon: "🔍", label: t("search"), permission: "canViewSearch" },
  { path: "/calendar", icon: "🗓️", label: t("calendar"), permission: "canViewCalendar" },
  { path: "/casefiles", icon: "📁", label: t("caseFiles"), permission: "canViewCaseFiles" },
  { path: "/ai", icon: "🤖", label: t("ai"), permission: "canViewAI" },

  { path: "/ai-analytics", icon: "📊", label: t("aiAnalytics"), permission: "canViewAIAnalytics" },
  { path: "/ai-history", icon: "🧠", label: t("aiHistory"), permission: "canViewAIHistory" },

  { path: "/users", icon: "👥", label: t("users"), permission: "canViewUsers" },

  { path: "/activity-logs", icon: "📜", label: t("activityLogs"), permission: "canViewActivityLogs" },

  { path: "/backup", icon: "💾", label: t("backup"), permission: "canViewBackup" },

  { path: "/Reportspage", icon: "📋", label: t("reports"), permission: "canViewReports" },

  { path: "/audit-logs", icon: "📜", label: t("auditLogs"), permission: "canViewAuditLogs" },

  { path: "/system-cleanup", icon: "🛠️", label: t("systemCleanup"), permission: "isSuperAdmin" },
];

  return (
    <div dir={isArabic ? "rtl" : "ltr"} className="flex h-screen bg-gray-100 dark:bg-gray-950">
      <aside className={`fixed md:relative top-0 ${isArabic ? "right-0" : "left-0"} z-50 h-full w-72 bg-white dark:bg-gray-900 shadow-lg flex flex-col overflow-y-auto transition-transform duration-300 ${sidebarOpen ? "translate-x-0" : isArabic ? "translate-x-full md:translate-x-0" : "-translate-x-full md:translate-x-0"}`}>
        <div>
          <div className="p-6 text-center border-b relative">
            <div className="text-5xl mb-2">⚖️</div>
            <h1 className="font-bold text-xl text-indigo-600">{t("appName")}</h1>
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
            <p className="text-xs text-gray-500">{t("currentUser")}</p>
            <p className="font-bold truncate dark:text-white">{user?.email || t("userFallback")}</p>
          </div>
         <button
  onClick={handleToggleLanguage}
  className="mt-3 w-full flex items-center justify-center gap-2
             rounded-xl border border-indigo-200 dark:border-gray-700
             bg-indigo-50 dark:bg-gray-800
             py-3 px-4
             text-indigo-700 dark:text-gray-200
             hover:bg-indigo-100 dark:hover:bg-gray-700
             transition-all duration-200"
>
  <span className="text-lg">🌐</span>

  <span className="font-medium">
    {isArabic ? "English" : "العربية"}
  </span>
</button>
          <button
            onClick={handleLogout}
            className="mt-3 w-full bg-red-500 hover:bg-red-600 text-white p-3 rounded-xl transition-colors"
          >
            🚪 {t("logout")}
          </button>
        </div>
      </aside>

      <div className="flex-1 flex flex-col overflow-hidden w-full">
        <header className="bg-white dark:bg-gray-900 shadow px-6 py-4 flex justify-between items-center">
          <button onClick={() => setSidebarOpen(true)} className="md:hidden text-2xl dark:text-white">☰</button>
          <h2 className="font-bold text-lg dark:text-white hidden md:block">{t("headerTitle")}</h2>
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