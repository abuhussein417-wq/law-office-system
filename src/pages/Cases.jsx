import {
  collection,
  addDoc,
  getDoc,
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
import { useNavigate, useLocation } from "react-router-dom";
import { createGlobalNotification } from "../context/NotificationContext";
import { useEffect, useState, useMemo, useRef } from "react";
import exportElementToPDF from "../utils/pdfService";

// ==================== المكونات الداخلية لتجنب مشاكل المسارات ====================
function StatCard({ title, value, icon, color }) {
  const colorClasses = {
    blue: "bg-blue-50 dark:bg-blue-950/40 text-blue-600 dark:text-blue-400 border-blue-100 dark:border-blue-900/50",
    purple: "bg-purple-50 dark:bg-purple-950/40 text-purple-600 dark:text-purple-400 border-purple-100 dark:border-purple-900/50",
    green: "bg-emerald-50 dark:bg-emerald-950/40 text-emerald-600 dark:text-emerald-400 border-emerald-100 dark:border-emerald-900/50",
    yellow: "bg-amber-50 dark:bg-amber-950/40 text-amber-600 dark:text-amber-400 border-amber-100 dark:border-amber-900/50",
  };
  return (
    <div className={`p-6 rounded-3xl border shadow-sm flex items-center justify-between ${colorClasses[color] || colorClasses.blue}`}>
      <div>
        <p className="text-sm font-semibold opacity-80 mb-1">{title}</p>
        <h3 className="text-3xl font-extrabold tracking-tight">{value}</h3>
      </div>
      <span className="text-4xl">{icon}</span>
    </div>
  );
}

function SectionHeader({ title, icon }) {
  return (
    <div className="md:col-span-2 flex items-center gap-2 pb-2 border-b border-gray-100 dark:border-gray-800 mt-2">
      <span className="text-xl">{icon}</span>
      <h3 className="text-lg font-bold text-gray-900 dark:text-white">{title}</h3>
    </div>
  );
}

function FormField({ label, required, children, className = "" }) {
  return (
    <div className={`flex flex-col gap-2 ${className}`}>
      <label className="text-sm font-semibold text-gray-700 dark:text-gray-300">
        {label} {required && <span className="text-red-500">*</span>}
      </label>
      {children}
    </div>
  );
}

function StatusBadge({ status, t }) {
  const styles = {
    new: "bg-emerald-50 text-emerald-700 dark:bg-emerald-950/40 dark:text-emerald-300 border-emerald-200 dark:border-emerald-900",
    active: "bg-blue-50 text-blue-700 dark:bg-blue-950/40 dark:text-blue-300 border-blue-200 dark:border-blue-900",
    postponed: "bg-amber-50 text-amber-700 dark:bg-amber-950/40 dark:text-amber-300 border-amber-200 dark:border-amber-900",
    judgment: "bg-purple-50 text-purple-700 dark:bg-purple-950/40 dark:text-purple-300 border-purple-200 dark:border-purple-900",
    closed: "bg-gray-100 text-gray-700 dark:bg-gray-800 dark:text-gray-300 border-gray-200 dark:border-gray-700",
  };
  const labels = {
    new: t("new") || "New",
    active: t("active") || "Active",
    postponed: t("postponed") || "Postponed",
    judgment: t("judgment") || "Judgment",
    closed: t("closed") || "Closed",
  };
  return (
    <span className={`px-3 py-1 rounded-full text-xs font-bold border inline-block ${styles[status] || styles.new}`}>
      {labels[status] || status || "New"}
    </span>
  );
}

function CaseDetailsTemplate({ latestCase, caseFiles, clientFullName, isArabic, t }) {
  return `<div dir="${isArabic ? 'rtl' : 'ltr'}" style="font-family: Arial, sans-serif; padding: 30px; color: #333; max-width: 800px; margin: auto;"> <h2 style="border-bottom: 2px solid #3b82f6; padding-bottom: 10px; color: #1e3a8a;">${t("reports.caseDetails")}</h2> <p><strong>${t("clientName")}:</strong> ${clientFullName || '—'}</p> <p><strong>${t("caseNumber")}:</strong> ${latestCase.caseNumber || '—'}</p> <p><strong>${t("caseType")}:</strong> ${latestCase.caseType || '—'}</p> <p><strong>${t("court")}:</strong> ${latestCase.court || '—'}</p> <p><strong>${t("status")}:</strong> ${latestCase.status || '—'}</p> <p><strong>${t("sessionDate")}:</strong> ${latestCase.sessionDate || '—'}</p> <p><strong>${t("notes")}:</strong> ${latestCase.notes || '—'}</p> <h3 style="margin-top: 20px; border-bottom: 1px solid #ccc; padding-bottom: 5px;">${t("sections.attachments")} (${caseFiles.length})</h3> <ul> ${caseFiles.map(f => `<li><a href="${f.url}" target="_blank">${f.name}</a></li>`).join('')} </ul> </div>`;
}

// ==================== المكون الرئيسي ====================
export default function Cases() {
  const navigate = useNavigate();
  const location = useLocation();
  const { t, i18n } = useTranslation();
  const isArabic = i18n.language === "ar";

  const [cases, setCases] = useState([]);
  const [clientsList, setClientsList] = useState([]);
  const [loading, setLoading] = useState(true);
  const [actionLoading, setActionLoading] = useState(false);
  const [formError, setFormError] = useState("");

  const [clientId, setClientId] = useState("");
  const [clientSearch, setClientSearch] = useState("");
  const [showClients, setShowClients] = useState(false);
  const [caseNumber, setCaseNumber] = useState("");
  const [caseType, setCaseType] = useState("");
  const [court, setCourt] = useState("");
  const [status, setStatus] = useState("new");
  const [sessionDate, setSessionDate] = useState("");
  const [notes, setNotes] = useState("");
  const [files, setFiles] = useState([]);
  const [existingFiles, setExistingFiles] = useState([]);
  const [editingId, setEditingId] = useState(null);
  const [uploading, setUploading] = useState(false);
  const [uploadProgress, setUploadProgress] = useState(0);

  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("");
  const [previewFile, setPreviewFile] = useState(null);

  const [stats, setStats] = useState({
    casesCount: 0,
    clientsCount: 0,
    filesCount: 0,
    upcomingSessions: 0,
  });
  const [filesCountMap, setFilesCountMap] = useState({});
  const clientSearchRef = useRef(null);

  useEffect(() => {
    setLoading(true);

    const unsubscribeCases = onSnapshot(
      query(collection(db, "cases"), orderBy("createdAt", "desc")),
      (snapshot) => {
        const casesData = snapshot.docs.map((docItem) => ({
          ...docItem.data(),
          id: docItem.id,
        }));
        setCases(casesData);
        const today = new Date();
        today.setHours(0, 0, 0, 0);
        const upcoming = casesData.filter(
          (c) => c.sessionDate && new Date(c.sessionDate) >= today
        ).length;
        setStats((prev) => ({
          ...prev,
          casesCount: casesData.length,
          upcomingSessions: upcoming,
        }));
      },
      (error) => {
        console.error("Error fetching cases:", error);
        setLoading(false);
      }
    );

    const unsubscribeClients = onSnapshot(
      query(collection(db, "clients"), orderBy("createdAt", "desc")),
      (snapshot) => {
        const clientsData = snapshot.docs.map((docItem) => ({
          ...docItem.data(),
          id: docItem.id,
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

    const unsubscribeCaseFiles = onSnapshot(
      collection(db, "caseFiles"),
      (snapshot) => {
        const counts = {};
        snapshot.forEach((docItem) => {
          const data = docItem.data();
          if (!data.caseId) return;
          counts[data.caseId] = (counts[data.caseId] || 0) + 1;
        });
        setFilesCountMap(counts);
        setStats((prev) => ({
          ...prev,
          filesCount: snapshot.size,
        }));
      }
    );

    return () => {
      unsubscribeCases();
      unsubscribeClients();
      unsubscribeCaseFiles();
    };
  }, []);

  useEffect(() => {
    const handleClickOutside = (event) => {
      if (clientSearchRef.current && !clientSearchRef.current.contains(event.target)) {
        setShowClients(false);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  useEffect(() => {
    const searchParams = new URLSearchParams(location.search);
    const targetCaseId = searchParams.get("edit") || location.state?.caseId;

    if (!targetCaseId) return;
    const targetCase = cases.find((c) => c.id === targetCaseId);
    if (!targetCase) return;

    setEditingId(targetCase.id);
    setClientId(targetCase.clientId || "");
    setClientSearch(targetCase.clientName || "");
    setCaseNumber(targetCase.caseNumber || "");
    setCaseType(targetCase.caseType || "");
    setCourt(targetCase.court || "");
    setStatus(targetCase.status || "new");
    setSessionDate(targetCase.sessionDate || "");
    setNotes(targetCase.notes || "");
    setFiles([]);

    const loadFiles = async () => {
      const filesSnapshot = await getDocs(
        query(collection(db, "caseFiles"), where("caseId", "==", targetCase.id))
      );
      setExistingFiles(
        filesSnapshot.docs.map((docItem) => ({
          id: docItem.id,
          ...docItem.data(),
        }))
      );
    };
    loadFiles();
  }, [cases, location.state, location.search]);

  const clientsMap = useMemo(() => {
    return Object.fromEntries(clientsList.map((c) => [c.id, c]));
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
        String(c.caseNumber || "").toLowerCase().includes(normalizedSearch);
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

      const response = await fetch("https://api.cloudinary.com/v1_1/dhx48zt1t/auto/upload", {
        method: "POST",
        body: formData,
      });
      const data = await response.json();
      if (!response.ok) {
        console.error("Cloudinary Error:", data);
        throw new Error(data?.error?.message || "Cloudinary Upload Failed");
      }
      completed++;
      setUploadProgress(Math.round((completed / files.length) * 100));
      return {
        name: file.name,
        url: data.secure_url,
        publicId: data.public_id,
        type: file.type,
        size: file.size,
        uploadedAt: new Date().toISOString(),
      };
    });
    return Promise.all(filePromises);
  };

  const validateForm = () => {
    if (!clientId) {
      setFormError(t("errors.selectClient") || "Please select a client");
      return false;
    }
    if (!caseNumber.trim()) {
      setFormError(t("errors.enterCaseNumber") || "Please enter case number");
      return false;
    }
    if (!caseType.trim()) {
      setFormError(t("errors.enterCaseType") || "Please enter case type");
      return false;
    }
    if (!court.trim()) {
      setFormError(t("errors.enterCourt") || "Please enter court name");
      return false;
    }
    setFormError("");
    return true;
  };

  const addCase = async () => {
    if (actionLoading) return;
    if (!validateForm()) return;
    if (files.length > 10) {
      setFormError(t("errors.maxFiles") || "Maximum 10 files allowed");
      return;
    }

    const normalizedCaseNumber = caseNumber.trim().toLowerCase();
    const exists = cases.some(
      (item) => (item.caseNumber || "").trim().toLowerCase() === normalizedCaseNumber
    );
    if (exists && !editingId) {
      setFormError(t("errors.caseExists") || "Case number already exists");
      return;
    }

    setActionLoading(true);
    try {
      setUploading(true);
      const uploadedFiles = files.length > 0 ? await uploadFiles() : [];
      if (uploadedFiles.length > 0) {
        await logActivity({
          action: "UPLOAD_CASE_FILES",
          user: auth.currentUser,
          entityType: "CASE",
          targetName: caseNumber,
          details: {
            filesCount: uploadedFiles.length,
            fileNames: uploadedFiles.map((f) => f.name),
          },
        });
      }

      const selectedClient = clientsMap[clientId];
      if (!selectedClient) {
        setFormError(t("errors.clientNotFound") || "Selected client not found");
        setActionLoading(false);
        setUploading(false);
        return;
      }

      const docRef = await addDoc(collection(db, "cases"), {
        clientId,
        clientName: selectedClient?.name || "",
        caseNumber: caseNumber.trim(),
        caseType: caseType.trim(),
        court: court.trim(),
        status: status.trim() || "new",
        sessionDate,
        notes: notes.trim(),
        createdAt: serverTimestamp(),
      });

      for (const file of uploadedFiles) {
        await addDoc(collection(db, "caseFiles"), {
          name: file.name,
          url: file.url,
          publicId: file.publicId,
          type: file.type,
          size: file.size || 0,
          caseId: docRef.id,
          caseNumber: caseNumber.trim(),
          clientId,
          clientName: selectedClient.name,
          description: "",
          category: t("cases.documentCategory") || "Case Document",
          uploadedBy: auth.currentUser?.displayName || auth.currentUser?.email || "User",
          uploadedAt: serverTimestamp(),
        });
      }

      await addDoc(collection(db, "sessions"), {
        caseId: docRef.id,
        clientId,
        clientName: selectedClient?.name || "",
        caseNumber: caseNumber.trim(),
        court: court.trim(),
        date: sessionDate || new Date().toISOString().split("T")[0],
        time: "",
        status: t("sessions.upcoming") || "Upcoming",
        notes: t("sessions.autoCreated") || "Auto-created session",
        createdAt: serverTimestamp(),
      });

      await logActivity({
        action: "CREATE_CASE",
        user: auth.currentUser,
        entityType: "CASE",
        targetId: docRef.id,
        targetName: caseNumber,
        details: { clientName: selectedClient?.name, caseType, court },
      });

      await createGlobalNotification({
        title: t("notifications.newCaseTitle") || "New Case",
        message: t("notifications.newCaseMsg", { number: caseNumber }) || `Case #${caseNumber} created`,
        type: "CASE",
        route: "/cases",
        targetId: docRef.id,
        priority: "normal",
        createdBy: auth.currentUser?.displayName || auth.currentUser?.email,
        createdById: auth.currentUser?.uid,
      });

      clearForm();
    } catch (error) {
      console.error("Add Case Error:", error);
      setFormError(error.message || t("errors.failedAddCase"));
    } finally {
      setUploading(false);
      setActionLoading(false);
    }
  };

  const updateCase = async () => {
    if (actionLoading) return;
    if (!validateForm()) return;
    if (!editingId) return;

    setActionLoading(true);
    try {
      const caseDoc = doc(db, "cases", editingId);
      const selectedClient = clientsMap[clientId];
      if (!selectedClient) {
        setFormError(t("errors.clientNotFound") || "Selected client not found");
        setActionLoading(false);
        return;
      }

      const uploadedFiles = files.length > 0 ? await uploadFiles() : [];
      if (uploadedFiles.length > 0) {
        await logActivity({
          action: "UPLOAD_CASE_FILES",
          user: auth.currentUser,
          entityType: "CASE",
          targetId: editingId,
          targetName: caseNumber,
          details: {
            filesCount: uploadedFiles.length,
            fileNames: uploadedFiles.map((f) => f.name),
          },
        });
      }

      await updateDoc(caseDoc, {
        clientId,
        clientName: selectedClient?.name || "",
        caseNumber: caseNumber.trim(),
        caseType: caseType.trim(),
        court: court.trim(),
        status: status.trim(),
        sessionDate,
        notes: notes.trim(),
      });

      if (uploadedFiles.length > 0) {
        for (const file of uploadedFiles) {
          await addDoc(collection(db, "caseFiles"), {
            name: file.name,
            url: file.url,
            publicId: file.publicId,
            type: file.type,
            size: file.size || 0,
            caseId: editingId,
            caseNumber: caseNumber.trim(),
            clientId,
            clientName: selectedClient?.name || "",
            description: "",
            category: t("cases.documentCategory") || "Case Document",
            uploadedBy: auth.currentUser?.displayName || auth.currentUser?.email || "User",
            uploadedAt: serverTimestamp(),
          });
        }
      }

      const relatedSessionsSnapshot = await getDocs(
        query(collection(db, "sessions"), where("caseId", "==", editingId))
      );
      const relatedSession = relatedSessionsSnapshot.docs[0];
      if (relatedSession) {
        await updateDoc(doc(db, "sessions", relatedSession.id), {
          caseNumber: caseNumber.trim(),
          court: court.trim(),
          date: sessionDate || new Date().toISOString().split("T")[0],
          clientId,
          clientName: selectedClient?.name || "",
        });
        await logActivity({
          action: "UPDATE_SESSION",
          user: auth.currentUser,
          entityType: "SESSION",
          targetId: relatedSession.id,
          targetName: caseNumber,
          details: { caseNumber, court, sessionDate },
        });
      }

      await logActivity({
        action: "UPDATE_CASE",
        user: auth.currentUser,
        entityType: "CASE",
        targetId: editingId,
        targetName: caseNumber,
        details: { clientName: selectedClient?.name, caseType, court, status, sessionDate },
      });

      await createGlobalNotification({
        title: t("notifications.updateCaseTitle") || "Case Updated",
        message: t("notifications.updateCaseMsg", { number: caseNumber }) || `Case #${caseNumber} updated`,
        type: "CASE",
        route: "/cases",
        targetId: editingId,
        priority: "normal",
        createdBy: auth.currentUser?.displayName || auth.currentUser?.email,
        createdById: auth.currentUser?.uid,
      });

      clearForm();
    } catch (error) {
      console.error(error);
      setFormError(t("errors.updateFailed") || "Update failed");
    } finally {
      setActionLoading(false);
    }
  };

  const deleteCase = async (id) => {
    if (actionLoading) return;
    if (!window.confirm(t("confirm.deleteCase") || "Are you sure you want to delete this case?")) return;

    const caseData = cases.find((item) => item.id === id);
    try {
      const relatedSessionsSnapshot = await getDocs(
        query(collection(db, "sessions"), where("caseId", "==", id))
      );
      for (const session of relatedSessionsSnapshot.docs) {
        await logActivity({
          action: "DELETE_SESSION",
          user: auth.currentUser,
          entityType: "SESSION",
          targetId: session.id,
          targetName: session.data().caseNumber || "",
          details: { caseId: id },
        });
        await deleteDoc(doc(db, "sessions", session.id));
      }

      const filesSnapshot = await getDocs(
        query(collection(db, "caseFiles"), where("caseId", "==", id))
      );
      for (const fileDoc of filesSnapshot.docs) {
        await deleteDoc(fileDoc.ref);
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
        title: t("notifications.deleteCaseTitle") || "Case Deleted",
        message: t("notifications.deleteCaseMsg", { number: caseData?.caseNumber }) || `Case #${caseData?.caseNumber} deleted`,
        type: "CASE",
        route: "/cases",
        targetId: id,
        priority: "high",
        createdBy: auth.currentUser?.displayName || auth.currentUser?.email,
        createdById: auth.currentUser?.uid,
      });

      await deleteDoc(doc(db, "cases", id));
    } catch (error) {
      console.error(error);
      alert(t("errors.deleteFailed") || "Deletion failed");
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
    const client = clientsMap[item.clientId];
    setClientSearch(client?.name || item.clientName || "");
    setCaseNumber(item.caseNumber || "");
    setCaseType(item.caseType || "");
    setCourt(item.court || "");
    setStatus(item.status || "new");
    setSessionDate(item.sessionDate || "");
    setNotes(item.notes || "");
    setFiles([]);
    setFormError("");

    const filesSnapshot = await getDocs(
      query(collection(db, "caseFiles"), where("caseId", "==", item.id))
    );
    setExistingFiles(
      filesSnapshot.docs.map(docItem => ({
        id: docItem.id,
        ...docItem.data(),
      }))
    );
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
    setClientSearch("");
    setShowClients(false);
    setCaseNumber("");
    setCaseType("");
    setCourt("");
    setStatus("new");
    setSessionDate("");
    setNotes("");
    setFiles([]);
    setExistingFiles([]);
    setEditingId(null);
    setUploadProgress(0);
    setFormError("");
  };

  const openCaseDetails = async (caseItem) => {
    const caseSnap = await getDoc(doc(db, "cases", caseItem.id));
    if (!caseSnap.exists()) {
      return alert(t("errors.caseNotFound") || "Case not found");
    }

    const latestCase = {
      id: caseSnap.id,
      ...caseSnap.data(),
    };

    const filesSnapshot = await getDocs(
      query(collection(db, "caseFiles"), where("caseId", "==", latestCase.id))
    );
    const caseFiles = filesSnapshot.docs.map(docItem => ({
      id: docItem.id,
      ...docItem.data(),
    }));

    await logActivity({
      action: "VIEW_CASE",
      user: auth.currentUser,
      entityType: "CASE",
      targetId: caseItem.id,
      targetName: caseItem.caseNumber,
      details: {
        clientName: getClientFullName(latestCase),
        caseType: latestCase.caseType,
        status: latestCase.status,
      },
    });

    const clientFullName = getClientFullName(latestCase);
    const html = CaseDetailsTemplate({ latestCase, caseFiles, clientFullName, isArabic, t });
    const blob = new Blob([html], { type: "text/html" });
    const url = URL.createObjectURL(blob);
    const newWindow = window.open(url, "_blank");
    newWindow?.addEventListener("beforeunload", () =>
      URL.revokeObjectURL(url)
    );
  };

  const exportPDF = async () => {
    try {
      await exportElementToPDF({
        elementId: "report-layout",
        fileName: "cases-report",
      });

      await logActivity({
        action: "EXPORT_CASES_PDF",
        user: auth.currentUser,
        entityType: "CASE",
        targetName: "Cases PDF",
        details: { count: filteredCases.length },
      });
    } catch (error) {
      console.error("PDF Export Error:", error);
      alert(`PDF Error:\n\n${error.message}`);
    }
  };

  if (loading) return <div className="p-10 text-center text-2xl dark:text-white">⏳ {t("loading") || "Loading data..."}</div>;

  return (
    <div className="p-4 md:p-10 bg-gray-50 dark:bg-gray-950 min-h-screen" dir={isArabic ? "rtl" : "ltr"}>
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5 mb-10">
        <StatCard title={t("totalCases") || "Total Cases"} value={stats.casesCount} icon="⚖️" color="blue" />
        <StatCard title={t("totalClients") || "Total Clients"} value={stats.clientsCount} icon="👥" color="purple" />
        <StatCard title={t("totalFiles") || "Total Files"} value={stats.filesCount} icon="📁" color="green" />
        <StatCard title={t("upcomingSessions") || "Upcoming Sessions"} value={stats.upcomingSessions} icon="📅" color="yellow" />
      </div>

      <div className="flex flex-col lg:flex-row lg:justify-between lg:items-center gap-4 mb-6">
        <h1 className="text-3xl
         font-bold dark:text-white flex items-center gap-2">
          <span>⚖️</span> {t("casesManagement")}
        </h1>
        <div className="flex flex-wrap gap-3">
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
            className="bg-blue-600 hover:bg-blue-700 text-white px-5 py-2.5 rounded-2xl font-bold transition flex items-center gap-2"
          >
            <span>📊</span> Excel
          </button>
          <button
            onClick={exportPDF}
            className="bg-emerald-600 hover:bg-emerald-700 text-white px-5 py-2.5 rounded-2xl font-bold transition flex items-center gap-2"
          >
            <span>📄</span> PDF
          </button>
          <div className="bg-white dark:bg-gray-900 border dark:border-gray-800 text-gray-800 dark:text-gray-200 px-5 py-2.5 rounded-2xl text-sm font-semibold flex items-center shadow-sm">
            {t("filteredResults") || "Filtered:"} {filteredCases.length}
          </div>
        </div>
      </div>

      <div className="bg-white dark:bg-gray-900 p-6 md:p-8 rounded-3xl shadow-sm mb-8 border dark:border-gray-800">
        {formError && (
          <div className="mb-6 bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-900 text-red-700 dark:text-red-300 px-4 py-3 rounded-2xl flex items-center justify-between text-sm">
            <span>⚠️ {formError}</span>
            <button onClick={() => setFormError("")} className="font-bold text-lg leading-none">&times;</button>
          </div>
        )}

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <SectionHeader title={t("caseInformation") || "Basic Case Information"} icon="⚖️" />
          <div className="relative md:col-span-2" ref={clientSearchRef}>
            <FormField label={t("clientName")} required>
              <input
                type="text"
                placeholder={t("searchClient") || "Search and select client..."}
                value={clientSearch}
                onFocus={() => setShowClients(true)}
                onChange={(e) => {
                  setClientSearch(e.target.value);
                  setShowClients(true);
                }}
                className="border p-3.5 rounded-2xl w-full bg-gray-50/50 dark:bg-gray-800 dark:text-white dark:border-gray-700 focus:outline-none focus:ring-2 focus:ring-blue-500 transition"
              />
            </FormField>
            {showClients && (
              <div className="absolute z-50 mt-1 w-full bg-white dark:bg-gray-900 border dark:border-gray-700 rounded-2xl shadow-xl max-h-60 overflow-y-auto">
                {clientsList.filter((c) => {
                  const clientName = c.name || c.clientName || "";
                  return clientName.toLowerCase().includes(clientSearch.toLowerCase());
                }).map((client) => (
                  <div
                    key={client.id}
                    onClick={() => {
                      setClientId(client.id);
                      setClientSearch(client.name || client.clientName);
                      setShowClients(false);
                      setFormError("");
                    }}
                    className="p-3.5 cursor-pointer hover:bg-blue-50 dark:hover:bg-gray-800 transition text-gray-800 dark:text-gray-200 border-b border-gray-50 dark:border-gray-800 last:border-0"
                  >
                    {client.name || client.clientName}
                  </div>
                ))}
                {clientsList.filter((c) => {
                  const clientName = c.name || c.clientName || "";
                  return clientName.toLowerCase().includes(clientSearch.toLowerCase());
                }).length === 0 && (
                  <div className="p-4 text-center text-gray-400">{t("cases.noResults") || "No results found"}</div>
                )}
              </div>
            )}
          </div>

          <FormField label={t("caseNumber")} required>
            <input
              type="text"
              placeholder={t("caseNumber") || "e.g., 2026/105"}
              value={caseNumber}
              onChange={(e) => setCaseNumber(e.target.value)}
              className="border p-3.5 rounded-2xl bg-gray-50/50 dark:bg-gray-800 dark:text-white dark:border-gray-700 focus:outline-none focus:ring-2 focus:ring-blue-500 transition"
            />
          </FormField>

          <FormField label={t("caseType")} required>
            <input
              type="text"
              placeholder={t("caseType") || "e.g., Civil / Commercial"}
              value={caseType}
              onChange={(e) => setCaseType(e.target.value)}
              className="border p-3.5 rounded-2xl bg-gray-50/50 dark:bg-gray-800 dark:text-white dark:border-gray-700 focus:outline-none focus:ring-2 focus:ring-blue-500 transition"
            />
          </FormField>

          <FormField label={t("court")} required>
            <input
              type="text"
              placeholder={t("court") || "e.g., Court of Appeal"}
              value={court}
              onChange={(e) => setCourt(e.target.value)}
              className="border p-3.5 rounded-2xl bg-gray-50/50 dark:bg-gray-800 dark:text-white dark:border-gray-700 focus:outline-none focus:ring-2 focus:ring-blue-500 transition"
            />
          </FormField>

          <FormField label={t("status")}>
            <select
              value={status}
              onChange={(e) => setStatus(e.target.value)}
              className="border p-3.5 rounded-2xl bg-gray-50/50 dark:bg-gray-800 dark:text-white dark:border-gray-700 focus:outline-none focus:ring-2 focus:ring-blue-500 transition cursor-pointer"
            >
              <option value="new">🟢 {t("new") || "New"}</option>
              <option value="active">🔵 {t("active") || "Active"}</option>
              <option value="postponed">🟠 {t("postponed") || "Postponed"}</option>
              <option value="judgment">🟣 {t("judgment") || "Reserved for Judgment"}</option>
              <option value="closed">⚫ {t("closed") || "Closed"}</option>
            </select>
          </FormField>

          <FormField label={t("sessionDate")} className="md:col-span-2">
            <input
              type="date"
              value={sessionDate}
              onChange={(e) => setSessionDate(e.target.value)}
              className="border p-3.5 rounded-2xl bg-gray-50/50 dark:bg-gray-800 dark:text-white dark:border-gray-700 focus:outline-none focus:ring-2 focus:ring-blue-500 transition"
            />
          </FormField>

         <SectionHeader
  title={t("caseAttachments")}
  icon="📁"
/>
          <div className="md:col-span-2 flex flex-col gap-2">
            <label className="text-sm font-semibold text-gray-700 dark:text-gray-300">
              {t("uploadNewFiles")}
            </label>
            <input
              type="file"
              multiple
              onChange={(e) => setFiles(Array.from(e.target.files))}
              className="border border-dashed p-6 rounded-2xl bg-gray-50/50 dark:bg-gray-800/50 dark:text-gray-300 dark:border-gray-700 cursor-pointer file:mr-4 file:py-2 file:px-4 file:rounded-xl file:border-0 file:text-sm file:font-semibold file:bg-blue-50 file:text-blue-700 dark:file:bg-gray-700 dark:file:text-gray-200"
            />
            {files.length > 0 && (
              <div className="bg-emerald-50 dark:bg-emerald-950/30 text-emerald-700 dark:text-emerald-300 p-3 rounded-xl flex items-center gap-2 text-sm">
                <span>📎</span> {t("filesReady", { count: files.length }) || `${files.length} files ready for upload`}
              </div>
            )}
          </div>

          {editingId && existingFiles.length > 0 && (
            <div className="md:col-span-2 border dark:border-gray-700 rounded-2xl p-4 bg-gray-50/50 dark:bg-gray-800/20">
              <h4 className="font-bold text-sm mb-3 dark:text-white flex items-center gap-2">
                <span>📂</span> {t("currentFiles") || "Current Attached Files"}
              </h4>
              <div className="space-y-2">
                {existingFiles.map((file) => (
                  <div key={`${file.name}-${file.url}`} className="flex items-center justify-between border dark:border-gray-700 bg-white dark:bg-gray-900 rounded-xl p-3 shadow-2xs">
                    <div className="flex items-center gap-3 overflow-hidden">
                      <span className="text-xl">📄</span>
                      <span className="font-medium text-sm truncate dark:text-white">{file.name}</span>
                      <button
                        type="button"
                        onClick={() => setPreviewFile(file)}
                        className="text-blue-600 dark:text-blue-400 hover:underline text-xs shrink-0 font-medium"
                      >
                        👁️ {t("preview") || "Preview"}
                      </button>
                      <a
                        href={file.url}
                        target="_blank"
                        rel="noreferrer"
                        download
                        className="text-emerald-600 dark:text-emerald-400 hover:underline text-xs shrink-0 font-medium"
                      >
                        ⬇️ {t("download") || "Download"}
                      </a>
                    </div>
                    <button
                      type="button"
                      onClick={async () => {
                        if (!window.confirm(t("confirm.deleteFile") || "Delete this file?")) return;
                        try {
                          await deleteDoc(doc(db, "caseFiles", file.id));
                          setExistingFiles((prev) => prev.filter((f) => f.id !== file.id));
                          await logActivity({
                            action: "DELETE_CASE_FILE",
                            user: auth.currentUser,
                            entityType: "CASE_FILE",
                            targetId: file.id,
                            targetName: file.name,
                            details: { caseId: editingId },
                          });
                        } catch (error) {
                          console.error("Delete File Error:", error);
                          alert(t("errors.deleteFileFailed") || "Failed to delete file");
                        }
                      }}
                      className="text-red-500 hover:text-red-700 text-xs font-bold px-2 py-1"
                    >
                      ✕ {t("delete") || "Delete"}
                    </button>
                  </div>
                ))}
              </div>
            </div>
          )}

          <SectionHeader
  title={t("caseNotes")}
  icon="📝"
/>
          <FormField label={t("notes")} className="md:col-span-2">
            <textarea
              rows="3"
              placeholder={t("notes") || "Add any relevant notes or details..."}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              className="border p-3.5 rounded-2xl bg-gray-50/50 dark:bg-gray-800 dark:text-white dark:border-gray-700 focus:outline-none focus:ring-2 focus:ring-blue-500 transition"
            />
          </FormField>
        </div>

        {uploading && (
          <div className="mt-6">
            <div className="flex justify-between text-sm font-semibold mb-2 dark:text-white">
              <span>{t("uploadingFiles") || "Uploading files..."}</span>
              <span>{uploadProgress}%</span>
            </div>
            <div className="w-full bg-gray-200 dark:bg-gray-800 rounded-full h-2.5 overflow-hidden">
              <div className="bg-blue-600 h-2.5 transition-all duration-300" style={{ width: `${uploadProgress}%` }}></div>
            </div>
          </div>
        )}

        <div className="flex flex-wrap gap-4 mt-8 pt-6 border-t border-gray-100 dark:border-gray-800">
          <button
            type="button"
            disabled={actionLoading}
            onClick={editingId ? updateCase : addCase}
            className="bg-blue-600 hover:bg-blue-700 disabled:opacity-50 text-white px-8 py-3.5 rounded-2xl font-bold transition flex items-center gap-2 shadow-lg shadow-blue-600/20"
          >
            <span>{editingId ? "💾" : "➕"}</span>
            {editingId ? t("updateCase") : t("addCase")}
          </button>
          {editingId && (
            <button
              type="button"
              disabled={actionLoading}
              onClick={clearForm}
              className="bg-gray-100 hover:bg-gray-200 dark:bg-gray-800 dark:hover:bg-gray-700 dark:text-white px-6 py-3.5 rounded-2xl font-bold transition"
            >
              {t("cancel") || "Cancel"}
            </button>
          )}
        </div>
      </div>

      <div className="bg-white dark:bg-gray-900 p-6 md:p-8 rounded-3xl shadow-sm border dark:border-gray-800">
        <div className="flex flex-col md:flex-row justify-between items-stretch md:items-center gap-4 mb-6">
          <h2 className="text-xl font-bold dark:text-white flex items-center gap-2">
            <span>📋</span> {t("casesList") || "Cases List"}
          </h2>
          <div className="flex flex-wrap gap-3">
            <input
              type="text"
              placeholder={t("searchCases") || "Search by case number or client..."}
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="border px-4 py-2.5 rounded-2xl bg-gray-50/50 dark:bg-gray-800 dark:text-white dark:border-gray-700 focus:outline-none focus:ring-2 focus:ring-blue-500 text-sm transition min-w-[240px]"
            />
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="border px-4 py-2.5 rounded-2xl bg-gray-50/50 dark:bg-gray-800 dark:text-white dark:border-gray-700 focus:outline-none focus:ring-2 focus:ring-blue-500 text-sm transition cursor-pointer"
            >
              <option value="">{t("filtersallStatuses") || "All Statuses"}</option>
              {uniqueStatuses.map((st) => (
                <option key={st} value={st}>
                  {st}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div id="report-layout" className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b dark:border-gray-800 text-gray-400 text-xs font-bold uppercase tracking-wider">
                <th className="p-4">{t("caseNumber")}</th>
                <th className="p-4">{t("clientName")}</th>
                <th className="p-4">{t("caseType")}</th>
                <th className="p-4">{t("court")}</th>
                <th className="p-4">{t("status")}</th>
                <th className="p-4">{t("sessionDate")}</th>
                <th className="p-4 text-center">{t("files")}</th>
                <th className="p-4 text-end">{t("actions")}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100 dark:divide-gray-800 text-sm">
              {filteredCases.map((caseItem) => {
                const clientFullName = getClientFullName(caseItem);
                const fCount = filesCountMap[caseItem.id] || 0;
                return (
                  <tr key={caseItem.id} className="hover:bg-gray-50/50 dark:hover:bg-gray-800/50 transition">
                    <td className="p-4 font-bold dark:text-white">{caseItem.caseNumber || "—"}</td>
                    <td className="p-4 font-medium text-gray-800 dark:text-gray-200">{clientFullName || "—"}</td>
                    <td className="p-4 text-gray-600 dark:text-gray-400">{caseItem.caseType || "—"}</td>
                    <td className="p-4 text-gray-600 dark:text-gray-400">{caseItem.court || "—"}</td>
                    <td className="p-4">
                      <StatusBadge status={caseItem.status} t={t} />
                    </td>
                    <td className="p-4 text-gray-600 dark:text-gray-400">{caseItem.sessionDate || "—"}</td>
                    <td className="p-4 text-center">
                      <span className="bg-gray-100 dark:bg-gray-800 text-gray-800 dark:text-gray-300 px-2.5 py-1 rounded-full text-xs font-bold">
                        {fCount}
                      </span>
                    </td>
                    <td className="p-4 text-end">
                      <div className="flex items-center justify-end gap-2">
                        <button
                          onClick={() => openCaseDetails(caseItem)}
                          className="p-2 hover:bg-blue-50 dark:hover:bg-blue-950/40 text-blue-600 dark:text-blue-400 rounded-xl transition"
                          title={t("preview") || "Preview"}
                        >
                          👁️
                        </button>
                        <button
                          onClick={() => startEdit(caseItem)}
                          className="p-2 hover:bg-amber-50 dark:hover:bg-amber-950/40 text-amber-600 dark:text-amber-400 rounded-xl transition"
                          title={t("edit") || "Edit"}
                        >
                          ✏️
                        </button>
                        <button
                          onClick={() => deleteCase(caseItem.id)}
                          className="p-2 hover:bg-red-50 dark:hover:bg-red-950/40 text-red-600 dark:text-red-400 rounded-xl transition"
                          title={t("delete") || "Delete"}
                        >
                          🗑️
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })}
              {filteredCases.length === 0 && (
                <tr>
                  <td colSpan="8" className="p-8 text-center text-gray-400">
                    {t("noResults") || "No cases found"}
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {previewFile && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-xs p-4">
          <div className="bg-white dark:bg-gray-900 rounded-3xl max-w-4xl w-full max-h-[90vh] flex flex-col shadow-2xl overflow-hidden border dark:border-gray-800">
            <div className="flex items-center justify-between p-4 border-b dark:border-gray-800">
              <h3 className="font-bold text-lg truncate dark:text-white">{previewFile.name}</h3>
              <button
                onClick={() => setPreviewFile(null)}
                className="text-gray-500 hover:text-gray-700 dark:hover:text-gray-300 font-bold text-xl px-2"
              >
                &times;
              </button>
            </div>
            <div className="p-4 flex-1 overflow-auto flex items-center justify-center bg-gray-50 dark:bg-gray-950">
              {previewFile.type?.startsWith("image/") ? (
                <img src={previewFile.url} alt={previewFile.name} className="max-h-[70vh] object-contain rounded-2xl shadow-md" />
              ) : previewFile.type === "application/pdf" ? (
                <iframe src={previewFile.url} title={previewFile.name} className="w-full h-[70vh] rounded-2xl border-0" />
              ) : (
                <div className="text-center py-12">
                  <span className="text-5xl block mb-4">📄</span>
                  <p className="dark:text-white font-medium mb-4">{t("noPreviewAvailable") || "Preview not available for this file type."}</p>
                  <a
                    href={previewFile.url}
                    target="_blank"
                    rel="noreferrer"
                    download
                    className="bg-blue-600 text-white px-6 py-2.5 rounded-2xl font-bold inline-block"
                  >
                    {t("downloadFile") || "Download File"}
                  </a>
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}