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
export default function App() {
  return (
    <NotificationProvider>
      <BrowserRouter>
        <Toaster position="top-right" />
        
        <Routes>
          <Route path="/" element={<Navigate to="/login" />} />
          <Route path="/register" element={<Register />} />
          <Route path="/login" element={<Login />} />

          <Route element={<Layout />}>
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
                <ProtectedRoute>
                  <Clients />
                </ProtectedRoute>
              }
            />

            <Route
              path="/cases"
              element={
                <ProtectedRoute roles={["admin", "lawyer"]}>
                  <Cases />
                </ProtectedRoute>
              }
            />

            <Route
              path="/sessions"
              element={
                <ProtectedRoute roles={["admin", "lawyer", "secretary"]}>
                  <Sessions />
                </ProtectedRoute>
              }
            />

            <Route
              path="/tasks"
              element={
                <ProtectedRoute>
                  <Tasks />
                </ProtectedRoute>
              }
            />

            <Route
              path="/kanban"
              element={
                <ProtectedRoute>
                  <Kanban />
                </ProtectedRoute>
              }
            />

            <Route
              path="/analytics"
              element={
                <ProtectedRoute>
                  <DashboardAnalytics />
                </ProtectedRoute>
              }
            />

            <Route
              path="/money"
              element={
                <ProtectedRoute>
                  <Money />
                </ProtectedRoute>
              }
            />

            <Route
              path="/search"
              element={
                <ProtectedRoute>
                  <Search />
                </ProtectedRoute>
              }
            />

            <Route
              path="/ai"
              element={
                <ProtectedRoute>
                  <AI />
                </ProtectedRoute>
              }
            />

            <Route
              path="/ai-history"
              element={
                <ProtectedRoute>
                  <AIHistory />
                </ProtectedRoute>
              }
            />

            <Route
              path="/ai-analytics"
              element={
                <ProtectedRoute>
                  <AIAnalytics />
                </ProtectedRoute>
              }
            />

            <Route
              path="/calendar"
              element={
                <ProtectedRoute>
                  <CalendarPage />
                </ProtectedRoute>
              }
            />
            <Route
  path="/Reportspage"
  element={
    <ProtectedRoute>
      <ReportsPage />
    </ProtectedRoute>
  }
/>
            <Route
              path="/activity-logs"
              element={
                <ProtectedRoute>
                  <ActivityLogs />
                </ProtectedRoute>
              }
            />

            <Route
              path="/backup"
              element={
                <ProtectedRoute>
                  <Backup />
                </ProtectedRoute>
              }
            />

            <Route
              path="/backup-history"
              element={
                <ProtectedRoute roles={["admin"]}>
                  <BackupHistory />
                </ProtectedRoute>
              }
            />

            <Route
              path="/casefiles"
              element={
                <ProtectedRoute>
                  <CaseFiles />
                </ProtectedRoute>
              }
            />
             <Route
  path="/audit-logs"
  element={
    <ProtectedRoute roles={["admin"]}>
      <AuditLogs />
    </ProtectedRoute>
  }
/>
            <Route
              path="/users"
              element={
                <ProtectedRoute roles={["admin"]}>
                  <Users />
                </ProtectedRoute>
              }
            />
          </Route>
        </Routes>
      </BrowserRouter>
    </NotificationProvider>
  );
}