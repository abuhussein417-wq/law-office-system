import { useEffect, useState, useMemo } from "react";
import {
  collection,
  addDoc,
  getDocs,
  deleteDoc,
  doc,
  updateDoc,
} from "firebase/firestore";
import Calendar from "react-calendar";
import "react-calendar/dist/Calendar.css";
import { db } from "../firebase";
import { useAuth } from "../context/AuthContext";
import { exportSessionsExcel } from "../utils/exportSessionsExcel";
import { useTranslation } from "react-i18next";
import jsPDF from "jspdf";
import autoTable from "jspdf-autotable";
import { logActivity } from "../utils/logActivity";


export default function Sessions() {
  const { role, currentUser } = useAuth(); 
  const { t } = useTranslation();
  
  // States
  const [selectedDate, setSelectedDate] = useState(new Date());
  const [date, setDate] = useState("");
  const [time, setTime] = useState("");
  const [notes, setNotes] = useState("");
  const [status, setStatus] = useState("قادمة");
  const [sessions, setSessions] = useState([]);
  const [cases, setCases] = useState([]);
  const [caseId, setCaseId] = useState("");
  const [search, setSearch] = useState("");
  const [selectedCaseFilter, setSelectedCaseFilter] = useState("");
  
  // النافذة المنبثقة لبيانات الجلسة المحددة
  const [selectedSession, setSelectedSession] = useState(null);

  const sessionsRef = collection(db, "sessions");

  

  // Fetch Data
  const getSessions = async () => {
    try {
      const data = await getDocs(sessionsRef);
      setSessions(data.docs.map((doc) => ({ ...doc.data(), id: doc.id })));
    } catch (error) {
      console.error("Error fetching sessions: ", error);
    }
  };

  const getCases = async () => {
    try {
      const data = await getDocs(collection(db, "cases"));
      setCases(data.docs.map((doc) => ({ id: doc.id, ...doc.data() })));
    } catch (error) {
      console.error("Error fetching cases: ", error);
    }
  };

  useEffect(() => {
    getSessions();
    getCases();
  }, []);

  // التحسين 2: إشعار الجلسات اليومية باستخدام localStorage لمنع التكرار عند الـ Refresh
  useEffect(() => {
    if (sessions.length > 0) {
      const todayStr = new Date().toISOString().split("T")[0];
      const hasBeenNotifiedToday = localStorage.getItem(`notified_${todayStr}`);
      
      if (!hasBeenNotifiedToday) {
        const todayList = sessions.filter((s) => s.date === todayStr);
        if (todayList.length > 0) {
          alert(`🔔 لديك ${todayList.length} جلسة/جلسات مبرمجة لليوم!`);
          localStorage.setItem(`notified_${todayStr}`, "true");
        }
      }
    }
  }, [sessions]);

  useEffect(() => {
  if (!selectedSession) return;

  logActivity({
    action: "VIEW_SESSION",
    user: currentUser,
    entityType: "SESSION",
    targetId: selectedSession.id,
    targetName: selectedSession.caseNumber || "",
  });
}, [selectedSession]);

  // Actions
  const addSession = async () => {
    if (!caseId || !date) return;
    const selectedCase = cases.find((item) => item.id === caseId);
    if (!selectedCase) return;

    try {
      const newSessionDoc = await addDoc(sessionsRef, {
        userId: currentUser?.uid,
        caseId,
        clientId: selectedCase.clientId || "",
        clientName: selectedCase.clientName || selectedCase.client || "",
        caseNumber: selectedCase.caseNumber || "",
        court: selectedCase.court || "",
        date,
        time,
        status,
        notes,
        fileUrl: "", 
        fileName: "",
        createdAt: new Date(),
      });

     await logActivity({
  action: "CREATE_SESSION",
  user: currentUser,
  entityType: "SESSION",
  targetId: newSessionDoc.id,
  targetName: selectedCase.caseNumber,
  details: {
    date,
    time,
    court: selectedCase.court,
  },
});
      setCaseId("");
      setDate("");
      setTime("");
      setNotes("");
      setStatus("قادمة");
      getSessions();
      alert(`✅ ${t("sessionAddedSuccessfully") || "تمت إضافة الجلسة بنجاح"}`);
    } catch (error) {
      console.error("Error adding session: ", error);
    }
  };

  const updateSessionStatus = async (id, newStatus) => {
    try {
      const sessionDoc = doc(db, "sessions", id);
      await updateDoc(sessionDoc, { status: newStatus });
      
      const currentSession = sessions.find((s) => s.id === id);

await logActivity({
  action: "UPDATE_SESSION",
  user: currentUser,
  entityType: "SESSION",
  targetId: id,
  targetName: currentSession?.caseNumber || "",
  details: {
    oldStatus: currentSession?.status,
    newStatus,
  },
});
      
      getSessions();
    } catch (error) {
      console.error("Error updating status: ", error);
    }
  };

  // التحسين 1: تسجيل الحركة في السجل *قبل* حذف الوثيقة لضمان الاحتفاظ بـ الـ ID
 const deleteSession = async (session) => {
  try {
    await logActivity({
      action: "DELETE_SESSION",
      user: currentUser,
      entityType: "SESSION",
      targetId: session.id,
      targetName: session.caseNumber || "",
      details: {
        date: session.date,
        status: session.status,
      },
    });

    await deleteDoc(doc(db, "sessions", session.id));

    getSessions();
  } catch (error) {
    console.error("Error deleting session:", error);
  }
};
  const printSession = () => {
    window.print();
  };

  const exportPDF = () => {
    const docPdf = new jsPDF();
    autoTable(docPdf, {
      head: [["العميل", "رقم القضية", "التاريخ", "الحالة"]],
      body: filteredSessions.map((s) => [s.clientName, s.caseNumber, s.date, s.status]),
    });
    docPdf.save("sessions-report.pdf");
  };

  const localToday = new Date();
  const todayStr = `${localToday.getFullYear()}-${String(localToday.getMonth() + 1).padStart(2, "0")}-${String(localToday.getDate()).padStart(2, "0")}`;

  const filteredSessions = useMemo(() => {
    return sessions
      .filter((item) => {
        const matchesSearch = 
          (item.clientName || "").toLowerCase().includes(search.toLowerCase()) ||
          (item.caseNumber || "").toString().includes(search);
        const matchesCaseFilter = selectedCaseFilter ? item.caseId === selectedCaseFilter : true;
        return matchesSearch && matchesCaseFilter;
      })
      .sort((a, b) => new Date(a.date + "T" + (a.time || "00:00")) - new Date(b.date + "T" + (b.time || "00:00")));
  }, [sessions, search, selectedCaseFilter]);

  const stats = useMemo(() => {
    return {
      total: sessions.length,
      today: sessions.filter((s) => s.date === todayStr).length,
      upcoming: sessions.filter((s) => s.date > todayStr).length,
      late: sessions.filter((s) => s.date < todayStr).length,
    };
  }, [sessions, todayStr]);

  return (
    <div className="p-4 md:p-10 print:p-0" dir="rtl">
      <div className="print:hidden">
        {/* بطاقات الإحصائيات */}
        <div className="grid grid-cols-1 md:grid-cols-4 gap-5 mb-10">
          <div className="bg-blue-100 p-6 rounded-3xl shadow">
            <h2 className="text-4xl font-bold text-gray-800">{stats.total}</h2>
            <p className="text-gray-600">📅 {t("totalSessions")}</p>
          </div>
          <div className="bg-green-100 p-6 rounded-3xl shadow">
            <h2 className="text-4xl font-bold text-gray-800">{stats.upcoming}</h2>
            <p className="text-gray-600">🟢 {t("upcomingSessions")}</p>
          </div>
          <div className="bg-yellow-100 p-6 rounded-3xl shadow">
            <h2 className="text-4xl font-bold text-gray-800">{stats.today}</h2>
            <p className="text-gray-600">📆 {t("todaySessions")}</p>
          </div>
          <div className="bg-red-100 p-6 rounded-3xl shadow">
            <h2 className="text-4xl font-bold text-gray-800">{stats.late}</h2>
            <p className="text-gray-600">🔴 {t("lateSessions")}</p>
          </div>
        </div>

        {/* أزرار التصدير والفلترة */}
        <div className="flex flex-wrap gap-4 mb-5 items-center justify-between">
          <div className="flex gap-4">
            <button
              onClick={() => {
                logActivity({
                  action: "EXPORT_SESSIONS_EXCEL",
                  user: currentUser,
                  entityType: "SESSION",
                  targetName: "Sessions Excel",
                });

                exportSessionsExcel(sessions);
              }}
              className="bg-green-600 hover:bg-green-700 transition text-white px-6 py-3 rounded-2xl"
            >
              📊 Excel
            </button>
            <button
              onClick={() => {
                logActivity({
                  action: "EXPORT_SESSIONS_PDF",
                  user: currentUser,
                  entityType: "SESSION",
                  targetName: "Sessions PDF",
                });

                exportPDF();
              }}
              className="bg-red-600 hover:bg-red-700 transition text-white px-6 py-3 rounded-2xl"
            >
              📄 PDF
            </button>
          </div>
          
          <select
            value={selectedCaseFilter}
            onChange={(e) => setSelectedCaseFilter(e.target.value)}
            className="border p-3 rounded-2xl text-black bg-white dark:bg-gray-800 dark:text-white md:w-64 w-full shadow-sm"
          >
            <option value="">🔍 عرض جلسات كل القضايا</option>
            {cases.map((c) => (
              <option key={c.id} value={c.id}>⚖️ قضية رقم: {c.caseNumber}</option>
            ))}
          </select>
        </div>

        {/* قسم التقويم الرقمي */}
        <div className="bg-white dark:bg-gray-900 p-10 rounded-3xl shadow mb-10">
          <h2 className="text-3xl font-bold mb-10 text-gray-800 dark:text-white">📅 {t("calendar")}</h2>
          <div className="flex justify-center">
            <Calendar 
              onChange={setSelectedDate} 
              value={selectedDate} 
              className="rounded-xl border-gray-200"
              tileContent={({ date }) => {
                const formattedDate = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;
                const count = sessions.filter((s) => s.date === formattedDate).length;
                return count > 0 ? (
                  <div className="bg-red-500 text-white rounded-full w-5 h-5 flex items-center justify-center text-xs font-bold mx-auto mt-1 animate-pulse">
                    {count}
                  </div>
                ) : null;
              }}
            />
          </div>
        </div>

        {/* نموذج إضافة جلسة جديدة */}
        <div className="bg-white dark:bg-gray-900 p-8 rounded-3xl shadow mb-10 grid grid-cols-1 md:grid-cols-2 gap-5">
          <select
            value={caseId}
            onChange={(e) => setCaseId(e.target.value)}
            className="border p-4 rounded-2xl text-black bg-white dark:bg-gray-800 dark:text-white"
          >
            <option value="">{t("selectCase")}</option>
            {cases.map((item) => (
              <option key={item.id} value={item.id}>
                ⚖️ {item.caseNumber} - {item.clientName || item.client}
              </option>
            ))}
          </select>
          <input type="date" value={date} onChange={(e) => setDate(e.target.value)} className="border p-4 rounded-2xl text-black bg-white dark:bg-gray-800 dark:text-white" />
          <input type="time" value={time} onChange={(e) => setTime(e.target.value)} className="border p-4 rounded-2xl text-black bg-white dark:bg-gray-800 dark:text-white" />
          <select value={status} onChange={(e) => setStatus(e.target.value)} className="border p-4 rounded-2xl text-black bg-white dark:bg-gray-800 dark:text-white">
            <option value="قادمة">{t("upcoming")}</option>
            <option value="تمت">{t("completed")}</option>
            <option value="مؤجلة">{t("postponed")}</option>
          </select>
          <textarea placeholder={t("sessionNotes")} value={notes} onChange={(e) => setNotes(e.target.value)} className="border p-4 rounded-2xl md:col-span-2 text-black bg-white dark:bg-gray-800 dark:text-white" />
          <button onClick={addSession} className="bg-black hover:bg-gray-800 dark:bg-blue-600 dark:hover:bg-blue-700 transition text-white py-4 rounded-2xl md:col-span-2">
            {t("addSession")}
          </button>
        </div>

        {/* حقل البحث */}
        <input type="text" placeholder={t("searchSession")} value={search} onChange={(e) => setSearch(e.target.value)} className="w-full border p-4 rounded-2xl mb-5 text-black bg-white dark:bg-gray-800 dark:text-white" />
      </div>

      {/* شبكة الجلسات */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-5 print:grid-cols-1">
        {filteredSessions.map((item) => (
          <div 
            key={item.id} 
            onClick={() => setSelectedSession(item)}
            className={`p-6 rounded-3xl shadow flex flex-col justify-between bg-white dark:bg-gray-900 border-r-8 transition-all duration-300 cursor-pointer hover:scale-[1.01] ${
              item.status === "قادمة" ? "border-green-500" : 
              item.status === "مؤجلة" ? "border-yellow-500" : "border-red-500"
            }`}
          >
            <div>
              <p className="font-bold mb-2 text-gray-500 dark:text-gray-400">⚖️ {t("caseNumber")}: {item.caseNumber}</p>
              <h2 className="text-2xl font-bold mb-3 text-gray-800 dark:text-white">{item.clientName}</h2>
              <p className="text-gray-600 dark:text-gray-300">🏛 {t("court")}: {item.court}</p>
              <p className="text-gray-600 dark:text-gray-300">📅 {t("date")}: {item.date}</p>
              <p className="text-gray-600 dark:text-gray-300">⏰ {t("time")}: {item.time || "غير محدد"}</p>
              
              <div className="mt-3 flex items-center gap-2 print:hidden">
                <span className="text-sm font-medium text-gray-500 dark:text-gray-400">📌 الحالة:</span>
                <select
                  value={item.status}
                  onClick={(e) => e.stopPropagation()} 
                  onChange={(e) => updateSessionStatus(item.id, e.target.value)}
                  className="border p-2 rounded-xl text-sm bg-gray-50 dark:bg-gray-800 font-bold text-black dark:text-white"
                >
                  <option value="قادمة">{t("upcoming")}</option>
                  <option value="تمت">{t("completed")}</option>
                  <option value="مؤجلة">{t("postponed")}</option>
                </select>
              </div>
            </div>
            
            {role === "admin" && (
              <button
                onClick={(e) => {
                  e.stopPropagation(); 
                  if (window.confirm(t("confirmDeleteSession") || "هل تريد حذف الجلسة نهائياً؟")) deleteSession(item);
                }}
                className="bg-red-500 hover:bg-red-600 transition text-white px-5 py-2 rounded-xl mt-5 self-start print:hidden"
              >
                {t("delete")}
              </button>
            )}
          </div>
        ))}
      </div>

      {/* نافذة تفاصيل الجلسة المنبثقة (Modal) */}
      {selectedSession && (
        
        <div className="fixed inset-0 bg-black/50 backdrop-blur-sm flex justify-center items-center z-50 print:relative print:bg-transparent print:p-0">
          <div className="bg-white dark:bg-gray-900 p-8 rounded-3xl w-[95%] md:w-[700px] max-h-[90vh] overflow-auto shadow-2xl print:shadow-none print:w-full print:max-h-full">
            
            <div className="flex justify-between items-center mb-6 print:hidden">
              <h2 className="text-2xl font-bold text-gray-800 dark:text-white">📅 تفاصيل الجلسة</h2>
              <button onClick={() => setSelectedSession(null)} className="text-red-500 text-3xl hover:scale-110 transition">✖</button>
            </div>

            <div className="space-y-4 text-gray-700 dark:text-gray-200">
              <p className="text-lg"><strong>👤 العميل:</strong> {selectedSession.clientName}</p>
              <p className="text-lg"><strong>⚖️ رقم القضية:</strong> {selectedSession.caseNumber}</p>
              <p className="text-lg"><strong>🏛 المحكمة:</strong> {selectedSession.court}</p>
              <p className="text-lg"><strong>📅 التاريخ:</strong> {selectedSession.date}</p>
              <p className="text-lg"><strong>⏰ الوقت:</strong> {selectedSession.time || "غير محدد"}</p>
              <p className="text-lg"><strong>📌 الحالة:</strong> {selectedSession.status}</p>
              
              <div className="mt-4">
                <strong className="block mb-2">📝 الملاحظات:</strong>
                <div className="bg-gray-100 dark:bg-gray-800 p-4 rounded-xl text-gray-800 dark:text-gray-100">
                  {selectedSession.notes || "لا توجد ملاحظات لهذه الجلسة."}
                </div>
              </div>

              {/* المرفقات والمستندات */}
              {selectedSession.fileUrl && (
                <div className="mt-6 border-t pt-4 print:hidden">
                  <h3 className="font-bold mb-3 flex items-center gap-2">📎 المستندات المرفقة:</h3>
                  <a href={selectedSession.fileUrl} target="_blank" rel="noreferrer" className="inline-block bg-blue-600 hover:bg-blue-700 text-white px-5 py-2 rounded-xl transition shadow">
                    فتح الملف أو المستند
                  </a>
                  
                  {/* معاينة الصور الحية داخل المودال */}
                  {selectedSession.fileName?.match(/\.(jpg|jpeg|png|gif|webp)$/i) && (
                    <div className="mt-4 bg-gray-50 dark:bg-gray-800 p-2 rounded-xl border">
                      <img src={selectedSession.fileUrl} alt="المرفق" className="rounded-xl max-h-80 w-full object-contain" />
                    </div>
                  )}
                </div>
              )}
            </div>

            {/* أزرار الإجراءات داخل المودال */}
            <div className="mt-8 flex gap-4 print:hidden border-t pt-4">
              <button onClick={printSession} className="bg-green-600 hover:bg-green-700 transition text-white px-6 py-2 rounded-xl flex items-center gap-2 shadow">
                🖨 طباعة الجلسة
              </button>
              <button onClick={() => setSelectedSession(null)} className="bg-gray-500 hover:bg-gray-600 transition text-white px-6 py-2 rounded-xl">
                إغلاق
              </button>
            </div>

          </div>
        </div>
      )}
    </div>
  );
}