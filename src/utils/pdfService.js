import html2canvas from "html2canvas";
import { jsPDF } from "jspdf";

export const exportElementToPDF = async ({
  elementId,
  fileName = "report",
}) => {
  const element =
    document.getElementById(elementId);

  if (!element) {
    throw new Error(
      `Element ${elementId} not found`
    );
  }

  // إخفاء العناصر غير المطلوبة
  const hiddenElements =
    element.querySelectorAll(".pdf-hide");

  hiddenElements.forEach((el) => {
    el.dataset.oldDisplay =
      el.style.display;
    el.style.display = "none";
  });

  try {
    const canvas =
      await html2canvas(element, {
        scale: 2,
        useCORS: true,
        logging: false,
        backgroundColor: "#ffffff",
      });

    const imgData =
      canvas.toDataURL("image/png");

    const pdf = new jsPDF(
      "p",
      "mm",
      "a4"
    );

    const pageWidth =
      pdf.internal.pageSize.getWidth();

    const pageHeight =
      pdf.internal.pageSize.getHeight();

    const imgWidth = pageWidth;

    const imgHeight =
      (canvas.height * imgWidth) /
      canvas.width;

    let heightLeft = imgHeight;
    let position = 0;

    pdf.addImage(
      imgData,
      "PNG",
      0,
      position,
      imgWidth,
      imgHeight
    );

    heightLeft -= pageHeight;

    while (heightLeft > 0) {
      position =
        heightLeft - imgHeight;

      pdf.addPage();

      pdf.addImage(
        imgData,
        "PNG",
        0,
        position,
        imgWidth,
        imgHeight
      );

      heightLeft -= pageHeight;
    }

    pdf.save(`${fileName}.pdf`);
  } finally {
    hiddenElements.forEach((el) => {
      el.style.display =
        el.dataset.oldDisplay || "";
    });
  }
};

export default exportElementToPDF;