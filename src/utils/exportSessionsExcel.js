import * as XLSX from "xlsx";
import { saveAs } from "file-saver";

export const exportSessionsExcel = (sessions) => {

  const data = sessions.map((item) => ({

 "اسم العميل":
  item.clientName || item.client || "",

    "رقم القضية":
      item.caseNumber || "",

    "المحكمة":
      item.court || "",

    "تاريخ الجلسة":
      item.date || item.sessionDate || "",

      "الوقت":
  item.time || "",

    "الحالة":
      item.status || "",

    "ملاحظات":
      item.notes || "",

  }));

  const worksheet =
    XLSX.utils.json_to_sheet(
      data
    );

  const workbook =
    XLSX.utils.book_new();

  XLSX.utils.book_append_sheet(
    workbook,
    worksheet,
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

  const file =
    new Blob(
      [excelBuffer],
      {
        type:
          "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
      }
    );

  saveAs(
    file,
    "Sessions.xlsx"
  );

};

