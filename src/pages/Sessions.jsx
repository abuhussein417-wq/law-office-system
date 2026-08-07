import { useEffect, useState, useMemo } from "react";
import { collection, deleteDoc, doc, updateDoc, onSnapshot, query, orderBy, serverTimestamp, addDoc } from "firebase/firestore";
import Calendar from "react-calendar";
import "react-calendar/dist/Calendar.css";
import { db } from "../firebase";
import { useAuth } from "../context/AuthContext";
import { exportSessionsExcel } from "../utils/exportSessionsExcel";
import { useTranslation } from "react-i18next";
import SessionReport from "../components/reports/SessionReport";
import exportElementToPDF from "../utils/pdfService";
import { logActivity } from "../utils/logActivity";
import { createGlobalNotification } from "../context/NotificationContext";
import { toast } from "react-hot-toast";
import Modal from "../components/common/Modal";
import ConfirmDialog from "../components/common/ConfirmDialog";

export default function Sessions() {
  const { role, user } = useAuth();
  const { t, i18n } = useTranslation();
  const isArabic = i18n?.language?.startsWith("ar");

  const [selectedDate, setSelectedDate] = useState(new Date());
  const [actionLoading, setActionLoading] = useState(false);
  const [date, setDate] = useState("");
  const [time, setTime] = useState("");
  const [notes, setNotes] = useState("");
  const [status, setStatus] = useState("قادمة");
  const [sessions, setSessions] = useState([]);
  const [cases, setCases] = useState([]);
  const [caseId, setCaseId] = useState("");
  const [searchInput, setSearchInput] = useState("");
  const [search, setSearch] = useState("");
  const normalizedSearch = search.trim().toLowerCase();

  const [formOpened, setFormOpened] = useState(false);
  const [caseSearch, setCaseSearch] = useState("");
  const [showCaseResults, setShowCaseResults] = useState(false);
  const [isSessionModalOpen, setIsSessionModalOpen] = useState(false);
  const [sessionModalMode, setSessionModalMode] = useState("create");
  const [editingSessionId, setEditingSessionId] = useState(null);
  const [sessionToDelete, setSessionToDelete] = useState(null);
  const [previewSession, setPreviewSession] = useState(null);

  const selectedCase = useMemo(
    () => cases.find((c) => c.id === caseId),
    [cases, caseId]
  );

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

  const resetSessionForm = () => {
    setCaseId("");
    setCaseSearch("");
    setShowCaseResults(false);
    setDate("");
    setTime("");
    setNotes("");
    setStatus("قادمة");
    setEditingSessionId(null);
    setSessionModalMode("create");
    setPreviewSession(null);
  };

  const openCreateSessionModal = async () => {
    resetSessionForm();
    setIsSessionModalOpen(true);
    if (!formOpened) {
      setFormOpened(true);
      await logActivity({
        action: "OPEN_SESSION_FORM",
        user,
        entityType: "SESSION",
      });
    }
  };

  const openEditSessionModal = async (session) => {
    const currentCase = cases.find((c) => c.id === session.caseId);
    if (!currentCase) return;

    setSessionModalMode("edit");
    setEditingSessionId(session.id);
    setCaseId(session.caseId || "");
    setCaseSearch(`⚖️ ${currentCase.caseNumber} - ${currentCase.clientName || currentCase.client || ""}`);
    setShowCaseResults(false);
    setDate(session.date || "");
    setTime(session.time || "");
    setStatus(session.status || "قادمة");
    setNotes(session.notes || "");
    setIsSessionModalOpen(true);
    setPreviewSession(null);

    if (!formOpened) {
      setFormOpened(true);
      await logActivity({
        action: "OPEN_SESSION_FORM",
        user,
        entityType: "SESSION",
      });
    }
  };

  const submitSession = async () => {
    if (actionLoading || !caseId || !date || !time) return;

    setActionLoading(true);
    const currentCase = selectedCase;

    if (!currentCase) {
      setActionLoading(false);
      return;
    }

    const exists = sessions.some(
      (session) =>
        session.id !== editingSessionId &&
        session.caseId === caseId &&
        session.date === date &&
        session.time === time
    );

    if (exists) {
      setActionLoading(false);
      return toast.error(t("sessionExistsAtSameTime") || "توجد جلسة بنفس التاريخ والوقت لهذه القضية");
    }

    if (date < todayStr && status === "قادمة") {
      setActionLoading(false);
      return toast.error(t("cannotCreateUpcomingInPast") || "لا يمكن إنشاء جلسة قادمة بتاريخ سابق");
    }

    try {
      if (editingSessionId) {
        await updateDoc(doc(db, "sessions", editingSessionId), {
          caseId,
          clientId: currentCase.clientId || "",
          clientName: currentCase.clientName || currentCase.client || "",
          caseNumber: currentCase.caseNumber || "",
          court: currentCase.court || "",
          date,
          time,
          status,
          notes,
        });

        await logActivity({
          action: "UPDATE_SESSION",
          user,
          entityType: "SESSION",
          targetId: editingSessionId,
          targetName: currentCase.caseNumber,
          details: {
            clientName: currentCase.clientName || currentCase.client || "",
            caseNumber: currentCase.caseNumber || "",
            court: currentCase.court || "",
            sessionDate: date,
            sessionTime: time,
            status,
          },
        });

        await createGlobalNotification({
          title: t("changeSessionStatusTitle") || "تحديث جلسة",
          message: `${t("sessionUpdatedSuccessfully") || "تم تحديث الجلسة بنجاح"} ${currentCase.caseNumber}`,
          type: "SESSION",
          targetId: editingSessionId,
          priority: "normal",
          createdBy: user?.displayName || user?.email || "",
          createdById: user?.uid || "",
        });
      } else {
        const newSessionDoc = await addDoc(collection(db, "sessions"), {
          userId: user?.uid,
          caseId,
          clientId: currentCase.clientId || "",
          clientName: currentCase.clientName || currentCase.client || "",
          caseNumber: currentCase.caseNumber || "",
          court: currentCase.court || "",
          date,
          time,
          status,
          notes,
          createdAt: serverTimestamp(),
        });

        await logActivity({
          action: "CREATE_SESSION",
          user,
          entityType: "SESSION",
          targetId: newSessionDoc.id,
          targetName: currentCase.caseNumber,
          details: {
            clientName: currentCase.clientName || currentCase.client || "",
            caseNumber: currentCase.caseNumber || "",
            court: currentCase.court || "",
            sessionDate: date,
            sessionTime: time,
            status,
          },
        });

        await createGlobalNotification({
          title: t("newSessionNotificationTitle") || "جلسة جديدة",
          message: `${t("newSessionNotificationMsg") || "تمت إضافة جلسة للقضية رقم"} ${currentCase.caseNumber}`,
          type: "SESSION",
          targetId: newSessionDoc.id,
          priority: "normal",
          createdBy: user?.displayName || user?.email || "",
          createdById: user?.uid || "",
        });
      }

      resetSessionForm();
      setIsSessionModalOpen(false);
      setSearchInput("");
      toast.success(
        editingSessionId
          ? t("sessionUpdatedSuccessfully") || "تم تحديث الجلسة بنجاح"
          : t("sessionAddedSuccessfully") || "تمت إضافة الجلسة بنجاح"
      );
    } catch (error) {
      console.error(error);
      toast.error(
        editingSessionId
          ? t("errorUpdatingStatus") || "حدث خطأ أثناء تحديث الجلسة"
          : t("errorAddingSession") || "حدث خطأ أثناء إضافة الجلسة"
      );
    } finally {
      setActionLoading(false);
    }
  };

  const updateSessionStatus = async (id, newStatus) => {
    if (actionLoading) return;
    setActionLoading(true);
    
    try {
      const currentSession = sessions.find((s) => s.id === id);
      if (!currentSession) {
        setActionLoading(false);
        return;
      }

      if (currentSession.status === newStatus) {
        setActionLoading(false);
        return;
      }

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
        title: t("changeSessionStatusTitle") || "تغيير حالة جلسة",
        message: `${t("changeSessionStatusMsg") || "تم تغيير حالة جلسة القضية"} ${currentSession?.caseNumber} ${t("toStatus") || "إلى"} ${newStatus}`,
        type: "SESSION",
        targetId: id,
        priority: "normal",
        createdBy: user?.displayName || user?.email || "",
        createdById: user?.uid || "",
      });
      toast.success(t("sessionStatusUpdated") || "تم تحديث حالة الجلسة بنجاح");
    } catch (error) { 
      console.error(error);
      toast.error(t("errorUpdatingStatus") || "حدث خطأ أثناء تحديث الحالة");
    } finally { 
      setActionLoading(false); 
    }
  };

  const deleteSession = async (session) => {
    if (role !== "admin") {
      toast.error(t("unauthorizedAction") || "ليس لديك صلاحية لحذف الجلسة");
      return;
    }
    if (actionLoading) return;
    setActionLoading(true);
    if (!session?.id) {
      setActionLoading(false);
      return;
    }
    try {
      await deleteDoc(doc(db, "sessions", session.id));
      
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
        title: t("deleteSessionTitle") || "حذف جلسة",
        message: `${t("deleteSessionMsg") || "تم حذف جلسة القضية"} ${session.caseNumber}`,
        type: "SESSION",
        targetId: session.id,
        priority: "high",
        createdBy: user?.displayName || user?.email || "",
        createdById: user?.uid || "",
      });
      toast.success(t("sessionDeletedSuccessfully") || "تم حذف الجلسة بنجاح");
    } catch (error) { 
      console.error(error);
      toast.error(t("errorDeletingSession") || "حدث خطأ أثناء الحذف");
    } finally { 
      setActionLoading(false); 
    }
  };

  const requestDeleteSession = (session) => {
    if (role !== "admin") {
      toast.error(t("unauthorizedAction") || "ليس لديك صلاحية لحذف الجلسة");
      return;
    }
    setSessionToDelete(session);
  };

  const confirmDeleteSession = async () => {
    if (!sessionToDelete) return;
    await deleteSession(sessionToDelete);
    setSessionToDelete(null);
  };

  const cancelDeleteSession = () => {
    setSessionToDelete(null);
  };

  const openPreviewSession = (session) => {
    setPreviewSession(session);
  };

  const sessionsCountByDate = useMemo(() => {
    const map = {}; 
    sessions.forEach((s) => s.date && (map[s.date] = (map[s.date] || 0) + 1));
    return map;
  }, [sessions]);

  const filteredCases = useMemo(() => {
    const keyword = caseSearch.trim().toLowerCase();
    if (!keyword) return cases;
    return cases.filter((item) => {
      return (
        (item.caseNumber || "").toString().toLowerCase().includes(keyword) ||
        (item.clientName || item.client || "").toLowerCase().includes(keyword)
      );
    });
  }, [cases, caseSearch]);

  const filteredSessions = useMemo(() => {
    return sessions.filter((item) => {
      return (
        (item.clientName || "").toLowerCase().includes(normalizedSearch) ||
        (item.caseNumber || "").toString().toLowerCase().includes(normalizedSearch)
      );
    }).sort((a, b) => new Date(a.date + "T" + (a.time || "00:00")) - new Date(b.date + "T" + (b.time || "00:00")));
  }, [sessions, normalizedSearch]);

  return (
    <div className="p-4 md:p-8 lg:p-10 print:p-0 min-h-screen bg-gray-50 dark:bg-gray-950 text-gray-900 dark:text-gray-100 transition-colors duration-200" dir={isArabic ? "rtl" : "ltr"}>
      <div className="print:hidden space-y-8">
        
        {/* Header & Title */}
        <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
          <div>
            <h1 className="text-3xl font-extrabold tracking-tight">{t("sessionsManagement") || "إدارة الجلسات"}</h1>
            <p className="text-sm text-gray-500 dark:text-gray-400 mt-1">{t("sessionsManagementSub") || "متابعة دقيقة لمواعيد الجلسات والمحاكم والقضايا المرتبطة"}</p>
          </div>
          <button
            onClick={openCreateSessionModal}
            className="bg-blue-600 hover:bg-blue-700 active:scale-95 transition-all duration-200 text-white font-medium px-6 py-3 rounded-2xl shadow-sm flex items-center gap-2 cursor-pointer"
          >
            <span>+</span>
            <span>{t("addSession") || "إضافة جلسة"}</span>
          </button>
        </div>

        {/* Statistics Cards */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
          <div className="bg-white dark:bg-gray-900 border border-blue-100 dark:border-gray-800 p-6 rounded-3xl shadow-sm hover:shadow-md transition-all duration-300 flex items-center justify-between">
            <div>
              <p className="text-gray-500 dark:text-gray-400 text-sm font-medium">{t("totalSessions") || "إجمالي الجلسات"}</p>
              <h2 className="text-4xl font-extrabold text-blue-600 dark:text-blue-400 mt-2">{stats.total}</h2>
            </div>
            <div className="bg-blue-50 dark:bg-blue-900/30 p-4 rounded-2xl text-3xl">📅</div>
          </div>

          <div className="bg-white dark:bg-gray-900 border border-emerald-100 dark:border-gray-800 p-6 rounded-3xl shadow-sm hover:shadow-md transition-all duration-300 flex items-center justify-between">
            <div>
              <p className="text-gray-500 dark:text-gray-400 text-sm font-medium">{t("upcomingSessions") || "الجلسات القادمة"}</p>
              <h2 className="text-4xl font-extrabold text-emerald-600 dark:text-emerald-400 mt-2">{stats.upcoming}</h2>
            </div>
            <div className="bg-emerald-50 dark:bg-emerald-900/30 p-4 rounded-2xl text-3xl">🟢</div>
          </div>

          <div className="bg-white dark:bg-gray-900 border border-amber-100 dark:border-gray-800 p-6 rounded-3xl shadow-sm hover:shadow-md transition-all duration-300 flex items-center justify-between">
            <div>
              <p className="text-gray-500 dark:text-gray-400 text-sm font-medium">{t("todaySessions") || "جلسات اليوم"}</p>
              <h2 className="text-4xl font-extrabold text-amber-600 dark:text-amber-400 mt-2">{stats.today}</h2>
            </div>
            <div className="bg-amber-50 dark:bg-amber-900/30 p-4 rounded-2xl text-3xl">📆</div>
          </div>

          <div className="bg-white dark:bg-gray-900 border border-rose-100 dark:border-gray-800 p-6 rounded-3xl shadow-sm hover:shadow-md transition-all duration-300 flex items-center justify-between">
            <div>
              <p className="text-gray-500 dark:text-gray-400 text-sm font-medium">{t("lateSessions") || "الجلسات المتأخرة"}</p>
              <h2 className="text-4xl font-extrabold text-rose-600 dark:text-rose-400 mt-2">{stats.late}</h2>
            </div>
            <div className="bg-rose-50 dark:bg-rose-900/30 p-4 rounded-2xl text-3xl">🔴</div>
          </div>
        </div>

        {/* Search and Export Toolbar */}
        <div className="bg-white dark:bg-gray-900 p-5 rounded-3xl shadow-md border border-gray-100 dark:border-gray-800 flex flex-wrap items-center gap-4">
          <div className="flex-1 min-w-[280px]">
            <input
              type="text"
              placeholder={t("searchByCaseOrClient") || "🔍 ابحث برقم القضية أو اسم العميل..."}
              value={searchInput}
              aria-label={t("searchByCaseOrClient") || "ابحث برقم القضية أو اسم العميل"}
              title={t("searchByCaseOrClient") || "ابحث برقم القضية أو اسم العميل"}
              onChange={(e) => {
                const value = e.target.value;
                setSearchInput(value);
                if (value.trim() === "") {
                  setSearch("");
                }
              }}
              onKeyDown={(e) => {
                if (e.key === "Enter") {
                  setSearch(searchInput);
                }
              }}
              className="w-full border border-gray-200 dark:border-gray-700 px-4 py-3 rounded-2xl text-gray-900 bg-gray-50 dark:bg-gray-800 dark:text-gray-100 focus:outline-none focus:ring-2 focus:ring-blue-500 transition"
            />
          </div>

          <div className="flex items-center gap-3">
            <button
              onClick={async () => {
                await logActivity({
                  action: "EXPORT_SESSIONS_EXCEL",
                  user,
                  entityType: "SESSION",
                  targetName: "Sessions Excel",
                });
                exportSessionsExcel(filteredSessions);
              }}
              aria-label={t("exportExcel") || "تصدير إلى Excel"}
              title={t("exportExcel") || "تصدير إلى Excel"}
              className="bg-emerald-600 hover:bg-emerald-700 active:scale-95 transition-all duration-200 text-white font-medium px-6 py-3 rounded-2xl shadow-sm flex items-center gap-2 cursor-pointer"
            >
              📊 Excel
            </button>

            <button
              onClick={async () => {
                try {
                  await exportElementToPDF({
                    elementId: "sessions-report",
                    fileName: "sessions-report",
                  });
                  await logActivity({
                    action: "EXPORT_SESSIONS_PDF",
                    user,
                    entityType: "SESSION",
                    targetName: "Sessions PDF",
                    details: {
                      count: filteredSessions.length,
                    },
                  });
                } catch (error) {
                  console.error(error);
                  toast.error(t("errorGeneratingPDF") || "حدث خطأ أثناء إنشاء ملف PDF");
                }
              }}
              aria-label={t("exportPDF") || "تصدير إلى PDF"}
              title={t("exportPDF") || "تصدير إلى PDF"}
              className="bg-rose-600 hover:bg-rose-700 active:scale-95 transition-all duration-200 text-white font-medium px-6 py-3 rounded-2xl shadow-sm flex items-center gap-2 cursor-pointer"
            >
              📄 PDF
            </button>
          </div>
        </div>

        {/* Calendar Section */}
        <div className="bg-white dark:bg-gray-900 p-6 md:p-8 rounded-3xl shadow-md border border-gray-100 dark:border-gray-800 flex justify-center overflow-x-auto">
          <Calendar 
            onChange={setSelectedDate} 
            value={selectedDate} 
            tileContent={({ date }) => {
              const f = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;
              const count = sessionsCountByDate[f] || 0;
              return count > 0 ? (
                <div className="bg-rose-500 text-white rounded-full w-5 h-5 flex items-center justify-center text-xs font-bold mx-auto mt-1 animate-pulse shadow-sm">
                  {count}
                </div>
              ) : null;
            }} 
          />
        </div>

        <Modal
          open={isSessionModalOpen}
          title={sessionModalMode === "edit" ? (t("editSession") || "تعديل الجلسة") : (t("addNewSession") || "⚖️ إضافة جلسة جديدة")}
          onClose={() => {
            resetSessionForm();
            setIsSessionModalOpen(false);
          }}
        >
          <div className="bg-white dark:bg-gray-900 p-6 md:p-8 rounded-3xl shadow-md border border-gray-100 dark:border-gray-800 space-y-6">
            <h3 className="text-xl font-bold border-b border-gray-100 dark:border-gray-800 pb-4">{sessionModalMode === "edit" ? (t("editSession") || "تعديل الجلسة") : (t("addNewSession") || "⚖️ إضافة جلسة جديدة")}</h3>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {/* Case Selection */}
              <div className="relative md:col-span-2">
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                  {t("selectCase") || "اختيار القضية"} <span className="text-rose-500">*</span>
                </label>
                <input
                  type="text"
                  placeholder={t("searchCaseOrClient") || "🔍 ابحث عن القضية أو اسم العميل..."}
                  value={caseSearch}
                  aria-label={t("selectCase") || "ابحث عن القضية أو اسم العميل"}
                  title={t("selectCase") || "ابحث عن القضية أو اسم العميل"}
                  onFocus={() => setShowCaseResults(true)}
                  onChange={(e) => {
                    setCaseSearch(e.target.value);
                    setShowCaseResults(true);
                  }}
                  className="w-full border border-gray-200 dark:border-gray-700 p-4 rounded-2xl text-gray-900 bg-gray-50 dark:bg-gray-800 dark:text-gray-100 focus:outline-none focus:ring-2 focus:ring-blue-500 transition"
                />

                {showCaseResults && (
                  <div className="absolute z-50 w-full bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-2xl shadow-xl max-h-72 overflow-y-auto mt-2">
                    {filteredCases.length === 0 ? (
                      <div className="p-4 text-center text-gray-500 dark:text-gray-400">
                        {t("noResultsFound") || "لا توجد نتائج مطابقة"}
                      </div>
                    ) : (
                      filteredCases.map((item) => (
                        <div
                          key={item.id}
                          onClick={async () => {
                            setCaseId(item.id);
                            setCaseSearch(`⚖️ ${item.caseNumber} - ${item.clientName || item.client}`);
                            setShowCaseResults(false);

                            if (!formOpened) {
                              setFormOpened(true);
                              await logActivity({
                                action: "OPEN_SESSION_FORM",
                                user,
                                entityType: "SESSION",
                              });
                            }
                          }}
                          className="cursor-pointer p-4 hover:bg-blue-50 dark:hover:bg-gray-700 transition border-b border-gray-100 dark:border-gray-700/50 last:border-b-0 text-gray-800 dark:text-gray-200"
                        >
                          ⚖️ {item.caseNumber} - {item.clientName || item.client}
                        </div>
                      ))
                    )}
                  </div>
                )}
              </div>

              {/* Selected Case Preview Details */}
              {selectedCase && (
                <div className="md:col-span-2 border border-blue-100 dark:border-gray-700 rounded-2xl p-5 bg-blue-50/50 dark:bg-gray-800/50">
                  <h4 className="font-bold text-base mb-3 text-blue-900 dark:text-blue-300">{t("selectedCaseDetails") || "تفاصيل القضية المختارة"}</h4>
                  <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-4">
                    <div>
                      <span className="text-gray-500 dark:text-gray-400 text-xs font-medium">{t("caseNumber") || "رقم القضية"}</span>
                      <p className="font-semibold text-gray-900 dark:text-white mt-1">{selectedCase.caseNumber}</p>
                    </div>
                    <div>
                      <span className="text-gray-500 dark:text-gray-400 text-xs font-medium">{t("clientName") || "اسم العميل"}</span>
                      <p className="font-semibold text-gray-900 dark:text-white mt-1">{selectedCase.clientName || selectedCase.client}</p>
                    </div>
                    <div>
                      <span className="text-gray-500 dark:text-gray-400 text-xs font-medium">{t("caseType") || "نوع القضية"}</span>
                      <p className="font-semibold text-gray-900 dark:text-white mt-1">{selectedCase.caseType || "-"}</p>
                    </div>
                    <div>
                      <span className="text-gray-500 dark:text-gray-400 text-xs font-medium">{t("court") || "المحكمة"}</span>
                      <p className="font-semibold text-gray-900 dark:text-white mt-1">{selectedCase.court || "-"}</p>
                    </div>
                  </div>
                </div>
              )}

              {/* Date Input */}
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                  {t("sessionDate") || "تاريخ الجلسة"} <span className="text-rose-500">*</span>
                </label>
                <input
                  type="date"
                  value={date}
                  aria-label={t("sessionDate") || "تاريخ الجلسة"}
                  title={t("sessionDate") || "تاريخ الجلسة"}
                  onChange={(e) => setDate(e.target.value)}
                  className="w-full border border-gray-200 dark:border-gray-700 p-4 rounded-2xl text-gray-900 bg-gray-50 dark:bg-gray-800 dark:text-gray-100 focus:outline-none focus:ring-2 focus:ring-blue-500 transition"
                />
              </div>

              {/* Time Input */}
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                  {t("sessionTime") || "وقت الجلسة"} <span className="text-rose-500">*</span>
                </label>
                <input
                  type="time"
                  value={time}
                  aria-label={t("sessionTime") || "وقت الجلسة"}
                  title={t("sessionTime") || "وقت الجلسة"}
                  onChange={(e) => setTime(e.target.value)}
                  className="w-full border border-gray-200 dark:border-gray-700 p-4 rounded-2xl text-gray-900 bg-gray-50 dark:bg-gray-800 dark:text-gray-100 focus:outline-none focus:ring-2 focus:ring-blue-500 transition"
                />
              </div>

              {/* Status Select */}
              <div className="md:col-span-2">
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                  {t("sessionStatus") || "حالة الجلسة"} <span className="text-rose-500">*</span>
                </label>
                <select
                  value={status}
                  aria-label={t("sessionStatus") || "حالة الجلسة"}
                  title={t("sessionStatus") || "حالة الجلسة"}
                  onChange={(e) => setStatus(e.target.value)}
                  className="w-full border border-gray-200 dark:border-gray-700 p-4 rounded-2xl text-gray-900 bg-gray-50 dark:bg-gray-800 dark:text-gray-100 focus:outline-none focus:ring-2 focus:ring-blue-500 transition"
                >
                  <option value="قادمة">{t("upcoming")}</option>
                  <option value="تمت">{t("completed")}</option>
                  <option value="مؤجلة">{t("postponed")}</option>
                </select>
              </div>

              {/* Notes Textarea */}
              <div className="md:col-span-2">
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                  {t("sessionNotes")} <span className="text-gray-400 text-xs font-normal">({t("optional") || "اختياري"})</span>
                </label>
                <textarea
                  placeholder={t("sessionNotes")}
                  value={notes}
                  aria-label={t("sessionNotes")}
                  title={t("sessionNotes")}
                  onChange={(e) => setNotes(e.target.value)}
                  rows={3}
                  className="w-full border border-gray-200 dark:border-gray-700 p-4 rounded-2xl text-gray-900 bg-gray-50 dark:bg-gray-800 dark:text-gray-100 focus:outline-none focus:ring-2 focus:ring-blue-500 transition"
                />
              </div>

              {/* Submit Button */}
              <div className="md:col-span-2 flex justify-start">
                <button
                  disabled={actionLoading}
                  onClick={submitSession}
                  aria-label={sessionModalMode === "edit" ? (t("editSession") || "تعديل الجلسة") : t("addSession")}
                  title={sessionModalMode === "edit" ? (t("editSession") || "تعديل الجلسة") : t("addSession")}
                  className="bg-blue-600 hover:bg-blue-700 active:scale-[0.98] transition-all duration-200 text-white font-medium px-8 py-3.5 rounded-2xl shadow-md shadow-blue-500/20 flex items-center justify-center gap-2 disabled:opacity-50 cursor-pointer text-base"
                >
                  <span>{sessionModalMode === "edit" ? (t("editSession") || "تعديل الجلسة") : (t("addSession") || "إضافة جلسة")}</span>
                  <span className="text-xl font-bold leading-none">+</span>
                </button>
              </div>
            </div>
          </div>
        </Modal>

        {/* Sessions Table Section */}
      <div className="mt-8">
        <div className="bg-white dark:bg-gray-900 rounded-3xl shadow-md border border-gray-100 dark:border-gray-800 overflow-hidden">
          <div className="p-6 border-b border-gray-100 dark:border-gray-800">
            <h3 className="text-xl font-bold">{t("sessionsList") || "قائمة الجلسات"}</h3>
          </div>

          {filteredSessions.length === 0 ? (
            <div className="p-12 text-center text-gray-500 dark:text-gray-400">
              {t("noMatchingSessions") || "لا توجد جلسات مطابقة للبحث."}
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-right border-collapse">
                <thead>
                  <tr className="sticky top-0 z-10 bg-gray-50 dark:bg-gray-800 text-gray-600 dark:text-gray-300 text-sm font-semibold border-b border-gray-100 dark:border-gray-800 shadow-sm">
                    <th scope="col" className="p-4">👤 {t("client") || "العميل"}</th>
                    <th scope="col" className="p-4">⚖️ {t("caseNumber") || "رقم القضية"}</th>
                    <th scope="col" className="p-4">🏛 {t("court") || "المحكمة"}</th>
                    <th scope="col" className="p-4">📅 {t("date") || "التاريخ"}</th>
                    <th scope="col" className="p-4">⏰ {t("time") || "الوقت"}</th>
                    <th scope="col" className="p-4">📌 {t("status") || "الحالة"}</th>
                    <th scope="col" className="p-4 text-center">⚙️ {t("actions") || "الإجراءات"}</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100 dark:divide-gray-800">
                  {filteredSessions.map((item, index) => {
                    const isEven = index % 2 === 0;
                    return (
                      <tr 
                        key={item.id} 
                        className={`transition cursor-pointer ${
                          isEven 
                            ? "bg-white dark:bg-gray-900" 
                            : "bg-gray-50/70 dark:bg-gray-800/40"
                        } hover:bg-blue-50/50 dark:hover:bg-gray-800/80`}
                      >
                        <td className="p-4 font-semibold text-gray-900 dark:text-gray-100">{item.clientName || "-"}</td>
                        <td className="p-4 text-gray-700 dark:text-gray-300">{item.caseNumber || "-"}</td>
                        <td className="p-4 text-gray-700 dark:text-gray-300">{item.court || "-"}</td>
                        <td className="p-4 text-gray-700 dark:text-gray-300">{item.date || "-"}</td>
                        <td className="p-4 text-gray-700 dark:text-gray-300">{item.time || "-"}</td>
                        <td className="p-4">
                          <select
                            value={item.status}
                            aria-label={t("changeSessionStatus") || "تغيير حالة الجلسة"}
                            title={t("changeSessionStatus") || "تغيير حالة الجلسة"}
                            onClick={(e) => e.stopPropagation()}
                            onChange={(e) => updateSessionStatus(item.id, e.target.value)}
                            className="border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800 px-3 py-1.5 rounded-xl text-sm font-medium text-gray-800 dark:text-gray-200 focus:outline-none focus:ring-2 focus:ring-blue-500"
                          >
                            <option value="قادمة">{t("upcoming")}</option>
                            <option value="تمت">{t("completed")}</option>
                            <option value="مؤجلة">{t("postponed")}</option>
                            <option value="ملغاة">{t("cancelled") || "ملغاة"}</option>
                          </select>
                        </td>
                        <td className="p-4 text-center">
                          <div className="flex items-center justify-center gap-2">
                            <button
                              onClick={async (e) => {
                                e.stopPropagation();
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
                                openPreviewSession(item);
                              }}
                              aria-label={t("previewSession") || "معاينة الجلسة"}
                              title={t("preview") || "معاينة"}
                              className="bg-blue-50 hover:bg-blue-100 text-blue-600 dark:bg-blue-900/30 dark:hover:bg-blue-900/50 dark:text-blue-400 p-2 rounded-xl transition cursor-pointer"
                            >
                              👁️
                            </button>
                            
                            <button
                              onClick={(e) => {
                                e.stopPropagation();
                                openEditSessionModal(item);
                              }}
                              aria-label={t("editSession") || "تعديل الجلسة"}
                              title={t("edit") || "تعديل"}
                              className="bg-amber-50 hover:bg-amber-100 text-amber-600 dark:bg-amber-900/30 dark:hover:bg-amber-900/50 dark:text-amber-400 p-2 rounded-xl transition cursor-pointer"
                            >
                              ✏️
                            </button>

                            {role === "admin" && (
                              <button 
                                onClick={(e) => { 
                                  e.stopPropagation(); 
                                  requestDeleteSession(item);
                                }} 
                                aria-label={t("delete")}
                                title={t("delete")}
                                className="bg-rose-50 hover:bg-rose-100 text-rose-600 dark:bg-rose-900/30 dark:hover:bg-rose-900/50 dark:text-rose-400 p-2 rounded-xl transition cursor-pointer"
                              >
                                🗑
                              </button>
                            )}
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>

      <ConfirmDialog
        open={!!sessionToDelete}
        title={t("confirmDeleteSession") || "هل تريد حذف هذه الجلسة؟"}
        description={
          sessionToDelete?.caseNumber
            ? `${t("deleteSessionMsg") || "تم حذف جلسة القضية"} ${sessionToDelete.caseNumber}`
            : t("confirmDeleteSession") || "هل تريد حذف هذه الجلسة؟"
        }
        confirmLabel={t("delete") || "حذف"}
        cancelLabel={t("cancel") || "إلغاء"}
        loading={actionLoading}
        onConfirm={confirmDeleteSession}
        onCancel={cancelDeleteSession}
      />

      <Modal
        open={!!previewSession}
        title={t("previewSession") || "معاينة الجلسة"}
        onClose={() => setPreviewSession(null)}
        maxWidth="max-w-3xl"
      >
        {previewSession && (
          <div className="space-y-4 text-gray-900 dark:text-gray-100">
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div className="rounded-2xl bg-gray-50 p-4 dark:bg-gray-800">
                <p className="text-xs text-gray-500">{t("client") || "العميل"}</p>
                <p className="mt-1 font-semibold">{previewSession.clientName || "-"}</p>
              </div>
              <div className="rounded-2xl bg-gray-50 p-4 dark:bg-gray-800">
                <p className="text-xs text-gray-500">{t("caseNumber") || "رقم القضية"}</p>
                <p className="mt-1 font-semibold">{previewSession.caseNumber || "-"}</p>
              </div>
              <div className="rounded-2xl bg-gray-50 p-4 dark:bg-gray-800">
                <p className="text-xs text-gray-500">{t("court") || "المحكمة"}</p>
                <p className="mt-1 font-semibold">{previewSession.court || "-"}</p>
              </div>
              <div className="rounded-2xl bg-gray-50 p-4 dark:bg-gray-800">
                <p className="text-xs text-gray-500">{t("status") || "الحالة"}</p>
                <p className="mt-1 font-semibold">{previewSession.status || "-"}</p>
              </div>
              <div className="rounded-2xl bg-gray-50 p-4 dark:bg-gray-800">
                <p className="text-xs text-gray-500">{t("date") || "التاريخ"}</p>
                <p className="mt-1 font-semibold">{previewSession.date || "-"}</p>
              </div>
              <div className="rounded-2xl bg-gray-50 p-4 dark:bg-gray-800">
                <p className="text-xs text-gray-500">{t("time") || "الوقت"}</p>
                <p className="mt-1 font-semibold">{previewSession.time || "-"}</p>
              </div>
            </div>
            <div className="rounded-2xl bg-gray-50 p-4 dark:bg-gray-800">
              <p className="text-xs text-gray-500">{t("sessionNotes") || "ملاحظات الجلسة"}</p>
              <p className="mt-1 whitespace-pre-wrap">{previewSession.notes || "-"}</p>
            </div>
          </div>
        )}
      </Modal>

      {/* Hidden PDF Report Element */}
      <div className="fixed left-[-99999px] top-0 print:static print:left-0" aria-hidden="true">
        <SessionReport
          sessions={filteredSessions}
          office={{
            name: "مكتب المحامي",
          }}
          generatedBy={
            user?.displayName ||
            user?.email ||
            "مستخدم"
          }
        />
      </div>
    </div>
  </div>
  );
}
