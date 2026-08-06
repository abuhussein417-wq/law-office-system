import jsPDF from "jspdf";
import autoTable from "jspdf-autotable";

export const exportDashboardPDF = ({
  clientsCount = 0,
  casesCount = 0,
  sessionsCount = 0,
  filesCount = 0,
  cases = [],
  sessions = [],
}) => {
  const doc = new jsPDF();

  doc.setFontSize(20);
  doc.text("Law Office Management Report", 14, 20);

  doc.setFontSize(10);
  doc.text(
    `Generated: ${new Date().toLocaleString()}`,
    14,
    30
  );

  autoTable(doc, {
    startY: 40,
    head: [["Item", "Count"]],
    body: [
      ["Clients", clientsCount],
      ["Cases", casesCount],
      ["Sessions", sessionsCount],
      ["Files", filesCount],
    ],
  });

  doc.setFontSize(14);
  doc.text(
    "Latest Cases",
    14,
    doc.lastAutoTable.finalY + 15
  );

  autoTable(doc, {
    startY: doc.lastAutoTable.finalY + 20,
    head: [["Client", "Case Type", "Status"]],
    body: cases.slice(0, 10).map((item) => [
      item.client || "",
      item.caseType || "",
      item.status || "",
    ]),
  });

  doc.setFontSize(14);
  doc.text(
    "Upcoming Sessions",
    14,
    doc.lastAutoTable.finalY + 15
  );

  autoTable(doc, {
    startY: doc.lastAutoTable.finalY + 20,
    head: [["Client", "Court", "Date"]],
    body: sessions.slice(0, 10).map((item) => [
      item.client || "",
      item.court || "",
      item.date || "",
    ]),
  });

  doc.save(`report-${Date.now()}.pdf`);
};

export default exportDashboardPDF;