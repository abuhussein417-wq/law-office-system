import { useEffect, useState, useMemo, useRef } from "react";
import { collection, onSnapshot } from "firebase/firestore";
import { db } from "../firebase";
import { useTranslation } from "react-i18next";
import i18n from "../i18n";
import { useNavigate } from "react-router-dom";
import { logActivity } from "../utils/logActivity";
import { auth } from "../firebase";

export default function Search() {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const lastSearchRef = useRef("");
  
  const [search, setSearch] = useState("");
  const [searchTerm, setSearchTerm] = useState(""); // للـ Debounce
  const [filterType, setFilterType] = useState("all");

  const [clients, setClients] = useState([]);
  const [cases, setCases] = useState([]);
  const [sessions, setSessions] = useState([]);
  const [tasks, setTasks] = useState([]);
  const [files, setFiles] = useState([]);
  const [logs, setLogs] = useState([]);

  const [loaded, setLoaded] = useState({
    clients: false, cases: false, sessions: false, tasks: false, files: false, logs: false,
  });

  const loading = !loaded.clients || !loaded.cases || !loaded.sessions || !loaded.tasks || !loaded.files || !loaded.logs;

  // Debounce للبحث
  useEffect(() => {
    const timer = setTimeout(() => {
      setSearchTerm(search);
    }, 300);
    return () => clearTimeout(timer);
  }, [search]);

  // Log search activity
  useEffect(() => {
    if (
      searchTerm.trim() &&
      searchTerm !== lastSearchRef.current
    ) {
      lastSearchRef.current = searchTerm;

      logActivity({
        action: "GLOBAL_SEARCH",
        user: auth.currentUser,
        entityType: "SEARCH",
        targetName: searchTerm,
      });
    }
  }, [searchTerm]);

  // Load collections from Firebase
  useEffect(() => {
    const collectionsConfig = [
      { name: "clients", setter: setClients, key: "clients" },
      { name: "cases", setter: setCases, key: "cases" },
      { name: "sessions", setter: setSessions, key: "sessions" },
      { name: "tasks", setter: setTasks, key: "tasks" },
      { name: "caseFiles", setter: setFiles, key: "files" },
      { name: "activity_logs", setter: setLogs, key: "logs" },
    ];

    const unsubs = collectionsConfig.map((col) =>
      onSnapshot(collection(db, col.name), (snap) => {
        col.setter(snap.docs.map((d) => ({ ...d.data(), id: d.id, _collection: col.key })));
        setLoaded((prev) => ({ ...prev, [col.key]: true }));
      })
    );
    return () => unsubs.forEach((unsub) => unsub());
  }, []);

  const allData = useMemo(
    () => [
      ...clients,
      ...cases,
      ...sessions,
      ...tasks,
      ...files,
      ...logs,
    ],
    [clients, cases, sessions, tasks, files, logs]
  );

  const filteredResults = useMemo(() => {
    let results = allData;
    if (filterType !== "all") results = results.filter((item) => item._collection === filterType);
    if (!searchTerm.trim()) return [];

    const term = searchTerm.toLowerCase();
    return results
      .filter((item) => {
        const searchableText = [
          item.name, item.title, item.client, item.clientName, item.description,
          item.notes, item.subject, item.fileName, item.status, item.court,
          item.caseNumber, item.phone, item.email, item.date,
          item.action, item.targetName, item.userName, item.entityType
        ]
          .filter(Boolean)
          .join(" ")
          .toLowerCase();
        return searchableText.includes(term);
      })
      .sort((a, b) => (b.date || "").localeCompare(a.date || ""));
  }, [allData, searchTerm, filterType]);

  const getCollectionLabel = (type) => {
    const labels = { clients: "العملاء", cases: "القضايا", sessions: "الجلسات", tasks: "المهام", files: "الملفات", logs: "السجلات" };
    return labels[type] || "غير معروف";
  };

  const openResult = async (item) => {
    await logActivity({
      action: "GLOBAL_SEARCH_OPEN_RESULT",
      user: auth.currentUser,
      entityType: item._collection.toUpperCase(),
      targetId: item.id,
      targetName:
        item.name ||
        item.title ||
        item.caseNumber ||
        "",
    });

    const routes = {
      clients: "/clients",
      cases: "/cases",
      sessions: "/sessions",
      tasks: "/tasks",
      files: "/casefiles",
    };

    if (routes[item._collection]) {
      navigate(routes[item._collection]);
    }
  };

  if (loading) {
    return (
      <div className="p-10 text-center text-2xl dark:text-white">
        ⏳ جاري تحميل بيانات البحث...
      </div>
    );
  }

  return (
    <div
      className="min-h-screen bg-gray-100 dark:bg-gray-950 p-6"
      dir={i18n.language === "ar" ? "rtl" : "ltr"}
    >
      <div className="max-w-5xl mx-auto">
        <h1 className="text-3xl font-bold text-center mb-6 dark:text-white">
          🔍 {t("globalSearch")}
        </h1>

        {/* Search Box */}
        <div className="bg-white dark:bg-gray-900 rounded-2xl p-5 shadow mb-6">
          <input
            type="text"
            placeholder={t("searchSystem")}
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full p-4 rounded-xl border border-gray-300 dark:border-gray-700 bg-white dark:bg-gray-800 text-black dark:text-white"
          />

          <div className="mt-4 flex flex-wrap gap-2">
            <button
              onClick={() => setFilterType("all")}
              className={`px-4 py-2 rounded-lg ${
                filterType === "all"
                  ? "bg-indigo-600 text-white"
                  : "bg-gray-200 dark:bg-gray-700 dark:text-gray-300"
              }`}
            >
              الكل
            </button>

            <button
              onClick={() => setFilterType("clients")}
              className={`px-4 py-2 rounded-lg ${
                filterType === "clients"
                  ? "bg-indigo-600 text-white"
                  : "bg-gray-200 dark:bg-gray-700 dark:text-gray-300"
              }`}
            >
              👤 العملاء
            </button>

            <button
              onClick={() => setFilterType("cases")}
              className={`px-4 py-2 rounded-lg ${
                filterType === "cases"
                  ? "bg-indigo-600 text-white"
                  : "bg-gray-200 dark:bg-gray-700 dark:text-gray-300"
              }`}
            >
              ⚖️ القضايا
            </button>

            <button
              onClick={() => setFilterType("sessions")}
              className={`px-4 py-2 rounded-lg ${
                filterType === "sessions"
                  ? "bg-indigo-600 text-white"
                  : "bg-gray-200 dark:bg-gray-700 dark:text-gray-300"
              }`}
            >
              📅 الجلسات
            </button>

            <button
              onClick={() => setFilterType("tasks")}
              className={`px-4 py-2 rounded-lg ${
                filterType === "tasks"
                  ? "bg-indigo-600 text-white"
                  : "bg-gray-200 dark:bg-gray-700 dark:text-gray-300"
              }`}
            >
              ✅ المهام
            </button>

            <button
              onClick={() => setFilterType("files")}
              className={`px-4 py-2 rounded-lg ${
                filterType === "files"
                  ? "bg-indigo-600 text-white"
                  : "bg-gray-200 dark:bg-gray-700 dark:text-gray-300"
              }`}
            >
              📄 الملفات
            </button>

            <button
              onClick={() => setFilterType("logs")}
              className={`px-4 py-2 rounded-lg ${
                filterType === "logs"
                  ? "bg-indigo-600 text-white"
                  : "bg-gray-200 dark:bg-gray-700 dark:text-gray-300"
              }`}
            >
              📜 السجلات
            </button>
          </div>
        </div>

        {/* Result Count */}
        {searchTerm.trim() && (
          <div className="mb-4 text-gray-600 dark:text-gray-300">
            عدد النتائج: {filteredResults.length}
          </div>
        )}

        {/* Results */}
        <div className="space-y-3">
          {filteredResults.map((item) => (
            <div
              key={`${item._collection}-${item.id}`}
              onClick={() => openResult(item)}
              className="bg-white dark:bg-gray-900 rounded-xl p-5 shadow hover:shadow-lg cursor-pointer transition border border-gray-200 dark:border-gray-800"
            >
              <div className="flex justify-between items-center">
                <h2 className="font-bold text-lg dark:text-white">
                  {item._collection === "clients"
                    ? "👤"
                    : item._collection === "cases"
                    ? "⚖️"
                    : item._collection === "sessions"
                    ? "📅"
                    : item._collection === "tasks"
                    ? "✅"
                    : item._collection === "logs"
                    ? "📜"
                    : "📄"}{" "}
                  {item.name ||
                    item.title ||
                    item.caseNumber ||
                    item.fileName ||
                    "بدون عنوان"}
                </h2>

                <span className="text-sm text-indigo-600 dark:text-indigo-400 font-bold">
                  {getCollectionLabel(item._collection)}
                </span>
              </div>

              <p className="text-gray-500 dark:text-gray-400 mt-2 line-clamp-2">
                {item.description ||
                  item.notes ||
                  item.subject ||
                  item.status ||
                  item.court ||
                  "لا يوجد وصف"}
              </p>
            </div>
          ))}
        </div>

        {searchTerm.trim() && filteredResults.length === 0 && (
          <div className="text-center py-12 text-gray-500 dark:text-gray-400">
            😔 لا توجد نتائج
          </div>
        )}
      </div>
    </div>
  );
}