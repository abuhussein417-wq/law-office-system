import { useEffect, useState, useMemo } from "react";
import {
  collection,
  addDoc,
  getDocs,
  deleteDoc,
  updateDoc,
  doc,
  serverTimestamp,
  onSnapshot,
  query,
  where,
  orderBy,
} from "firebase/firestore";
import { db, auth } from "../firebase";
import { useTranslation } from "react-i18next";
import { exportCasesExcel } from "../utils/exportCasesExcel";
import { logActivity } from "../utils/logActivity";
import jsPDF from "jspdf";
import { useNavigate } from "react-router-dom";
import {
  createGlobalNotification,
} from "../context/NotificationContext";

export default function Cases() {
  const navigate = useNavigate();
  const { t } = useTranslation();
  const [cases, setCases] = useState([]);
  const [clientsList, setClientsList] = useState([]);
  const [loading, setLoading] = useState(true);
  const [actionLoading, setActionLoading] = useState(false);

  // حقول القضية
  const [clientId, setClientId] = useState("");
  const [caseNumber, setCaseNumber] = useState("");
  const [caseType, setCaseType] = useState("");
  const [court, setCourt] = useState("");
  const [status, setStatus] = useState("");
  const [sessionDate, setSessionDate] = useState("");
  const [notes, setNotes] = useState("");
  const [files, setFiles] = useState([]);
  const [editingId, setEditingId] = useState(null);
  const [uploading, setUploading] = useState(false);
  const [uploadProgress, setUploadProgress] = useState(0);

  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("");
  const [previewFile, setPreviewFile] = useState(null);
  

  const [assignedTo, setAssignedTo] = useState("");
  const [stats, setStats] = useState({
    casesCount: 0,
    clientsCount: 0,
    filesCount: 0,
    upcomingSessions: 0,
  });

  useEffect(() => {
    setLoading(true);

    // Real-time cases subscription
    const unsubscribeCases = onSnapshot(
      query(
        collection(db, "cases"),
        orderBy("createdAt", "desc")
      ),
      (snapshot) => {
        const casesData = snapshot.docs.map((doc) => ({
          ...doc.data(),
          id: doc.id,
        }));
        setCases(casesData);

        const today = new Date();
        today.setHours(0, 0, 0, 0);
        const upcoming = casesData.filter(
          (c) => c.sessionDate && new Date(c.sessionDate) >= today
        ).length;
        const totalFiles = casesData.reduce(
          (acc, c) => acc + (c.files?.length || 0),
          0
        );

        setStats((prev) => ({
          ...prev,
          casesCount: casesData.length,
          filesCount: totalFiles,
          upcomingSessions: upcoming,
        }));
      },
      (error) => {
        console.error("Error fetching cases:", error);
        setLoading(false);
      }
    );

    // Real-time clients subscription
    const unsubscribeClients = onSnapshot(
      query(
        collection(db, "clients"),
        orderBy("createdAt", "desc")
      ),
      (snapshot) => {
        const clientsData = snapshot.docs.map((doc) => ({
          ...doc.data(),
          id: doc.id,
        }));
        setClientsList(clientsData);
        setStats((prev) => ({
          ...prev,
          clientsCount: clientsData.length,
        }));
        setLoading(false);
      },
      (error) => {
        console.error("Error fetching clients:", error);
        setLoading(false);
      }
    );

    return () => {
      unsubscribeCases();
      unsubscribeClients();
    };
  }, []);

  const clientsMap = useMemo(() => {
    return Object.fromEntries(
      clientsList.map((c) => [c.id, c])
    );
  }, [clientsList]);

  const normalizedSearch = search.trim().toLowerCase();

  const uniqueStatuses = useMemo(() => {
    const statuses = cases.map((c) => c.status).filter(Boolean);
    return [...new Set(statuses)];
  }, [cases]);

  const getClientFullName = (caseItem) => {
    if (caseItem.clientId) {
      const client = clientsMap[caseItem.clientId];
      return client?.name || caseItem.clientName || "";
    }
    return caseItem.client || caseItem.clientName || "";
  };

  const filteredCases = useMemo(() => {
    return cases.filter((c) => {
      const clientFullName = getClientFullName(c);
      const matchesSearch =
        clientFullName.toLowerCase().includes(normalizedSearch) ||
        String(c.caseNumber || "")
          .toLowerCase()
          .includes(normalizedSearch);
      const matchesStatus = statusFilter === "" || c.status === statusFilter;
      return matchesSearch && matchesStatus;
    });
  }, [cases, normalizedSearch, statusFilter, clientsMap]);

  const uploadFiles = async () => {
    let completed = 0;

    const filePromises = files.map(async (file) => {
      const formData = new FormData();
      formData.append("file", file);
      formData.append("upload_preset", "law-files");

      const response = await fetch(
        "https://api.cloudinary.com/v1_1/dhx48zt1t/auto/upload",
        {
          method: "POST",
          body: formData,
        }
      );
      const data = await response.json();
      if (!response.ok) throw new Error("فشل رفع الملفات");

      completed++;
      setUploadProgress(Math.round((completed / files.length) * 100));

      return {
        name: file.name,
        url: data.secure_url,
        type: file.type,
        uploadedAt: new Date().toISOString(),
      };
    });

    return Promise.all(filePromises);
  };

  const addCase = async () => {
    if (actionLoading) return;
    if (files.length > 10) 
      return alert("الحد الأقصى 10 ملفات");
    if (!clientId || !caseNumber) 
      return alert("الرجاء اختيار عميل وإدخال رقم القضية");

    const exists = cases.some(
      (item) => item.caseNumber?.trim() === caseNumber.trim()
    );
    if (exists) {
      return alert("رقم القضية موجود بالفعل في النظام");
    }

    setActionLoading(true);
    try {
      setUploading(true);

const uploadedFiles =
  files.length > 0
    ? await uploadFiles()
    : [];

// تسجيل رفع الملفات
if (uploadedFiles.length > 0) {
  await logActivity({
    action: "UPLOAD_CASE_FILES",
    user: auth.currentUser,
    entityType: "CASE",
    targetName: caseNumber,
    details: {
      filesCount: uploadedFiles.length,
      fileNames: uploadedFiles.map(
        (f) => f.name
      ),
    },
  });
}

const selectedClient =
  clientsMap[clientId];

      const docRef = await addDoc(collection(db, "cases"), {
        clientId,
        clientName: selectedClient?.name || "",
        caseNumber: caseNumber.trim(),
        caseType: caseType.trim(),
        court: court.trim(),
        status: status.trim() || "جديدة",
        sessionDate,
        notes: notes.trim(),
        assignedTo: "",
        assignedToName: "",
        files: uploadedFiles,
        createdAt: serverTimestamp(),
      });

      await addDoc(collection(db, "sessions"), {
        caseId: docRef.id,
        clientId,
        clientName: selectedClient?.name || "",
        caseNumber: caseNumber.trim(),
        court: court.trim(),
        date: sessionDate || new Date().toISOString().split("T")[0],
        time: "",
        status: "قادمة",
        notes: "تم إنشاء هذه الجلسة تلقائياً مع القضية",
        createdAt: serverTimestamp(),
      });

      await logActivity({
        action: "CREATE_CASE",
        user: auth.currentUser,
        entityType: "CASE",
        targetId: docRef.id,
        targetName: caseNumber,
        details: {
          clientName: selectedClient?.name,
          caseType,
          court,
        },
      });

      await createGlobalNotification({
  title: "قضية جديدة",
  message: `تم إنشاء القضية رقم ${caseNumber}`,
  type: "CASE",
  route: "/cases",
  targetId: docRef.id,
  priority: "normal",
  createdBy:
    auth.currentUser?.displayName ||
    auth.currentUser?.email,
  createdById: auth.currentUser?.uid,
});
      alert("✅ تم إضافة القضية وجلسة تمهيدية مرتبطة بها بنجاح");
      clearForm();
    } catch (error) {
      console.error(error);
      alert("❌ فشل إضافة القضية");
    } finally {
      setUploading(false);
      setActionLoading(false);
    }
  };

  const updateCase = async () => {
    if (actionLoading) return;
    if (!editingId || !clientId) return alert("الرجاء اختيار عميل");
    setActionLoading(true);
    try {
      const caseDoc = doc(db, "cases", editingId);
      const selectedClient = clientsMap[clientId];
      
      await updateDoc(caseDoc, {
        clientId,
        clientName: selectedClient?.name || "",
        caseNumber: caseNumber.trim(),
        caseType: caseType.trim(),
        court: court.trim(),
        status: status.trim(),
        sessionDate,
        notes: notes.trim(),
        assignedTo,
        assignedToName: "",
      });

      const relatedSessionsSnapshot = await getDocs(
        query(
          collection(db, "sessions"),
          where("caseId", "==", editingId)
        )
      );
      const relatedSession = relatedSessionsSnapshot.docs[0];

      if (relatedSession) {
  await updateDoc(doc(db, "sessions", relatedSession.id), {
    caseNumber: caseNumber.trim(),
    court: court.trim(),
    date: sessionDate,
  });

  await logActivity({
    action: "UPDATE_SESSION",
    user: auth.currentUser,
    entityType: "SESSION",
    targetId: relatedSession.id,
    targetName: caseNumber,
    details: {
      caseNumber,
      court,
      sessionDate,
    },
  });
}

      await logActivity({
        action: "UPDATE_CASE",
        user: auth.currentUser,
        entityType: "CASE",
        targetId: editingId,
        targetName: caseNumber,
        details: {
          clientName: selectedClient?.name,
          caseType,
          court,
          status,
          sessionDate,
        },
      });
await createGlobalNotification({
  title: "قضية جديدة",
  message: `تم إنشاء القضية رقم ${caseNumber}`,
  type: "CASE",
  route: "/cases",
 targetId: editingId,
  priority: "normal",
  createdBy:
    auth.currentUser?.displayName ||
    auth.currentUser?.email,
  createdById: auth.currentUser?.uid,
});
      alert("✅ تم تحديث بيانات القضية بنجاح");
      clearForm();
    } catch (error) {
      console.error(error);
      alert("❌ فشل التحديث");
    } finally {
      setActionLoading(false);
    }
  };

  const deleteCase = async (id) => {
    if (actionLoading) return;
    if (!window.confirm("هل تريد حذف القضية نهائياً؟")) return;

    const caseData = cases.find((item) => item.id === id);

    try {
      const relatedSessionsSnapshot = await getDocs(
        query(
          collection(db, "sessions"),
          where("caseId", "==", id)
        )
      );

      for (const session of relatedSessionsSnapshot.docs) {
  await logActivity({
    action: "DELETE_SESSION",
    user: auth.currentUser,
    entityType: "SESSION",
    targetId: session.id,
    targetName: session.data().caseNumber || "",
    details: {
      caseId: id,
    },
  });

  await deleteDoc(doc(db, "sessions", session.id));
}
      await logActivity({
        action: "DELETE_CASE",
        user: auth.currentUser,
        entityType: "CASE",
        targetId: id,
        targetName: caseData?.caseNumber,
        details: {
          clientName: caseData?.clientName,
          caseType: caseData?.caseType,
          court: caseData?.court,
        },
      });

      await createGlobalNotification({
  title: "حذف قضية",
  message: `تم حذف القضية رقم ${caseData?.caseNumber}`,
  type: "CASE",
  route: "/cases",
  targetId: id,
  priority: "high",
  createdBy:
    auth.currentUser?.displayName ||
    auth.currentUser?.email,
  createdById: auth.currentUser?.uid,
});
        await deleteDoc(doc(db, "cases", id));
      alert("✅ تم حذف القضية والجلسات المرتبطة بها بنجاح");
    } catch (error) {
      console.error(error);
      alert("❌ فشل الحذف");
    }
  };

 const startEdit = async (item) => {
  await logActivity({
    action: "EDIT_CASE_FORM_OPEN",
    user: auth.currentUser,
    entityType: "CASE",
    targetId: item.id,
    targetName: item.caseNumber,
  });

  setEditingId(item.id);
  setClientId(item.clientId || "");
  setCaseNumber(item.caseNumber || "");
  setCaseType(item.caseType || "");
  setCourt(item.court || "");
  setStatus(item.status || "");
  setSessionDate(item.sessionDate || "");
  setNotes(item.notes || "");
  setFiles([]);
};
 const clearForm = async () => {
  if (editingId) {
    await logActivity({
      action: "CANCEL_CASE_EDIT",
      user: auth.currentUser,
      entityType: "CASE",
      targetId: editingId,
      targetName: caseNumber,
    });
  }



    setClientId("");
    setCaseNumber("");
    setCaseType("");
    setCourt("");
    setStatus("");
    setSessionDate("");
    setNotes("");
    setFiles([]);
    setEditingId(null);
    setUploadProgress(0);
  };

 const openCaseDetails =  async (caseItem) => {
    await logActivity({
  action: "VIEW_CASE",
  user: auth.currentUser,
  entityType: "CASE",
  targetId: caseItem.id,
  targetName: caseItem.caseNumber,
  details: {
    clientName: getClientFullName(caseItem),
    caseType: caseItem.caseType,
    status: caseItem.status,
  },
});

    const renderFiles = (filesList) => {
     
      if (!filesList || !filesList.length) return "لا توجد ملفات مرفوعة";
      return `<div class="files-list">${filesList
        .map(
          (f) => `<a
 href="${f.url}"
 target="_blank"
 class="file-link"
>📄 ${f.name}</a>`
        )
        .join(" ")}</div>`;
    };
    const clientFullName = getClientFullName(caseItem);
    const html = `
      <!DOCTYPE html>
      <html dir="rtl">
      <head><meta charset="UTF-8"><title>${clientFullName} - تفاصيل القضية</title>
      <style>
        body { font-family: system-ui; margin: 0; padding: 20px; background: #f0f2f5; }
        .container { max-width: 900px; margin: auto; background: white; border-radius: 24px; padding: 24px; box-shadow: 0 4px 6px rgba(0,0,0,0.05); }
        h1 { color: #1e40af; border-right: 4px solid #3b82f6; padding-right: 16px; }
        .info-grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(250px,1fr)); gap: 16px; background: #f8fafc; padding: 16px; border-radius: 16px; margin-bottom: 24px; }
        .file-link { background: #e2e8f0; padding: 6px 14px; border-radius: 999px; text-decoration: none; color: #1e40af; display: inline-block; margin: 4px; font-size: 14px; }
        hr { margin: 20px 0; border: 0; border-top: 1px solid #e2e8f0; }
      </style>
      </head>
      <body><div class="container">
        <h1>⚖️ تفاصيل قضية العميل: ${clientFullName}</h1>
        <div class="info-grid">
          <p><strong>رقم القضية:</strong> ${caseItem.caseNumber || "—"}</p>
          <p><strong>النوع:</strong> ${caseItem.caseType || "—"}</p>
          <p><strong>المحكمة:</strong> ${caseItem.court || "—"}</p>
          <p><strong>الحالة:</strong> ${caseItem.status || "—"}</p>
          <p><strong>تاريخ الجلسة القادمة:</strong> ${caseItem.sessionDate || "—"}</p>
          <p><strong>ملاحظات:</strong> ${caseItem.notes || "—"}</p>
        </div>
        <div><strong>📁 الملفات المرفقة (${caseItem.files?.length || 0})</strong><br>${renderFiles(caseItem.files)}</div>
        <hr>
        <p><small>تم استخراج هذا التقرير من نظام إدارة المحاماة الذكي</small></p>
      </div></body>
      </html>
    `;
    const blob = new Blob([html], { type: "text/html" });
    const url = URL.createObjectURL(blob);
    const newWindow = window.open(url, "_blank");

    newWindow?.addEventListener("beforeunload", () =>
      URL.revokeObjectURL(url)
    );
  };

  const exportPDF = () => {
    const docPdf = new jsPDF();
    docPdf.setFontSize(18);
    docPdf.text("تقرير القضايا", 20, 20);
    let y = 40;
    filteredCases.forEach((item, idx) => {
      if (y > 270) {
        docPdf.addPage();
        y = 20;
      }
      docPdf.setFontSize(12);
      docPdf.text(`${idx + 1}. Client: ${getClientFullName(item)} - No: ${item.caseNumber}`, 20, y);
      docPdf.text(`Type: ${item.caseType} | Status: ${item.status}`, 20, y + 10);
      y += 25;
    });
    docPdf.save("cases-report.pdf");
  };

  if (loading) return <div className="p-10 text-center text-2xl dark:text-white">⏳ جاري تحميل البيانات...</div>;

  return (
    <div className="p-4 md:p-10 bg-gray-50 dark:bg-gray-950 min-h-screen" dir="rtl">
      
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5 mb-10">
        <StatCard title={t("totalCases")} value={stats.casesCount} icon="⚖️" color="blue" />
        <StatCard title={t("totalClients")} value={stats.clientsCount} icon="👥" color="purple" />
        <StatCard title={t("totalFiles")} value={stats.filesCount} icon="📁" color="green" />
        <StatCard title={t("upcomingSessions")} value={stats.upcomingSessions} icon="📅" color="yellow" />
      </div>

      <div className="flex flex-col lg:flex-row lg:justify-between lg:items-center gap-4 mb-6">
        <h1 className="text-3xl font-bold dark:text-white">⚖️ {t("cases")}</h1>
        <div className="flex gap-3">
          <button 
            onClick={() => {
              logActivity({
                action: "EXPORT_CASES_EXCEL",
                user: auth.currentUser,
                entityType: "CASE",
                targetName: "Cases Excel",
              });
              exportCasesExcel(filteredCases);
            }} 
            className="bg-blue-600 hover:bg-blue-700 text-white px-5 py-2 rounded-2xl font-bold transition"
          >
            📊 Excel
          </button>
          
          <button 
            onClick={() => {
              logActivity({
                action: "EXPORT_CASES_PDF",
                user: auth.currentUser,
                entityType: "CASE",
                targetName: "Cases PDF",
              });
              exportPDF();
            }}
            className="bg-green-600 hover:bg-green-700 text-white px-5 py-2 rounded-2xl font-bold transition"
          >
            📄 PDF
          </button>
          
          <div className="bg-black dark:bg-gray-800 text-white px-5 py-2 rounded-2xl text-sm font-medium flex items-center">
            عدد القضايا المفلترة: {filteredCases.length}
          </div>
        </div>
      </div>

      <div className="bg-white dark:bg-gray-900 p-6 rounded-3xl shadow-sm mb-8 grid grid-cols-1 md:grid-cols-2 gap-4 border dark:border-gray-800">
        <select
          value={clientId}
          onChange={(e) => setClientId(e.target.value)}
          className="border p-3 rounded-xl dark:bg-gray-800 dark:text-white dark:border-gray-700"
        >
          <option value="">اختر العميل</option>
          {clientsList.map((client) => (
            <option key={client.id} value={client.id}>{client.name}</option>
          ))}
        </select>
        <input type="text" placeholder={t("caseNumber")} value={caseNumber} onChange={(e) => setCaseNumber(e.target.value)} className="border p-3 rounded-xl dark:bg-gray-800 dark:text-white dark:border-gray-700" />
        <input type="text" placeholder={t("caseType")} value={caseType} onChange={(e) => setCaseType(e.target.value)} className="border p-3 rounded-xl dark:bg-gray-800 dark:text-white dark:border-gray-700" />
        <input type="text" placeholder={t("court")} value={court} onChange={(e) => setCourt(e.target.value)} className="border p-3 rounded-xl dark:bg-gray-800 dark:text-white dark:border-gray-700" />
        <input type="text" placeholder={t("caseStatus")} value={status} onChange={(e) => setStatus(e.target.value)} className="border p-3 rounded-xl dark:bg-gray-800 dark:text-white dark:border-gray-700" />
        <input type="date" value={sessionDate} onChange={(e) => setSessionDate(e.target.value)} className="border p-3 rounded-xl dark:bg-gray-800 dark:text-white dark:border-gray-700" />
        
        <textarea placeholder={t("notes")} value={notes} onChange={(e) => setNotes(e.target.value)} className="border p-3 rounded-xl md:col-span-2 dark:bg-gray-800 dark:text-white dark:border-gray-700" rows="3" />
        
        <input type="file" multiple onChange={(e) => setFiles(Array.from(e.target.files))} className="border p-3 rounded-xl dark:bg-gray-800 dark:text-gray-300 dark:border-gray-700" />
        
        {files.length > 0 && <div className="bg-green-100 text-green-800 p-3 rounded-xl flex items-center">📎 تم اختيار {files.length} ملف جاهز للرفع</div>}
        
        {uploading && (
          <div className="md:col-span-2">
            <div className="w-full bg-gray-200 dark:bg-gray-700 rounded-full h-3">
              <div className="bg-green-600 h-3 rounded-full transition-all" style={{ width: `${uploadProgress}%` }} />
            </div>
            <p className="text-center text-sm mt-1 dark:text-gray-300">جاري معالجة ورفع الملفات بأمان... {uploadProgress}%</p>
          </div>
        )}

        <div className="md:col-span-2 flex gap-2">
          <button
            disabled={actionLoading}
            onClick={editingId ? updateCase : addCase}
            className="bg-black dark:bg-white dark:text-black text-white font-bold py-3 px-8 rounded-xl flex-1 disabled:opacity-50 transition"
          >
            {actionLoading ? "جاري الحفظ..." : editingId ? t("updateCase") : t("addCase")}
          </button>
          {editingId && <button onClick={clearForm} className="bg-gray-300 text-black py-3 px-6 rounded-xl">إلغاء التعديل</button>}
        </div>
      </div>

      <div className="flex flex-col md:flex-row gap-4 mb-8">
        <input type="text" placeholder={t("searchClient")} value={search} onChange={(e) => setSearch(e.target.value)} className="border p-4 rounded-xl flex-1 dark:bg-gray-900 dark:text-white dark:border-gray-800 shadow-sm" />
        <select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)} className="border p-4 rounded-xl dark:bg-gray-900 dark:text-white dark:border-gray-800 shadow-sm min-w-[200px]">
          <option value="">كل الحالات</option>
          {uniqueStatuses.map((st) => <option key={st} value={st}>{st}</option>)}
        </select>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {filteredCases.map((item) => (
          <div key={item.id} className="bg-white dark:bg-gray-900 p-6 rounded-3xl shadow-sm border border-gray-100 dark:border-gray-800 flex flex-col justify-between hover:shadow-md transition">
            <div>
              <div className="flex justify-between items-start mb-4">
                <h2
  className="
    text-xl
    font-bold
    cursor-pointer
    text-gray-900
    dark:text-white
    hover:text-blue-600
  "
  onClick={async () => {
  await logActivity({
    action: "VIEW_CLIENT_PROFILE",
    user: auth.currentUser,
    entityType: "CLIENT",
    targetId: item.clientId,
    targetName: getClientFullName(item),
    details: {
      source: "CasesPage",
      caseNumber: item.caseNumber,
    },
  });

  navigate(`/client/${item.clientId}`);
}}
>
  👤 {getClientFullName(item)}
</h2>
                <span className="bg-blue-50 dark:bg-gray-800 text-blue-700 dark:text-blue-300 px-3 py-1 rounded-full text-xs font-bold font-mono">{item.caseNumber}</span>
              </div>
              <div className="grid grid-cols-2 gap-3 text-sm text-gray-600 dark:text-gray-300">
                <p><span className="font-semibold text-gray-400">⚖️ النوع:</span> {item.caseType || "—"}</p>
                <p><span className="font-semibold text-gray-400">📌 الحالة:</span> <span>{item.status || "—"}</span></p>
                <p><span className="font-semibold text-gray-400">🏛 المحكمة:</span> {item.court || "—"}</p>
                <p><span className="font-semibold text-gray-400">📅 الجلسة:</span> {item.sessionDate || "—"}</p>
              </div>
            </div>

            <div className="mt-6 pt-4 border-t dark:border-gray-800 flex justify-between items-center">
              <div className="flex gap-2">
                <button onClick={() => startEdit(item)} className="bg-blue-500 hover:bg-blue-600 text-white px-4 py-1.5 rounded-xl text-xs font-bold transition">✏️ {t("edit")}</button>
                <button onClick={() => deleteCase(item.id)} className="bg-red-500 hover:bg-red-600 text-white px-4 py-1.5 rounded-xl text-xs font-bold transition">🗑️ {t("delete")}</button>
                <button onClick={() => openCaseDetails(item)} className="bg-gray-600 hover:bg-gray-700 text-white px-4 py-1.5 rounded-xl text-xs font-bold transition">🔍 تفاصيل</button>
              </div>
              <span className="text-gray-400 text-xs font-medium bg-gray-50 dark:bg-gray-800 px-2.5 py-1 rounded-lg">📁 {item.files?.length || 0} ملفات</span>
            </div>
          </div>
        ))}
      </div>

      {previewFile && (
        <div className="fixed inset-0 bg-black/70 flex items-center justify-center z-50 p-4">
          <div className="bg-white dark:bg-gray-900 w-full max-w-5xl h-[85vh] rounded-3xl overflow-hidden relative shadow-2xl">
            <button onClick={() => setPreviewFile(null)} className="absolute top-4 left-4 bg-red-500 text-white px-4 py-2 rounded-xl font-bold z-50">إغلاق</button>
            {previewFile.type?.includes("pdf") ? (
              <iframe src={previewFile.url} title="PDF Preview" className="w-full h-full border-0" />
            ) : previewFile.type?.includes("image") ? (
              <img src={previewFile.url} alt="Preview" className="w-full h-full object-contain bg-gray-100 dark:bg-gray-800" />
            ) : (
              <div className="flex flex-col items-center justify-center h-full gap-4">
                <p className="dark:text-white font-bold">هذا النوع من الملفات لا يدعم المعاينة المباشرة</p>
                <a href={previewFile.url} target="_blank" rel="noreferrer" className="bg-blue-500 text-white px-6 py-3 rounded-xl font-bold">تحميل وفتح الملف</a>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}

function StatCard({ title, value, icon, color }) {
  const colorMap = {
    blue: "border-blue-500 text-blue-600 bg-blue-50/30",
    purple: "border-purple-500 text-purple-600 bg-purple-50/30",
    green: "border-green-500 text-green-600 bg-green-50/30",
    yellow: "border-yellow-500 text-yellow-600 bg-yellow-50/30",
  };

  return (
    <div className={`bg-white dark:bg-gray-900 p-5 rounded-3xl shadow-sm border-r-4 ${colorMap[color] || "border-gray-500"} border-opacity-80`}>
      <div className="flex justify-between items-center">
        <div>
          <p className="text-gray-400 dark:text-gray-500 text-xs font-bold mb-1">{title}</p>
          <h3 className="text-2xl font-black text-gray-800 dark:text-white">{value}</h3>
        </div>
        <span className="text-2xl p-2 bg-gray-50 dark:bg-gray-800 rounded-2xl">{icon}</span>
      </div>
    </div>
  );
}