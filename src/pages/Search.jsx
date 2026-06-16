import { useEffect, useState, useMemo, useRef } from "react";
import { collection, onSnapshot, query, orderBy, limit } from "firebase/firestore";
import { db, auth } from "../firebase";
import { useTranslation } from "react-i18next";
import { useNavigate } from "react-router-dom";
import { logActivity } from "../utils/logActivity";

export default function Search() {
  const { t, i18n } = useTranslation();
  const navigate = useNavigate();
  const lastSearchRef = useRef("");
  
  const [search, setSearch] = useState("");
  const [searchTerm, setSearchTerm] = useState("");
  const [filterType, setFilterType] = useState("all");
  const [data, setData] = useState({ clients: [], cases: [], sessions: [], tasks: [], files: [], logs: [] });
  const [loaded, setLoaded] = useState({ clients: false, cases: false, sessions: false, tasks: false, files: false, logs: false });

  const loading = !Object.values(loaded).every(Boolean);

  useEffect(() => {
    const timer = setTimeout(() => setSearchTerm(search), 300);
    return () => clearTimeout(timer);
  }, [search]);

  useEffect(() => {
    if (searchTerm.trim().length >= 3 && searchTerm !== lastSearchRef.current && auth.currentUser) {
      lastSearchRef.current = searchTerm;
      logActivity({ action: "GLOBAL_SEARCH", user: auth.currentUser, entityType: "SEARCH", targetName: searchTerm });
    }
  }, [searchTerm]);

  useEffect(() => {
    const collectionsConfig = [
      { key: "clients", name: "clients" },
      { key: "cases", name: "cases" },
      { key: "sessions", name: "sessions" },
      { key: "tasks", name: "tasks" },
      { key: "files", name: "caseFiles" },
      { key: "logs", name: "activity_logs", query: query(collection(db, "activity_logs"), orderBy("createdAt", "desc"), limit(500)) },
    ];

    const unsubs = collectionsConfig.map((col) => {
      const source = col.query || collection(db, col.name);
      return onSnapshot(source, (snap) => {
        const processed = snap.docs.map((doc) => {
          const d = doc.data();
          const searchable = [
            d.name, d.title, d.clientName, d.caseNumber, d.fileName, d.description, 
            d.notes, d.phone, d.email, d.court, d.status, d.action, 
            d.targetName, d.userName, d.entityType, d.date
          ].filter(Boolean).join(" ").toLowerCase();
          
          const sortDate = d.createdAt?.seconds || (d.date ? new Date(d.date).getTime() / 1000 : 0);
          
          return { ...d, id: doc.id, _collection: col.key, _search: searchable, _sortDate: sortDate };
        });
        setData((prev) => ({ ...prev, [col.key]: processed }));
        setLoaded((prev) => ({ ...prev, [col.key]: true }));
      });
    });
    return () => unsubs.forEach((unsub) => unsub());
  }, []);

  const allData = useMemo(() => [
    ...data.clients, ...data.cases, ...data.sessions, ...data.tasks, ...data.files, ...data.logs
  ], [data.clients, data.cases, data.sessions, data.tasks, data.files, data.logs]);

  const filteredResults = useMemo(() => {
    if (!searchTerm.trim()) return [];
    // تحسين إضافي بـ trim()
    const term = searchTerm.trim().toLowerCase();
    return allData
      .filter((item) => (filterType === "all" || item._collection === filterType) && item._search.includes(term))
      .sort((a, b) => b._sortDate - a._sortDate);
  }, [allData, searchTerm, filterType]);

  const openResult = async (item) => {
    if (auth.currentUser) {
      await logActivity({ action: "GLOBAL_SEARCH_OPEN_RESULT", user: auth.currentUser, entityType: item._collection.toUpperCase(), targetId: item.id, targetName: item.name || item.caseNumber || "" });
    }
    const routes = { clients: "/clients", cases: "/cases", sessions: "/sessions", tasks: "/tasks", files: "/casefiles", logs: "/activity" };
    if (routes[item._collection]) navigate(routes[item._collection]);
  };

  const getCollectionLabel = (type) => {
    const labels = { clients: "العملاء", cases: "القضايا", sessions: "الجلسات", tasks: "المهام", files: "الملفات", logs: "السجلات" };
    return labels[type] || "غير معروف";
  };

  if (loading) {
    return <div className="p-10 text-center text-2xl dark:text-white">⏳ جاري تهيئة نظام البحث...</div>;
  }

  return (
    <div className="min-h-screen bg-gray-100 dark:bg-gray-950 p-6" dir={i18n.language.startsWith("ar") ? "rtl" : "ltr"}>
      <div className="max-w-5xl mx-auto">
        <h1 className="text-3xl font-bold text-center mb-6 dark:text-white">🔍 {t("globalSearch")}</h1>
        <div className="bg-white dark:bg-gray-900 rounded-2xl p-5 shadow mb-6">
          <input type="text" placeholder={t("searchSystem")} value={search} onChange={(e) => setSearch(e.target.value)} className="w-full p-4 rounded-xl border border-gray-300 dark:border-gray-700 bg-white dark:bg-gray-800 text-black dark:text-white" />
          <div className="mt-4 flex flex-wrap gap-2">
            {["all", "clients", "cases", "sessions", "tasks", "files", "logs"].map((type) => (
              <button key={type} onClick={() => setFilterType(type)} className={`px-4 py-2 rounded-lg ${filterType === type ? "bg-indigo-600 text-white" : "bg-gray-200 dark:bg-gray-700 dark:text-gray-300"}`}>
                {type === "all" ? "الكل" : getCollectionLabel(type)}
              </button>
            ))}
          </div>
        </div>
        {searchTerm.trim() && <div className="mb-4 text-gray-600 dark:text-gray-300">عدد النتائج: {filteredResults.length}</div>}
        <div className="space-y-3">
          {filteredResults.map((item) => (
            <div key={`${item._collection}-${item.id}`} onClick={() => openResult(item)} className="bg-white dark:bg-gray-900 rounded-xl p-5 shadow hover:shadow-lg cursor-pointer transition border border-gray-200 dark:border-gray-800">
              <div className="flex justify-between items-center">
                <h2 className="font-bold text-lg dark:text-white">{item.name || item.title || item.caseNumber || item.fileName || "بدون عنوان"}</h2>
                <span className="text-sm text-indigo-600 dark:text-indigo-400 font-bold">{getCollectionLabel(item._collection)}</span>
              </div>
              <p className="text-gray-500 dark:text-gray-400 mt-2 line-clamp-2">{item.description || item.notes || item.subject || "لا يوجد وصف"}</p>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}