import { useTranslation } from "react-i18next";
import ReportLayout from "./ReportLayout";

export default function CaseReport({
  cases = [],
  office = {},
  generatedBy = "",
}) {
  const { t, i18n } = useTranslation();

  const report = {
    title: t("casesReport"),
    office,
    generatedBy,
    generatedAt: new Date(),
    language: i18n.language,
    version: "1.0.0",
  };

  return (
    <ReportLayout report={report}>
      <table className="w-full border border-collapse text-sm">
        <thead>
          <tr className="bg-gray-200">
            <th className="border p-2">
              {t("caseNumber")}
            </th>

            <th className="border p-2">
              {t("clientName")}
            </th>

            <th className="border p-2">
              {t("caseType")}
            </th>

            <th className="border p-2">
              {t("court")}
            </th>

            <th className="border p-2">
              {t("caseStatus")}
            </th>

            <th className="border p-2">
              {t("date")}
            </th>
          </tr>
        </thead>

        <tbody>
          {cases.map((item) => (
            <tr key={item.id}>
              <td className="border p-2">
                {item.caseNumber}
              </td>

              <td className="border p-2">
                {item.clientName}
              </td>

              <td className="border p-2">
                {item.caseType}
              </td>

              <td className="border p-2">
                {item.court}
              </td>

              <td className="border p-2">
                {item.status}
              </td>

              <td className="border p-2">
                {item.sessionDate || "-"}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </ReportLayout>
  );
}