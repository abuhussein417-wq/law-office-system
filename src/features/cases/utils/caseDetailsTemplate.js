export function createCaseDetailsTemplate({
  latestCase,
  caseFiles,
  clientFullName,
  isArabic,
  t,
}) {
  return `<div dir="${isArabic ? "rtl" : "ltr"}" style="font-family: Arial, sans-serif; padding: 30px; color: #333; max-width: 800px; margin: auto;"> <h2 style="border-bottom: 2px solid #3b82f6; padding-bottom: 10px; color: #1e3a8a;">${t("reports.caseDetails")}</h2> <p><strong>${t("clientName")}:</strong> ${clientFullName || "—"}</p> <p><strong>${t("caseNumber")}:</strong> ${latestCase.caseNumber || "—"}</p> <p><strong>${t("caseType")}:</strong> ${latestCase.caseType || "—"}</p> <p><strong>${t("court")}:</strong> ${latestCase.court || "—"}</p> <p><strong>${t("status")}:</strong> ${latestCase.status || "—"}</p> <p><strong>${t("sessionDate")}:</strong> ${latestCase.sessionDate || "—"}</p> <p><strong>${t("notes")}:</strong> ${latestCase.notes || "—"}</p> <h3 style="margin-top: 20px; border-bottom: 1px solid #ccc; padding-bottom: 5px;">${t("sections.attachments")} (${caseFiles.length})</h3> <ul> ${caseFiles
    .map((file) => `<li><a href="${file.url}" target="_blank">${file.name}</a></li>`)
    .join("")} </ul> </div>`;
}
