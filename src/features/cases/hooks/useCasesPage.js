import { useEffect, useMemo, useRef, useState } from "react";
import { useTranslation } from "react-i18next";

import { auth } from "../../../firebase";
import { createGlobalNotification } from "../../../context/NotificationContext";
import { logActivity } from "../../../utils/logActivity";
import exportElementToPDF from "../../../utils/pdfService";
import {
  createCaseDocument,
  createCaseFileDocument,
  createSessionForCase,
  deleteCaseDocument,
  deleteCaseFileById,
  deleteCaseFiles,
  deleteCaseSessions,
  getCaseById,
  getCaseFilesByCaseId,
  subscribeCasesData,
  updateCaseDocument,
  updateLinkedSession,
  uploadCaseFiles,
} from "../services/casesService";
import { createCaseDetailsTemplate } from "../utils/caseDetailsTemplate";

export function useCasesPage() {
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
  const [isCaseModalOpen, setIsCaseModalOpen] = useState(false);
  const [caseModalMode, setCaseModalMode] = useState("create");
  const [selectedCase, setSelectedCase] = useState(null);
  const [isDeleteDialogOpen, setIsDeleteDialogOpen] = useState(false);
  const [pendingFileDelete, setPendingFileDelete] = useState(null);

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

    const unsubscribe = subscribeCasesData({
      onCases: (casesData) => {
        setCases(casesData);
        const today = new Date();
        today.setHours(0, 0, 0, 0);
        const upcoming = casesData.filter(
          (item) => item.sessionDate && new Date(item.sessionDate) >= today
        ).length;
        setStats((prev) => ({
          ...prev,
          casesCount: casesData.length,
          upcomingSessions: upcoming,
        }));
      },
      onClients: (clientsData) => {
        setClientsList(clientsData);
        setStats((prev) => ({
          ...prev,
          clientsCount: clientsData.length,
        }));
        setLoading(false);
      },
      onCaseFiles: ({ size, counts }) => {
        setFilesCountMap(counts);
        setStats((prev) => ({
          ...prev,
          filesCount: size,
        }));
      },
      onCasesError: (error) => {
        console.error("Error fetching cases:", error);
        setLoading(false);
      },
      onClientsError: (error) => {
        console.error("Error fetching clients:", error);
        setLoading(false);
      },
      onCaseFilesError: (error) => {
        console.error("Error fetching case files:", error);
      },
    });

    return unsubscribe;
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

  const clientsMap = useMemo(() => {
    return Object.fromEntries(clientsList.map((client) => [client.id, client]));
  }, [clientsList]);

  const normalizedSearch = search.trim().toLowerCase();
  const uniqueStatuses = useMemo(() => {
    const statuses = cases.map((item) => item.status).filter(Boolean);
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
    return cases.filter((item) => {
      const clientFullName = getClientFullName(item);
      const matchesSearch =
        clientFullName.toLowerCase().includes(normalizedSearch) ||
        String(item.caseNumber || "").toLowerCase().includes(normalizedSearch);
      const matchesStatus = statusFilter === "" || item.status === statusFilter;
      return matchesSearch && matchesStatus;
    });
  }, [cases, normalizedSearch, statusFilter, clientsMap]);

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

  const resetFormState = () => {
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

  const persistUploadedFiles = async ({ uploadedFiles, caseId, clientIdValue, clientNameValue, targetCaseNumber }) => {
    for (const file of uploadedFiles) {
      await createCaseFileDocument({
        file,
        caseId,
        caseNumber: targetCaseNumber,
        clientId: clientIdValue,
        clientName: clientNameValue,
        category: t("cases.documentCategory") || "Case Document",
        uploadedBy: auth.currentUser?.displayName || auth.currentUser?.email || "User",
      });
    }
  };

  const uploadSelectedFiles = async () => {
    return uploadCaseFiles(files, {
      onProgress: setUploadProgress,
    });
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

    resetFormState();
    setIsCaseModalOpen(false);
    setSelectedCase(null);
  };

  const openCreateCaseModal = () => {
    resetFormState();
    setCaseModalMode("create");
    setSelectedCase(null);
    setIsCaseModalOpen(true);
  };

  const openEditCaseModal = async (item) => {
    await logActivity({
      action: "EDIT_CASE_FORM_OPEN",
      user: auth.currentUser,
      entityType: "CASE",
      targetId: item.id,
      targetName: item.caseNumber,
    });

    setCaseModalMode("edit");
    setSelectedCase(item);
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
    setIsCaseModalOpen(true);

    const filesData = await getCaseFilesByCaseId(item.id);
    setExistingFiles(filesData);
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
      const uploadedFiles = files.length > 0 ? await uploadSelectedFiles() : [];
      if (uploadedFiles.length > 0) {
        await logActivity({
          action: "UPLOAD_CASE_FILES",
          user: auth.currentUser,
          entityType: "CASE",
          targetName: caseNumber,
          details: {
            filesCount: uploadedFiles.length,
            fileNames: uploadedFiles.map((file) => file.name),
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

      const docRef = await createCaseDocument({
        clientId,
        clientName: selectedClient?.name || "",
        caseNumber: caseNumber.trim(),
        caseType: caseType.trim(),
        court: court.trim(),
        status: status.trim() || "new",
        sessionDate,
        notes: notes.trim(),
      });

      await persistUploadedFiles({
        uploadedFiles,
        caseId: docRef.id,
        clientIdValue: clientId,
        clientNameValue: selectedClient.name,
        targetCaseNumber: caseNumber.trim(),
      });

      await createSessionForCase({
        caseId: docRef.id,
        clientId,
        clientName: selectedClient?.name || "",
        caseNumber: caseNumber.trim(),
        court: court.trim(),
        sessionDate,
        status: t("sessions.upcoming") || "Upcoming",
        notes: t("sessions.autoCreated") || "Auto-created session",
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
        message:
          t("notifications.newCaseMsg", { number: caseNumber }) ||
          `Case #${caseNumber} created`,
        type: "CASE",
        route: "/cases",
        targetId: docRef.id,
        priority: "normal",
        createdBy: auth.currentUser?.displayName || auth.currentUser?.email,
        createdById: auth.currentUser?.uid,
      });

      await clearForm();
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
      const selectedClient = clientsMap[clientId];
      if (!selectedClient) {
        setFormError(t("errors.clientNotFound") || "Selected client not found");
        setActionLoading(false);
        return;
      }

      const uploadedFiles = files.length > 0 ? await uploadSelectedFiles() : [];
      if (uploadedFiles.length > 0) {
        await logActivity({
          action: "UPLOAD_CASE_FILES",
          user: auth.currentUser,
          entityType: "CASE",
          targetId: editingId,
          targetName: caseNumber,
          details: {
            filesCount: uploadedFiles.length,
            fileNames: uploadedFiles.map((file) => file.name),
          },
        });
      }

      await updateCaseDocument(editingId, {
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
        await persistUploadedFiles({
          uploadedFiles,
          caseId: editingId,
          clientIdValue: clientId,
          clientNameValue: selectedClient?.name || "",
          targetCaseNumber: caseNumber.trim(),
        });
      }

      const relatedSession = await updateLinkedSession(editingId, {
        caseNumber: caseNumber.trim(),
        court: court.trim(),
        date: sessionDate || new Date().toISOString().split("T")[0],
        clientId,
        clientName: selectedClient?.name || "",
      });

      if (relatedSession) {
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
        message:
          t("notifications.updateCaseMsg", { number: caseNumber }) ||
          `Case #${caseNumber} updated`,
        type: "CASE",
        route: "/cases",
        targetId: editingId,
        priority: "normal",
        createdBy: auth.currentUser?.displayName || auth.currentUser?.email,
        createdById: auth.currentUser?.uid,
      });

      await clearForm();
    } catch (error) {
      console.error(error);
      setFormError(t("errors.updateFailed") || "Update failed");
    } finally {
      setActionLoading(false);
    }
  };

  const deleteCase = async (id) => {
    if (actionLoading) return;

    const caseData = cases.find((item) => item.id === id);
    try {
      const sessions = await deleteCaseSessions(id);
      for (const session of sessions) {
        await logActivity({
          action: "DELETE_SESSION",
          user: auth.currentUser,
          entityType: "SESSION",
          targetId: session.id,
          targetName: session.data().caseNumber || "",
          details: { caseId: id },
        });
      }

      await deleteCaseFiles(id);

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
        message:
          t("notifications.deleteCaseMsg", { number: caseData?.caseNumber }) ||
          `Case #${caseData?.caseNumber} deleted`,
        type: "CASE",
        route: "/cases",
        targetId: id,
        priority: "high",
        createdBy: auth.currentUser?.displayName || auth.currentUser?.email,
        createdById: auth.currentUser?.uid,
      });

      await deleteCaseDocument(id);
    } catch (error) {
      console.error(error);
      alert(t("errors.deleteFailed") || "Deletion failed");
    }
  };

  const removeExistingFile = async (file) => {
    setPendingFileDelete(file);
  };

  const confirmRemoveExistingFile = async () => {
    if (!pendingFileDelete) return;

    try {
      await deleteCaseFileById(pendingFileDelete.id);
      setExistingFiles((prev) => prev.filter((item) => item.id !== pendingFileDelete.id));
      await logActivity({
        action: "DELETE_CASE_FILE",
        user: auth.currentUser,
        entityType: "CASE_FILE",
        targetId: pendingFileDelete.id,
        targetName: pendingFileDelete.name,
        details: { caseId: editingId },
      });
    } catch (error) {
      console.error("Delete File Error:", error);
      alert(t("errors.deleteFileFailed") || "Failed to delete file");
    } finally {
      setPendingFileDelete(null);
    }
  };

  const cancelRemoveExistingFile = () => {
    setPendingFileDelete(null);
  };

  const openCaseDetails = async (caseItem) => {
    const latestCase = await getCaseById(caseItem.id);
    if (!latestCase) {
      alert(t("errors.caseNotFound") || "Case not found");
      return;
    }

    const caseFiles = await getCaseFilesByCaseId(latestCase.id);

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
    const html = createCaseDetailsTemplate({ latestCase, caseFiles, clientFullName, isArabic, t });
    const blob = new Blob([html], { type: "text/html" });
    const url = URL.createObjectURL(blob);
    const newWindow = window.open(url, "_blank");
    newWindow?.addEventListener("beforeunload", () => URL.revokeObjectURL(url));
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

  const requestDeleteCase = (item) => {
    setSelectedCase(item);
    setIsDeleteDialogOpen(true);
  };

  const confirmDeleteCase = async () => {
    if (!selectedCase) return;
    await deleteCase(selectedCase.id);
    setIsDeleteDialogOpen(false);
    setSelectedCase(null);
  };

  const cancelDeleteCase = () => {
    setIsDeleteDialogOpen(false);
    setSelectedCase(null);
  };

  return {
    t,
    isArabic,
    cases,
    clientsList,
    loading,
    actionLoading,
    formError,
    setFormError,
    clientId,
    setClientId,
    clientSearch,
    setClientSearch,
    showClients,
    setShowClients,
    caseNumber,
    setCaseNumber,
    caseType,
    setCaseType,
    court,
    setCourt,
    status,
    setStatus,
    sessionDate,
    setSessionDate,
    notes,
    setNotes,
    files,
    setFiles,
    existingFiles,
    setExistingFiles,
    editingId,
    uploading,
    uploadProgress,
    isCaseModalOpen,
    caseModalMode,
    selectedCase,
    isDeleteDialogOpen,
    pendingFileDelete,
    search,
    setSearch,
    statusFilter,
    setStatusFilter,
    previewFile,
    setPreviewFile,
    stats,
    filesCountMap,
    clientSearchRef,
    clientsMap,
    filteredCases,
    uniqueStatuses,
    getClientFullName,
    addCase,
    updateCase,
    deleteCase,
    openCreateCaseModal,
    openEditCaseModal,
    requestDeleteCase,
    confirmDeleteCase,
    cancelDeleteCase,
    confirmRemoveExistingFile,
    cancelRemoveExistingFile,
    clearForm,
    openCaseDetails,
    exportPDF,
    removeExistingFile,
  };
}
