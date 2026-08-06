import {
  useEffect,
  useState,
} from "react";

import {
  collection,
  getDocs,
  addDoc,
  serverTimestamp,
} from "firebase/firestore";
import {
  db,
} from "../firebase";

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
import { useTranslation } from "react-i18next";
import i18n from "../i18n";

export default function AIAnalytics() {
const { t } = useTranslation();
const [loading, setLoading] = useState(true);
  const [history, setHistory] =
  
    useState([]);
const getHistory = async () => {
  setLoading(true);

  const data = await getDocs(
    collection(db, "ai_history")
  );

  setHistory(
    data.docs.map((doc) => ({
      ...doc.data(),
      id: doc.id,
    }))
  );

  await addDoc(
    collection(db, "activity_logs"),
    {
      action: "VIEW_AI_ANALYTICS",
      entityType: "AI",
      targetName: "AI Analytics",
      createdAt: serverTimestamp(),
    }
  );

  setLoading(false);
};
  useEffect(() => {

    getHistory();

  }, []);

  
  // تحليل المستخدمين

  const usersMap = {};

  history.forEach((item) => {

    usersMap[item.user] =
      (usersMap[item.user] || 0) + 1;
  });

  const usersData =
    Object.keys(usersMap).map(
      (key) => ({
        name: key,
        usage: usersMap[key],
      })
    );

  // تحليل الموديلات

  const modelsMap = {};

  history.forEach((item) => {

    modelsMap[item.model] =
      (modelsMap[item.model] || 0) + 1;
  });

  const modelsData =
    Object.keys(modelsMap).map(
      (key) => ({
        name: key,
        value: modelsMap[key],
      })
    );

  const COLORS = [
    "#000000",
    "#555555",
    "#999999",
    "#cccccc",
  ];

if (loading) {
  return (
    <div className="p-10 text-center text-xl">
      جاري تحميل التحليلات...
    </div>
  );
}
  return (

    <div
      className="p-10"
      dir={
        i18n.language === "ar"
          ? "rtl"
          : "ltr"
      }
    >

      <h1 className="text-5xl font-bold mb-10">

        📊 {t("aiAnalytics")}

      </h1>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-5 mb-10">

        <div className="bg-white dark:bg-gray-900 p-8 rounded-3xl shadow">

          <h2 className="text-2xl font-bold mb-3">

{t("totalUsage")}
          </h2>

          <p className="text-5xl font-bold">

            {history.length}

          </p>

        </div>

        <div className="bg-white dark:bg-gray-900 p-8 rounded-3xl shadow">

          <h2 className="text-2xl font-bold mb-3">

{t("usersCount")}
          </h2>

          <p className="text-5xl font-bold">

            {usersData.length}

          </p>

        </div>

        <div className="bg-white dark:bg-gray-900 p-8 rounded-3xl shadow">

          <h2 className="text-2xl font-bold mb-3">

           {t("modelsCount")}

          </h2>

          <p className="text-5xl font-bold">

            {modelsData.length}

          </p>

        </div>

      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-10">

        <div className="bg-white dark:bg-gray-900 p-8 rounded-3xl shadow">

          <h2 className="text-3xl font-bold mb-5">

            👤 {t("usersUsage")}

          </h2>

          <ResponsiveContainer
            width="100%"
            height={400}
          >

            <BarChart
              data={usersData}
            >

              <XAxis dataKey="name" />

              <YAxis />

              <Tooltip />

              <Bar
                dataKey="usage"
                fill="#000"
              />

            </BarChart>

          </ResponsiveContainer>

        </div>

        <div className="bg-white dark:bg-gray-900 p-8 rounded-3xl shadow">

          <h2 className="text-3xl font-bold mb-5">

🧠 {t("modelsUsage")}
          </h2>

          <ResponsiveContainer
            width="100%"
            height={400}
          >

            <PieChart>

              <Pie
                data={modelsData}
                dataKey="value"
                nameKey="name"
                outerRadius={150}
                label
              >

                {modelsData.map(
                  (
                    entry,
                    index
                  ) => (

                    <Cell
                      key={index}
                      fill={
                        COLORS[
                          index %
                            COLORS.length
                        ]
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

    </div>
  );
}