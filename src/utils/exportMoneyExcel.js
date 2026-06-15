import * as XLSX from "xlsx";
import { saveAs } from "file-saver";

export const exportMoneyExcel = (money) => {

  const data = money.map((item) => ({

    "عنوان العملية":
      item.title || "",

    "المبلغ":
      item.amount || 0,

    "النوع":
      item.type === "income"
        ? "إيراد"
        : "مصروف",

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
    "Money"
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
    "Money.xlsx"
  );

};
