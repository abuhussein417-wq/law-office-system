import { useMemo } from "react";

import FormField from "./FormField";
import SectionHeader from "./SectionHeader";

export default function CaseForm({
  mode,
  t,
  formError,
  setFormError,
  clientId,
  setClientId,
  clientSearch,
  setClientSearch,
  showClients,
  setShowClients,
  clientsList,
  clientSearchRef,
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
  previewFile,
  setPreviewFile,
  onRemoveExistingFile,
  uploading,
  uploadProgress,
  actionLoading,
  onSubmit,
  onCancel,
}) {
  const filteredClients = useMemo(() => {
    return clientsList.filter((client) => {
      const clientName = client.name || client.clientName || "";
      return clientName.toLowerCase().includes(clientSearch.toLowerCase());
    });
  }, [clientsList, clientSearch]);

  const title = mode === "edit" ? t("updateCase") : t("addCase");

  return (
    <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
      {formError && (
        <div className="md:col-span-2 flex items-center justify-between rounded-2xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700 dark:border-red-900 dark:bg-red-950/40 dark:text-red-300">
          <span>⚠️ {formError}</span>
          <button type="button" onClick={() => setFormError("")} className="text-lg font-bold leading-none">
            &times;
          </button>
        </div>
      )}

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
            className="w-full rounded-2xl border bg-gray-50/50 p-3.5 transition focus:outline-none focus:ring-2 focus:ring-blue-500 dark:border-gray-700 dark:bg-gray-800 dark:text-white"
          />
        </FormField>
        {showClients && (
          <div className="absolute z-50 mt-1 max-h-60 w-full overflow-y-auto rounded-2xl border bg-white shadow-xl dark:border-gray-700 dark:bg-gray-900">
            {filteredClients.map((client) => (
              <div
                key={client.id}
                onClick={() => {
                  setClientId(client.id);
                  setClientSearch(client.name || client.clientName);
                  setShowClients(false);
                  setFormError("");
                }}
                className="cursor-pointer border-b border-gray-50 p-3.5 text-gray-800 transition hover:bg-blue-50 dark:border-gray-800 dark:text-gray-200 dark:hover:bg-gray-800"
              >
                {client.name || client.clientName}
              </div>
            ))}
            {filteredClients.length === 0 && (
              <div className="p-4 text-center text-gray-400">
                {t("cases.noResults") || "No results found"}
              </div>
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
          className="rounded-2xl border bg-gray-50/50 p-3.5 transition focus:outline-none focus:ring-2 focus:ring-blue-500 dark:border-gray-700 dark:bg-gray-800 dark:text-white"
        />
      </FormField>

      <FormField label={t("caseType")} required>
        <input
          type="text"
          placeholder={t("caseType") || "e.g., Civil / Commercial"}
          value={caseType}
          onChange={(e) => setCaseType(e.target.value)}
          className="rounded-2xl border bg-gray-50/50 p-3.5 transition focus:outline-none focus:ring-2 focus:ring-blue-500 dark:border-gray-700 dark:bg-gray-800 dark:text-white"
        />
      </FormField>

      <FormField label={t("court")} required>
        <input
          type="text"
          placeholder={t("court") || "e.g., Court of Appeal"}
          value={court}
          onChange={(e) => setCourt(e.target.value)}
          className="rounded-2xl border bg-gray-50/50 p-3.5 transition focus:outline-none focus:ring-2 focus:ring-blue-500 dark:border-gray-700 dark:bg-gray-800 dark:text-white"
        />
      </FormField>

      <FormField label={t("status")}>
        <select
          value={status}
          onChange={(e) => setStatus(e.target.value)}
          className="cursor-pointer rounded-2xl border bg-gray-50/50 p-3.5 transition focus:outline-none focus:ring-2 focus:ring-blue-500 dark:border-gray-700 dark:bg-gray-800 dark:text-white"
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
          className="rounded-2xl border bg-gray-50/50 p-3.5 transition focus:outline-none focus:ring-2 focus:ring-blue-500 dark:border-gray-700 dark:bg-gray-800 dark:text-white"
        />
      </FormField>

      <SectionHeader title={t("caseAttachments")} icon="📁" />
      <div className="md:col-span-2 flex flex-col gap-2">
        <label className="text-sm font-semibold text-gray-700 dark:text-gray-300">
          {t("uploadNewFiles")}
        </label>
        <input
          type="file"
          multiple
          onChange={(e) => setFiles(Array.from(e.target.files))}
          className="cursor-pointer rounded-2xl border border-dashed bg-gray-50/50 p-6 file:mr-4 file:rounded-xl file:border-0 file:bg-blue-50 file:px-4 file:py-2 file:text-sm file:font-semibold file:text-blue-700 dark:border-gray-700 dark:bg-gray-800/50 dark:text-gray-300 dark:file:bg-gray-700 dark:file:text-gray-200"
        />
        {files.length > 0 && (
          <div className="flex items-center gap-2 rounded-xl bg-emerald-50 p-3 text-sm text-emerald-700 dark:bg-emerald-950/30 dark:text-emerald-300">
            <span>📎</span> {t("filesReady", { count: files.length }) || `${files.length} files ready for upload`}
          </div>
        )}
      </div>

      {editingId && existingFiles.length > 0 && (
        <div className="md:col-span-2 rounded-2xl border bg-gray-50/50 p-4 dark:border-gray-700 dark:bg-gray-800/20">
          <h4 className="mb-3 flex items-center gap-2 text-sm font-bold dark:text-white">
            <span>📂</span> {t("currentFiles") || "Current Attached Files"}
          </h4>
          <div className="space-y-2">
            {existingFiles.map((file) => (
              <div
                key={`${file.name}-${file.url}`}
                className="flex items-center justify-between rounded-xl border bg-white p-3 shadow-2xs dark:border-gray-700 dark:bg-gray-900"
              >
                <div className="flex items-center gap-3 overflow-hidden">
                  <span className="text-xl">📄</span>
                  <span className="truncate text-sm font-medium dark:text-white">{file.name}</span>
                  <button
                    type="button"
                    onClick={() => setPreviewFile(file)}
                    className="shrink-0 text-xs font-medium text-blue-600 hover:underline dark:text-blue-400"
                  >
                    👁️ {t("preview") || "Preview"}
                  </button>
                  <a
                    href={file.url}
                    target="_blank"
                    rel="noreferrer"
                    download
                    className="shrink-0 text-xs font-medium text-emerald-600 hover:underline dark:text-emerald-400"
                  >
                    ⬇️ {t("download") || "Download"}
                  </a>
                </div>
                <button
                  type="button"
                  onClick={() => onRemoveExistingFile(file)}
                  className="px-2 py-1 text-xs font-bold text-red-500 hover:text-red-700"
                >
                  ✖ {t("delete") || "Delete"}
                </button>
              </div>
            ))}
          </div>
        </div>
      )}

      <SectionHeader title={t("caseNotes")} icon="📝" />
      <FormField label={t("notes")} className="md:col-span-2">
        <textarea
          rows="3"
          placeholder={t("notes") || "Add any relevant notes or details..."}
          value={notes}
          onChange={(e) => setNotes(e.target.value)}
          className="rounded-2xl border bg-gray-50/50 p-3.5 transition focus:outline-none focus:ring-2 focus:ring-blue-500 dark:border-gray-700 dark:bg-gray-800 dark:text-white"
        />
      </FormField>

      {uploading && (
        <div className="md:col-span-2 mt-2">
          <div className="mb-2 flex justify-between text-sm font-semibold dark:text-white">
            <span>{t("uploadingFiles") || "Uploading files..."}</span>
            <span>{uploadProgress}%</span>
          </div>
          <div className="h-2.5 w-full overflow-hidden rounded-full bg-gray-200 dark:bg-gray-800">
            <div className="h-2.5 bg-blue-600 transition-all duration-300" style={{ width: `${uploadProgress}%` }} />
          </div>
        </div>
      )}

      <div className="md:col-span-2 mt-2 flex flex-wrap gap-4 border-t border-gray-100 pt-6 dark:border-gray-800">
        <button
          type="button"
          disabled={actionLoading}
          onClick={onSubmit}
          className="flex items-center gap-2 rounded-2xl bg-blue-600 px-8 py-3.5 font-bold text-white shadow-lg shadow-blue-600/20 transition hover:bg-blue-700 disabled:opacity-50"
        >
          <span>{mode === "edit" ? "💾" : "➕"}</span>
          {title}
        </button>
        <button
          type="button"
          disabled={actionLoading}
          onClick={onCancel}
          className="rounded-2xl bg-gray-100 px-6 py-3.5 font-bold transition hover:bg-gray-200 dark:bg-gray-800 dark:text-white dark:hover:bg-gray-700"
        >
          {t("cancel") || "Cancel"}
        </button>
      </div>
    </div>
  );
}
