import StatCard from "../features/cases/components/StatCard";
import StatusBadge from "../features/cases/components/StatusBadge";
import CaseModal from "../features/cases/components/CaseModal";
import ConfirmDialog from "../features/cases/components/ConfirmDialog";
import CaseForm from "../features/cases/components/CaseForm";
import { useCasesPage } from "../features/cases/hooks/useCasesPage";

export default function Cases() {
  const {
    t,
    isArabic,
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
    editingId,
    uploading,
    uploadProgress,
    isCaseModalOpen,
    caseModalMode,
    isDeleteDialogOpen,
    selectedCase,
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
    clientsList,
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
  } = useCasesPage();

  if (loading) {
    return (
      <div className="p-10 text-center text-2xl dark:text-white">
        ⏳ {t("loading") || "Loading data..."}
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50 p-4 dark:bg-gray-950 md:p-10" dir={isArabic ? "rtl" : "ltr"}>
      <div className="mb-10 grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard title={t("totalCases") || "Total Cases"} value={stats.casesCount} icon="⚖️" color="blue" />
        <StatCard title={t("totalClients") || "Total Clients"} value={stats.clientsCount} icon="👥" color="purple" />
        <StatCard title={t("totalFiles") || "Total Files"} value={stats.filesCount} icon="📁" color="green" />
        <StatCard title={t("upcomingSessions") || "Upcoming Sessions"} value={stats.upcomingSessions} icon="📅" color="yellow" />
      </div>

      <div className="mb-6 flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
        <h1 className="flex items-center gap-2 text-3xl font-bold dark:text-white">
          <span>⚖️</span> {t("casesManagement")}
        </h1>
        <div className="flex flex-wrap gap-3">
          <button
            onClick={openCreateCaseModal}
            className="flex items-center gap-2 rounded-2xl bg-blue-600 px-5 py-2.5 font-bold text-white transition hover:bg-blue-700"
          >
            <span>➕</span> {t("addCase")}
          </button>
          <button
            onClick={exportPDF}
            className="flex items-center gap-2 rounded-2xl bg-emerald-600 px-5 py-2.5 font-bold text-white transition hover:bg-emerald-700"
          >
            <span>📄</span> PDF
          </button>
          <div className="flex items-center rounded-2xl border bg-white px-5 py-2.5 text-sm font-semibold text-gray-800 shadow-sm dark:border-gray-800 dark:bg-gray-900 dark:text-gray-200">
            {t("filteredResults") || "Filtered:"} {filteredCases.length}
          </div>
        </div>
      </div>

      <div className="mb-8 rounded-3xl border bg-white p-6 shadow-sm dark:border-gray-800 dark:bg-gray-900 md:p-8">
        <div className="mb-6 flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
          <h2 className="flex items-center gap-2 text-xl font-bold dark:text-white">
            <span>📋</span> {t("casesList") || "Cases List"}
          </h2>
          <div className="flex flex-wrap gap-3">
            <input
              type="text"
              placeholder={t("searchCases") || "Search by case number or client..."}
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="min-w-[240px] rounded-2xl border bg-gray-50/50 px-4 py-2.5 text-sm transition focus:outline-none focus:ring-2 focus:ring-blue-500 dark:border-gray-700 dark:bg-gray-800 dark:text-white"
            />
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="cursor-pointer rounded-2xl border bg-gray-50/50 px-4 py-2.5 text-sm transition focus:outline-none focus:ring-2 focus:ring-blue-500 dark:border-gray-700 dark:bg-gray-800 dark:text-white"
            >
              <option value="">{t("filtersallStatuses") || "All Statuses"}</option>
              {uniqueStatuses.map((item) => (
                <option key={item} value={item}>
                  {item}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div id="report-layout" className="overflow-x-auto">
          <table className="w-full border-collapse text-left">
            <thead>
              <tr className="border-b text-xs font-bold uppercase tracking-wider text-gray-400 dark:border-gray-800">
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
            <tbody className="divide-y divide-gray-100 text-sm dark:divide-gray-800">
              {filteredCases.map((caseItem) => {
                const clientFullName = getClientFullName(caseItem);
                const fCount = filesCountMap[caseItem.id] || 0;

                return (
                  <tr key={caseItem.id} className="transition hover:bg-gray-50/50 dark:hover:bg-gray-800/50">
                    <td className="p-4 font-bold dark:text-white">{caseItem.caseNumber || "—"}</td>
                    <td className="p-4 font-medium text-gray-800 dark:text-gray-200">{clientFullName || "—"}</td>
                    <td className="p-4 text-gray-600 dark:text-gray-400">{caseItem.caseType || "—"}</td>
                    <td className="p-4 text-gray-600 dark:text-gray-400">{caseItem.court || "—"}</td>
                    <td className="p-4">
                      <StatusBadge status={caseItem.status} t={t} />
                    </td>
                    <td className="p-4 text-gray-600 dark:text-gray-400">{caseItem.sessionDate || "—"}</td>
                    <td className="p-4 text-center">
                      <span className="rounded-full bg-gray-100 px-2.5 py-1 text-xs font-bold text-gray-800 dark:bg-gray-800 dark:text-gray-300">
                        {fCount}
                      </span>
                    </td>
                    <td className="p-4 text-end">
                      <div className="flex items-center justify-end gap-2">
                        <button
                          onClick={() => openCaseDetails(caseItem)}
                          className="rounded-xl p-2 text-blue-600 transition hover:bg-blue-50 dark:text-blue-400 dark:hover:bg-blue-950/40"
                          title={t("preview") || "Preview"}
                        >
                          👁️
                        </button>
                        <button
                          onClick={() => openEditCaseModal(caseItem)}
                          className="rounded-xl p-2 text-amber-600 transition hover:bg-amber-50 dark:text-amber-400 dark:hover:bg-amber-950/40"
                          title={t("edit") || "Edit"}
                        >
                          ✏️
                        </button>
                        <button
                          onClick={() => requestDeleteCase(caseItem)}
                          className="rounded-xl p-2 text-red-600 transition hover:bg-red-50 dark:text-red-400 dark:hover:bg-red-950/40"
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

      <CaseModal
        open={isCaseModalOpen}
        title={caseModalMode === "edit" ? t("updateCase") : t("addCase")}
        onClose={clearForm}
      >
        <CaseForm
          mode={caseModalMode}
          t={t}
          formError={formError}
          setFormError={setFormError}
          clientId={clientId}
          setClientId={setClientId}
          clientSearch={clientSearch}
          setClientSearch={setClientSearch}
          showClients={showClients}
          setShowClients={setShowClients}
          clientsList={clientsList}
          clientSearchRef={clientSearchRef}
          caseNumber={caseNumber}
          setCaseNumber={setCaseNumber}
          caseType={caseType}
          setCaseType={setCaseType}
          court={court}
          setCourt={setCourt}
          status={status}
          setStatus={setStatus}
          sessionDate={sessionDate}
          setSessionDate={setSessionDate}
          notes={notes}
          setNotes={setNotes}
          files={files}
          setFiles={setFiles}
          existingFiles={existingFiles}
          editingId={editingId}
          previewFile={previewFile}
          setPreviewFile={setPreviewFile}
          onRemoveExistingFile={removeExistingFile}
          uploading={uploading}
          uploadProgress={uploadProgress}
          actionLoading={actionLoading}
          onSubmit={caseModalMode === "edit" ? updateCase : addCase}
          onCancel={clearForm}
        />
      </CaseModal>

      <ConfirmDialog
        open={isDeleteDialogOpen}
        title={t("confirm.deleteCase") || "Delete case?"}
        description={
          selectedCase?.caseNumber
            ? `${t("confirm.deleteCase") || "Are you sure you want to delete this case?"} ${selectedCase.caseNumber}`
            : t("confirm.deleteCase") || "Are you sure you want to delete this case?"
        }
        confirmLabel={t("delete") || "Delete"}
        cancelLabel={t("cancel") || "Cancel"}
        loading={actionLoading}
        onConfirm={confirmDeleteCase}
        onCancel={cancelDeleteCase}
      />

      <ConfirmDialog
        open={!!pendingFileDelete}
        title={t("confirm.deleteFile") || "Delete file?"}
        description={
          pendingFileDelete?.name
            ? `${t("confirm.deleteFile") || "Delete this file?"} ${pendingFileDelete.name}`
            : t("confirm.deleteFile") || "Delete this file?"
        }
        confirmLabel={t("delete") || "Delete"}
        cancelLabel={t("cancel") || "Cancel"}
        loading={actionLoading}
        onConfirm={confirmRemoveExistingFile}
        onCancel={cancelRemoveExistingFile}
      />

      {previewFile && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4 backdrop-blur-xs">
          <div className="flex max-h-[90vh] w-full max-w-4xl flex-col overflow-hidden rounded-3xl border bg-white shadow-2xl dark:border-gray-800 dark:bg-gray-900">
            <div className="flex items-center justify-between border-b p-4 dark:border-gray-800">
              <h3 className="truncate text-lg font-bold dark:text-white">{previewFile.name}</h3>
              <button
                onClick={() => setPreviewFile(null)}
                className="px-2 text-xl font-bold text-gray-500 hover:text-gray-700 dark:hover:text-gray-300"
              >
                &times;
              </button>
            </div>
            <div className="flex flex-1 items-center justify-center overflow-auto bg-gray-50 p-4 dark:bg-gray-950">
              {previewFile.type?.startsWith("image/") ? (
                <img src={previewFile.url} alt={previewFile.name} className="max-h-[70vh] rounded-2xl object-contain shadow-md" />
              ) : previewFile.type === "application/pdf" ? (
                <iframe src={previewFile.url} title={previewFile.name} className="h-[70vh] w-full rounded-2xl border-0" />
              ) : (
                <div className="py-12 text-center">
                  <span className="mb-4 block text-5xl">📄</span>
                  <p className="mb-4 font-medium dark:text-white">
                    {t("noPreviewAvailable") || "Preview not available for this file type."}
                  </p>
                  <a
                    href={previewFile.url}
                    target="_blank"
                    rel="noreferrer"
                    download
                    className="inline-block rounded-2xl bg-blue-600 px-6 py-2.5 font-bold text-white"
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
