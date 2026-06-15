import * as XLSX from "xlsx";

export const exportAuditExcel = (logs) => {
  const worksheet =
    XLSX.utils.json_to_sheet(logs);

  const workbook =
    XLSX.utils.book_new();

  XLSX.utils.book_append_sheet(
    workbook,
    worksheet,
    "Audit Logs"
  );

  XLSX.writeFile(
    workbook,
    "audit-logs.xlsx"
  );
};