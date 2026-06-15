import * as XLSX from "xlsx";
import { saveAs } from "file-saver";

export const exportExcel = ({
  cases = [],
  sessions = [],
}) => {

  const workbook =
    XLSX.utils.book_new();

  const casesSheet =
    XLSX.utils.json_to_sheet(
      cases
    );

  XLSX.utils.book_append_sheet(
    workbook,
    casesSheet,
    "Cases"
  );

  const sessionsSheet =
    XLSX.utils.json_to_sheet(
      sessions
    );

  XLSX.utils.book_append_sheet(
    workbook,
    sessionsSheet,
    "Sessions"
  );

  const excelBuffer =
    XLSX.write(
      workbook,
      {
        bookType: "xlsx",
        type: "array",
      }
    );

  const blob =
    new Blob(
      [excelBuffer],
      {
        type:
          "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
      }
    );

  saveAs(
    blob,
    "LMS-Report.xlsx"
  );
};