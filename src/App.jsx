import {
  BrowserRouter,
  Routes,
  Route,
  Navigate,
} from "react-router-dom";
import { Toaster } from "react-hot-toast";

import Layout from "./components/Layout";
import ProtectedRoute from "./components/ProtectedRoute";

import Login from "./pages/Login";
import Dashboard from "./pages/Dashboard";
import Clients from "./pages/Clients";
import Cases from "./pages/Cases";
import Sessions from "./pages/Sessions";
import Tasks from "./pages/Tasks";
import Money from "./pages/Money";
import Search from "./pages/Search";
import AI from "./pages/AI";
import AIHistory from "./pages/AIHistory";
import AIAnalytics from "./pages/AIAnalytics";
import Kanban from "./pages/Kanban";
import DashboardAnalytics from "./pages/DashboardAnalytics";
import CalendarPage from "./pages/Calendar";
import CaseFiles from "./pages/CaseFiles";
import Users from "./pages/Users";
import Register from "./pages/Register";
import ActivityLogs from "./pages/ActivityLogs";
import Backup from "./pages/Backup";
import BackupHistory from "./pages/BackupHistory";
import { NotificationProvider } from "./context/NotificationContext";
import AuditLogs from "./pages/AuditLogs";
import ReportsPage from "./pages/ReportsPage";
import ClientProfile from "./pages/ClientProfile";
import SessionNotificationWatcher from "./components/SessionNotificationWatcher";
import OverdueTasksWatcher from "./components/OverdueTasksWatcher";

import SystemCleanup from "./pages/SystemCleanup";
import NotFound from "./pages/NotFound";

export default function App() {
  return (
    
      <BrowserRouter>
      <SessionNotificationWatcher />
    
    <OverdueTasksWatcher />
        <Toaster position="top-right" />
        
        <Routes>
          <Route path="/" element={<Navigate to="/login" />} />
          <Route path="/login" element={<Login />} />

          <Route element={<Layout />}>
            <Route
              path="/register"
              element={
                <ProtectedRoute permission="canCreateUsers">
                  <Register />
                </ProtectedRoute>
              }
            />
            <Route
              path="/dashboard"
              element={
                <ProtectedRoute>
                  <Dashboard />
                </ProtectedRoute>
              }
            />

            <Route
  path="/clients"
  element={
    <ProtectedRoute permission="canViewClients">
      <Clients />
    </ProtectedRoute>
  }
/>
            <Route
  path="/client/:id"
  element={
    <ProtectedRoute permission="canViewClients">
      <ClientProfile />
    </ProtectedRoute>
  }
/> 

            <Route
  path="/cases"
  element={
    <ProtectedRoute permission="canViewCases">
      <Cases />
    </ProtectedRoute>
  }
/>
            <Route
  path="/sessions"
  element={
    <ProtectedRoute permission="canViewSessions">
      <Sessions />
    </ProtectedRoute>
  }
/>

            <Route
  path="/tasks"
  element={
    <ProtectedRoute permission="canViewTasks">
      <Tasks />
    </ProtectedRoute>
  }
/>

            <Route
              path="/kanban"
              element={
                <ProtectedRoute permission="canViewTasks">
                  <Kanban />
                </ProtectedRoute>
              }
            />

            <Route
              path="/analytics"
              element={
                <ProtectedRoute permission="canViewAnalytics">
                  <DashboardAnalytics />
                </ProtectedRoute>
              }
            />

           <Route
  path="/money"
  element={
    <ProtectedRoute permission="canViewMoney">
      <Money />
    </ProtectedRoute>
  }
/>

            <Route
  path="/search"
  element={
    <ProtectedRoute permission="canViewSearch">
      <Search />
    </ProtectedRoute>
  }
/>
            <Route
  path="/ai"
  element={
    <ProtectedRoute permission="canViewAI">
      <AI />
    </ProtectedRoute>
  }
/>

            <Route
  path="/ai-history"
  element={
    <ProtectedRoute permission="canViewAIHistory">
      <AIHistory />
    </ProtectedRoute>
  }
/>

            <Route
  path="/ai-analytics"
  element={
    <ProtectedRoute permission="canViewAIAnalytics">
      <AIAnalytics />
    </ProtectedRoute>
  }
/>

            <Route
  path="/calendar"
  element={
    <ProtectedRoute permission="canViewCalendar">
      <CalendarPage />
    </ProtectedRoute>
  }
/>
            <Route
              path="/reports"
              element={
                <ProtectedRoute permission="canViewReports">
                  <ReportsPage />
                </ProtectedRoute>
              }
            />
            <Route
              path="/Reportspage"
              element={
                <ProtectedRoute permission="canViewReports">
                  <ReportsPage />
                </ProtectedRoute>
              }
            />
            <Route
              path="/activity-logs"
              element={
                <ProtectedRoute permission="canViewActivityLogs">
                  <ActivityLogs />
                </ProtectedRoute>
              }
            />

            <Route
              path="/backup"
              element={
                <ProtectedRoute permission="canViewBackup">
                  <Backup />
                </ProtectedRoute>
              }
            />

            <Route
              path="/backup-history"
              element={
                <ProtectedRoute permission="canViewBackup">
                  <BackupHistory />
                </ProtectedRoute>
              }
            />

            <Route
              path="/casefiles"
              element={
                <ProtectedRoute permission="canViewCaseFiles">
                  <CaseFiles />
                </ProtectedRoute>
              }
            />
            <Route
              path="/audit-logs"
              element={
                <ProtectedRoute permission="canViewAuditLogs">
                  <AuditLogs />
                </ProtectedRoute>
              }
            />
            <Route
              path="/users"
              element={
                <ProtectedRoute permission="canViewUsers">
                  <Users />
                </ProtectedRoute>
              }
            />
            <Route
              path="/system-cleanup"
              element={
                <ProtectedRoute permission="canViewSystemCleanup">
                  <SystemCleanup />
                </ProtectedRoute>
              }
            />
            <Route path="*" element={<NotFound />} />
          </Route>
        </Routes>
      </BrowserRouter>
    
  );
}