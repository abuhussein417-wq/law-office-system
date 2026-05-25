import {
  BrowserRouter,
  Routes,
  Route,
  Navigate,
} from "react-router-dom";

import { useEffect, useState } from "react";

import {
  onAuthStateChanged,
} from "firebase/auth";

import { auth } from "./firebase";

import Layout from "./components/Layout";

import Dashboard from "./pages/Dashboard";

import Clients from "./pages/Clients";

import Cases from "./pages/Cases";

import Sessions from "./pages/Sessions";

import AI from "./pages/AI";

import Login from "./pages/Login";

export default function App() {

  const [user, setUser] =
    useState(null);

  const [loading, setLoading] =
    useState(true);

  // مراقبة تسجيل الدخول

  useEffect(() => {

    const unsubscribe =
      onAuthStateChanged(
        auth,
        (currentUser) => {

          setUser(currentUser);

          setLoading(false);
        }
      );

    return () => unsubscribe();

  }, []);

  // تحميل

  if (loading) {

    return (

      <div className="flex justify-center items-center min-h-screen text-3xl font-bold">

        جاري التحميل...

      </div>

    );
  }

  // حماية الصفحات

  const ProtectedRoute = ({
    children,
  }) => {

    if (!user) {

      return (
        <Navigate to="/login" />
      );
    }

    return children;
  };

  return (

    <BrowserRouter>

      <Routes>

        {/* Login */}

        <Route
          path="/login"
          element={<Login />}
        />

        {/* Protected Routes */}

        <Route
          path="/"
          element={

            <ProtectedRoute>

              <Layout />

            </ProtectedRoute>

          }
        >

          <Route
            index
            element={<Dashboard />}
          />

          <Route
            path="clients"
            element={<Clients />}
          />

          <Route
            path="cases"
            element={<Cases />}
          />

          <Route
            path="sessions"
            element={<Sessions />}
          />

          <Route
            path="ai"
            element={<AI />}
          />

        </Route>

      </Routes>

    </BrowserRouter>
  );
}