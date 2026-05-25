import {
  Outlet,
  Link,
  useLocation,
} from "react-router-dom";

import {
  LayoutDashboard,
  Users,
  Scale,
  Calendar,
  Bot,
  LogOut,
} from "lucide-react";

import {
  signOut,
} from "firebase/auth";

import { auth } from "../firebase";

import toast from "react-hot-toast";

export default function Layout() {

  const location =
    useLocation();

  // تسجيل الخروج

  const logout = async () => {

    await signOut(auth);

    toast.success(
      "تم تسجيل الخروج"
    );
  };

  const links = [

    {
      name: "الرئيسية",
      path: "/",
      icon:
        <LayoutDashboard size={20} />,
    },

    {
      name: "العملاء",
      path: "/clients",
      icon:
        <Users size={20} />,
    },

    {
      name: "القضايا",
      path: "/cases",
      icon:
        <Scale size={20} />,
    },

    {
      name: "الجلسات",
      path: "/sessions",
      icon:
        <Calendar size={20} />,
    },

    {
      name: "المساعد الذكي",
      path: "/ai",
      icon:
        <Bot size={20} />,
    },
  ];

  return (

    <div
      className="flex min-h-screen bg-gray-100 dark:bg-gray-900"
      dir="rtl"
    >

      {/* Sidebar */}

      <aside className="w-72 bg-white dark:bg-gray-800 shadow-xl p-6 flex flex-col">

        <h1 className="text-4xl font-bold mb-10 text-center">

          ⚖️ مكتب المحاماة

        </h1>

        <nav className="flex flex-col gap-4">

          {links.map((link) => (

            <Link
              key={link.path}
              to={link.path}
              className={`flex items-center gap-3 p-4 rounded-2xl transition text-lg

              ${
                location.pathname ===
                link.path

                  ? "bg-blue-600 text-white"

                  : "hover:bg-gray-200 dark:hover:bg-gray-700"
              }`}
            >

              {link.icon}

              {link.name}

            </Link>

          ))}

        </nav>

        {/* Logout */}

        <button
          onClick={logout}
          className="bg-red-500 text-white py-4 rounded-2xl mt-auto flex items-center justify-center gap-2 text-lg"
        >

          <LogOut size={20} />

          تسجيل الخروج

        </button>

      </aside>

      {/* Content */}

      <main className="flex-1 p-10">

        <Outlet />

      </main>

    </div>
  );
}