import * as XLSX from "xlsx";
import { saveAs } from "file-saver";

export const exportCasesExcel = (cases) => {

  const data = cases.map((item) => ({

    "اسم العميل":
      item.client || "",

    "رقم القضية":
      item.caseNumber || "",

    "نوع القضية":
      item.caseType || "",

    "المحكمة":
      item.court || "",

    "الحالة":
      item.status || "",

    "تاريخ الجلسة":
      item.sessionDate || "",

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
    "Cases"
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
    "Cases.xlsx"
  );

};