import * as XLSX from "xlsx";
import { saveAs } from "file-saver";

export const exportCasesExcel = (cases) => {

  const data = cases.map((item) => ({

    "اسم العميل":
  item.clientName || item.client || "",

    "رقم القضية":
      item.caseNumber || "",

    "نوع القضية":
      item.caseType || "",

    "المحكمة":
      item.court || "",

    "الحالة":
      item.status || "",

    "تاريخ الجلسة":
  item.sessionDate
    ? new Intl.DateTimeFormat("en-GB").format(
        new Date(item.sessionDate)
      )
    : "",

    "ملاحظات":
      item.notes || "",

      
"تاريخ الإنشاء":
  item.createdAt?.toDate
    ? new Intl.DateTimeFormat("en-GB").format(
        item.createdAt.toDate()
      )
    : "",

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