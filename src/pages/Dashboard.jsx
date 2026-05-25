import { useEffect, useState } from "react";

import {
  collection,
  getDocs,
} from "firebase/firestore";

import { db } from "../firebase";

import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
} from "recharts";

export default function Dashboard() {

  const [clientsCount, setClientsCount] =
    useState(0);

  const [casesCount, setCasesCount] =
    useState(0);

  const [sessionsCount, setSessionsCount] =
    useState(0);

  const [todaySessions, setTodaySessions] =
    useState([]);

  const [latestCases, setLatestCases] =
    useState([]);

  useEffect(() => {

    fetchDashboard();

  }, []);

  // جلب البيانات

  const fetchDashboard = async () => {

    // العملاء

    const clientsSnapshot =
      await getDocs(
        collection(db, "clients")
      );

    setClientsCount(
      clientsSnapshot.docs.length
    );

    // القضايا

    const casesSnapshot =
      await getDocs(
        collection(db, "cases")
      );

    setCasesCount(
      casesSnapshot.docs.length
    );

    // الجلسات

    const sessionsSnapshot =
      await getDocs(
        collection(db, "sessions")
      );

    setSessionsCount(
      sessionsSnapshot.docs.length
    );

    // جلسات اليوم

    const sessionsData =
      sessionsSnapshot.docs.map((doc) => ({

        id: doc.id,

        ...doc.data(),
      }));

    const today =
      new Date()
        .toISOString()
        .split("T")[0];

    const todayData =
      sessionsData.filter(
        (item) =>
          item.date === today
      );

    setTodaySessions(todayData);

    // آخر القضايا

    const casesData =
      casesSnapshot.docs.map((doc) => ({

        id: doc.id,

        ...doc.data(),
      }));

    setLatestCases(
      casesData.slice(-5).reverse()
    );
  };

  // بيانات الرسم البياني

  const chartData = [

    {
      name: "العملاء",
      value: clientsCount,
    },

    {
      name: "القضايا",
      value: casesCount,
    },

    {
      name: "الجلسات",
      value: sessionsCount,
    },
  ];

  const COLORS = [
    "#2563eb",
    "#16a34a",
    "#ef4444",
  ];

  return (

    <div>

      <h1 className="text-4xl font-bold mb-10">

        لوحة التحكم ⚖️📊

      </h1>

      {/* Stats */}

      <div className="grid md:grid-cols-3 gap-6 mb-10">

        <div className="bg-blue-600 text-white p-8 rounded-3xl shadow">

          <h2 className="text-2xl mb-4">

            👨‍⚖️ العملاء

          </h2>

          <p className="text-5xl font-bold">

            {clientsCount}

          </p>

        </div>

        <div className="bg-green-600 text-white p-8 rounded-3xl shadow">

          <h2 className="text-2xl mb-4">

            ⚖️ القضايا

          </h2>

          <p className="text-5xl font-bold">

            {casesCount}

          </p>

        </div>

        <div className="bg-red-500 text-white p-8 rounded-3xl shadow">

          <h2 className="text-2xl mb-4">

            🔔 الجلسات

          </h2>

          <p className="text-5xl font-bold">

            {sessionsCount}

          </p>

        </div>

      </div>

      {/* Charts */}

      <div className="grid lg:grid-cols-2 gap-8 mb-10">

        {/* Bar Chart */}

        <div className="bg-white dark:bg-gray-800 p-6 rounded-3xl shadow">

          <h2 className="text-2xl font-bold mb-6">

            📈 الإحصائيات

          </h2>

          <ResponsiveContainer
            width="100%"
            height={300}
          >

            <BarChart data={chartData}>

              <XAxis dataKey="name" />

              <YAxis />

              <Tooltip />

              <Bar
                dataKey="value"
                fill="#2563eb"
              />

            </BarChart>

          </ResponsiveContainer>

        </div>

        {/* Pie Chart */}

        <div className="bg-white dark:bg-gray-800 p-6 rounded-3xl shadow">

          <h2 className="text-2xl font-bold mb-6">

            🥧 توزيع البيانات

          </h2>

          <ResponsiveContainer
            width="100%"
            height={300}
          >

            <PieChart>

              <Pie
                data={chartData}
                dataKey="value"
                outerRadius={100}
                label
              >

                {chartData.map(
                  (entry, index) => (

                    <Cell
                      key={index}
                      fill={
                        COLORS[index]
                      }
                    />

                  )
                )}

              </Pie>

              <Tooltip />

            </PieChart>

          </ResponsiveContainer>

        </div>

      </div>

      {/* جلسات اليوم */}

      <div className="bg-white dark:bg-gray-800 p-6 rounded-3xl shadow mb-10">

        <h2 className="text-3xl font-bold mb-6">

          🚨 جلسات اليوم

        </h2>

        {todaySessions.length > 0 ? (

          <div className="space-y-4">

            {todaySessions.map((item) => (

              <div
                key={item.id}
                className="border-b pb-4"
              >

                <p className="text-xl font-bold">

                  ⚖️ {item.clientName}

                </p>

                <p>

                  📁 القضية:
                  {" "}
                  {item.caseNumber}

                </p>

                <p>

                  ⏰ الوقت:
                  {" "}
                  {item.time}

                </p>

              </div>

            ))}

          </div>

        ) : (

          <p>

            لا توجد جلسات اليوم ✅

          </p>

        )}

      </div>

      {/* آخر القضايا */}

      <div className="bg-white dark:bg-gray-800 p-6 rounded-3xl shadow">

        <h2 className="text-3xl font-bold mb-6">

          ⚖️ آخر القضايا

        </h2>

        <div className="space-y-4">

          {latestCases.map((item) => (

            <div
              key={item.id}
              className="border-b pb-4"
            >

              <p className="text-xl font-bold">

                {item.caseType}

              </p>

              <p>

                👨‍⚖️
                {" "}
                {item.clientName}

              </p>

              <p>

                📁
                {" "}
                {item.caseNumber}

              </p>

            </div>

          ))}

        </div>

      </div>

    </div>
  );
}