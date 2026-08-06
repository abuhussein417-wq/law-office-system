import { useEffect, useState, useMemo } from "react";
import { collection, deleteDoc, doc, updateDoc, onSnapshot, query, orderBy, serverTimestamp, addDoc } from "firebase/firestore";
import Calendar from "react-calendar";
import "react-calendar/dist/Calendar.css";
import { db } from "../firebase";
import { useAuth } from "../context/AuthContext";
import { exportSessionsExcel } from "../utils/exportSessionsExcel";
import { useTranslation } from "react-i18next";
import jsPDF from "jspdf";
import autoTable from "jspdf-autotable";
import { logActivity } from "../utils/logActivity";
import {
  createGlobalNotification,
} from "../context/NotificationContext";

export default function Sessions() {
  const { role, user } = useAuth();
  const { t } = useTranslation();

  const [selectedDate, setSelectedDate] = useState(new Date());
  const [actionLoading, setActionLoading] = useState(false);
  const [date, setDate] = useState("");
  const [time, setTime] = useState("");
  const [notes, setNotes] = useState("");
  const [status, setStatus] = useState("قادمة");
  const [sessions, setSessions] = useState([]);
  const [cases, setCases] = useState([]);
  const [caseId, setCaseId] = useState("");
  const [search, setSearch] = useState("");
  const normalizedSearch = search.trim().toLowerCase();
  const [selectedCaseFilter, setSelectedCaseFilter] = useState("");
  const [selectedSession, setSelectedSession] = useState(null);
  const [formOpened, setFormOpened] = useState(false);

  const todayStr = useMemo(() => new Date().toISOString().split("T")[0], []);

  const stats = useMemo(() => {
    let today = 0, upcoming = 0, late = 0;
    for (const session of sessions) {
      if (session.date === todayStr) today++;
      else if (session.date > todayStr) upcoming++;
      else late++;
    }
    return { total: sessions.length, today, upcoming, late };
  }, [sessions, todayStr]);



  useEffect(() => {
    const unsubscribeSessions = onSnapshot(query(collection(db, "sessions"), orderBy("date", "asc")), (snapshot) => {
      setSessions(snapshot.docs.map((doc) => ({ id: doc.id, ...doc.data() })));
    });
    const unsubscribeCases = onSnapshot(query(collection(db, "cases"), orderBy("createdAt", "desc")), (snapshot) => {
      setCases(snapshot.docs.map((doc) => ({ id: doc.id, ...doc.data() })));
    });
    return () => { unsubscribeSessions(); unsubscribeCases(); };
  }, []);

  const addSession = async () => {
    if (actionLoading || !caseId || !date) return;
    setActionLoading(true);
    const selectedCase = cases.find((item) => item.id === caseId);
    if (!selectedCase) { setActionLoading(false); return; }

    try {
      const newSessionDoc = await addDoc(collection(db, "sessions"), { userId: user?.uid, caseId, clientId: selectedCase.clientId || "", clientName: selectedCase.clientName || selectedCase.client || "", caseNumber: selectedCase.caseNumber || "", court: selectedCase.court || "", date, time, status, notes, createdAt: serverTimestamp() });
      await logActivity({
  action: "CREATE_SESSION",
  user: user,
  entityType: "SESSION",
  targetId: newSessionDoc.id,
  targetName: selectedCase.caseNumber,
  details: {
    clientName:
      selectedCase.clientName ||
      selectedCase.client ||
      "",
    caseNumber:
      selectedCase.caseNumber || "",
    court:
      selectedCase.court || "",
    sessionDate: date,
    sessionTime: time,
    status,
  },
});

await createGlobalNotification({
  title: "جلسة جديدة",
  message: `تمت إضافة جلسة للقضية رقم ${selectedCase.caseNumber}`,
  type: "SESSION",
  targetId: newSessionDoc.id,
  priority: "normal",
  createdBy:
    user?.displayName ||
    user?.email ||
    "",
  createdById:
    user?.uid || "",
});


setCaseId("");
setDate("");
setTime("");
setNotes("");
setStatus("قادمة");
      alert(t("sessionAddedSuccessfully") || "تمت إضافة الجلسة بنجاح");
    } catch (error) { console.error(error); } finally { setActionLoading(false); }
  };

  const updateSessionStatus = async (id, newStatus) => {
    if (actionLoading) return;
    setActionLoading(true);
    try {
      const currentSession = sessions.find((s) => s.id === id);
      await updateDoc(doc(db, "sessions", id), { status: newStatus });
      await logActivity({
  action: "CHANGE_SESSION_STATUS",
  user: user,
  entityType: "SESSION",
  targetId: id,
  targetName: currentSession?.caseNumber,
  details: {
    clientName: currentSession?.clientName,
    sessionDate: currentSession?.date,
    sessionTime: currentSession?.time,
    oldStatus: currentSession?.status,
    newStatus,
  },
});
await createGlobalNotification({
  title: "تغيير حالة جلسة",
  message: `تم تغيير حالة جلسة القضية ${currentSession?.caseNumber} إلى ${newStatus}`,
  type: "SESSION",
  targetId: id,
  priority: "normal",
  createdBy:
    user?.displayName ||
    user?.email ||
    "",
  createdById:
    user?.uid || "",
});
    } catch (error) { console.error(error); } finally { setActionLoading(false); }
  };

  const deleteSession = async (session) => {
    if (actionLoading) return;
    setActionLoading(true);
    try {
      await logActivity({
  action: "DELETE_SESSION",
  user: user,
  entityType: "SESSION",
  targetId: session.id,
  targetName: session.caseNumber,
  details: {
    clientName: session.clientName,
    sessionDate: session.date,
    sessionTime: session.time,
    status: session.status,
  },
});

await createGlobalNotification({
  title: "حذف جلسة",
  message: `تم حذف جلسة القضية ${session.caseNumber}`,
  type: "SESSION",
  targetId: session.id,
  priority: "high",
  createdBy:
    user?.displayName ||
    user?.email ||
    "",
  createdById:
    user?.uid || "",
});
      await deleteDoc(doc(db, "sessions", session.id));
    } catch (error) { console.error(error); } finally { setActionLoading(false); }
  };

  const sessionsCountByDate = useMemo(() => {
    const map = {}; sessions.forEach((s) => s.date && (map[s.date] = (map[s.date] || 0) + 1));
    return map;
  }, [sessions]);

  const filteredSessions = useMemo(() => {
    return sessions.filter((item) => {
      const matchesSearch = (item.clientName || "").toLowerCase().includes(normalizedSearch) || (item.caseNumber || "").toString().toLowerCase().includes(normalizedSearch);
      const matchesCaseFilter = selectedCaseFilter ? item.caseId === selectedCaseFilter : true;
      return matchesSearch && matchesCaseFilter;
    }).sort((a, b) => new Date(a.date + "T" + (a.time || "00:00")) - new Date(b.date + "T" + (b.time || "00:00")));
  }, [sessions, normalizedSearch, selectedCaseFilter]);

  return (
    <div className="p-4 md:p-10 print:p-0" dir="rtl">
      <div className="print:hidden">
        <div className="grid grid-cols-1 md:grid-cols-4 gap-5 mb-10">
          <div className="bg-blue-100 p-6 rounded-3xl shadow"><h2 className="text-4xl font-bold text-gray-800">{stats.total}</h2><p className="text-gray-600">📅 {t("totalSessions")}</p></div>
          <div className="bg-green-100 p-6 rounded-3xl shadow"><h2 className="text-4xl font-bold text-gray-800">{stats.upcoming}</h2><p className="text-gray-600">🟢 {t("upcomingSessions")}</p></div>
          <div className="bg-yellow-100 p-6 rounded-3xl shadow"><h2 className="text-4xl font-bold text-gray-800">{stats.today}</h2><p className="text-gray-600">📆 {t("todaySessions")}</p></div>
          <div className="bg-red-100 p-6 rounded-3xl shadow"><h2 className="text-4xl font-bold text-gray-800">{stats.late}</h2><p className="text-gray-600">🔴 {t("lateSessions")}</p></div>
        </div>
        <div className="flex flex-wrap gap-4 mb-5 items-center justify-between">
          <div className="flex gap-4">
            <button onClick={async () => { await logActivity({
  action: "EXPORT_SESSIONS_EXCEL",
  user,
  entityType: "SESSION",
  targetName: "Sessions Excel",
});exportSessionsExcel(sessions); }} className="bg-green-600 hover:bg-green-700 transition text-white px-6 py-3 rounded-2xl">📊 Excel</button>
            <button onClick={async () => { await logActivity({ action: "EXPORT_SESSIONS_PDF", user: user, entityType: "SESSION", targetName: "Sessions PDF" }); const d = new jsPDF(); autoTable(d, { head: [["العميل", "رقم القضية", "التاريخ", "الحالة"]], body: filteredSessions.map(s => [s.clientName, s.caseNumber, s.date, s.status]) }); d.save("sessions.pdf"); }} className="bg-red-600 hover:bg-red-700 transition text-white px-6 py-3 rounded-2xl">📄 PDF</button>
          </div>
          <select value={selectedCaseFilter} onChange={(e) => setSelectedCaseFilter(e.target.value)} className="border p-3 rounded-2xl text-black bg-white md:w-64 w-full shadow-sm"><option value="">🔍 عرض جلسات كل القضايا</option>{cases.map((c) => <option key={c.id} value={c.id}>⚖️ قضية رقم: {c.caseNumber}</option>)}</select>
        </div>
        <div className="bg-white dark:bg-gray-900 p-10 rounded-3xl shadow mb-10 flex justify-center">
          <Calendar onChange={setSelectedDate} value={selectedDate} tileContent={({ date }) => {
            const f = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;
            const count = sessionsCountByDate[f] || 0;
            return count > 0 ? <div className="bg-red-500 text-white rounded-full w-5 h-5 flex items-center justify-center text-xs font-bold mx-auto mt-1 animate-pulse">{count}</div> : null;
          }} />
        </div>
        <div className="bg-white dark:bg-gray-900 p-8 rounded-3xl shadow mb-10 grid grid-cols-1 md:grid-cols-2 gap-5">
          <select
  value={caseId}
  onFocus={async () => {
    if (formOpened) return;

    setFormOpened(true);

    await logActivity({
      action: "OPEN_SESSION_FORM",
      user,
      entityType: "SESSION",
    });
  }}
  onChange={(e) => setCaseId(e.target.value)}
  className="border p-4 rounded-2xl text-black bg-white dark:bg-gray-800 dark:text-white"><option value="">{t("selectCase")}</option>{cases.map((item) => <option key={item.id} value={item.id}>⚖️ {item.caseNumber} - {item.clientName || item.client}</option>)}</select>
          <input type="date" value={date} onChange={(e) => setDate(e.target.value)} className="border p-4 rounded-2xl text-black bg-white dark:bg-gray-800 dark:text-white" />
          <input type="time" value={time} onChange={(e) => setTime(e.target.value)} className="border p-4 rounded-2xl text-black bg-white dark:bg-gray-800 dark:text-white" />
          <select value={status} onChange={(e) => setStatus(e.target.value)} className="border p-4 rounded-2xl text-black bg-white dark:bg-gray-800 dark:text-white"><option value="قادمة">{t("upcoming")}</option><option value="تمت">{t("completed")}</option><option value="مؤجلة">{t("postponed")}</option></select>
          <textarea placeholder={t("sessionNotes")} value={notes} onChange={(e) => setNotes(e.target.value)} className="border p-4 rounded-2xl md:col-span-2 text-black bg-white dark:bg-gray-800 dark:text-white" />
          <button disabled={actionLoading} onClick={addSession} className="bg-black hover:bg-gray-800 transition text-white py-4 rounded-2xl md:col-span-2 disabled:opacity-50">{t("addSession")}</button>
        </div>
      </div>
      <div className="grid grid-cols-1 md:grid-cols-2 gap-5">{filteredSessions.map((item) => (
        <div key={item.id} onClick={async () => {
  setSelectedSession(item);

  await logActivity({
    action: "VIEW_SESSION",
    user,
    entityType: "SESSION",
    targetId: item.id,
    targetName: item.caseNumber || "",
    details: {
      clientName: item.clientName || "",
      sessionDate: item.date || "",
      sessionTime: item.time || "",
      status: item.status || "",
      court: item.court || "",
    },
  });
}}
  className={`p-6 rounded-3xl shadow cursor-pointer border-r-8 ${
    item.status === "قادمة"
      ? "border-green-500"
      : item.status === "مؤجلة"
      ? "border-yellow-500"
      : "border-red-500"
  }`}
>
          <h2 className="text-2xl font-bold">
  {item.clientName}
</h2>

<p>
  ⚖️ {t("caseNumber")}: {item.caseNumber}
</p>

<p>📅 {item.date}</p>

<select
  value={item.status}
  onClick={(e) => e.stopPropagation()}
  onChange={(e) =>
    updateSessionStatus(item.id, e.target.value)
  }
  className="border p-2 rounded-lg mt-3"
>
  <option value="قادمة">قادمة</option>
  <option value="تمت">تمت</option>
  <option value="مؤجلة">مؤجلة</option>
</select>
          
          {role === "admin" && <button onClick={(e) => { e.stopPropagation(); if (window.confirm("هل تريد الحذف؟")) deleteSession(item); }} className="bg-red-500 text-white px-5 py-2 rounded-xl mt-5">{t("delete")}</button>}
        </div>
      ))}</div>
    </div>
  );
}