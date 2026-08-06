import { useNavigate } from "react-router-dom";
import { useTranslation } from "react-i18next";

export default function EventModal({
  event,
  onClose,
}) {
  const navigate = useNavigate();
  const { t } = useTranslation();

  if (!event) return null;

  return (
    <div
      className="fixed inset-0 bg-black/50 flex items-center justify-center z-50"
      onClick={onClose}
    >
      <div
        className="bg-white rounded-2xl p-6 w-[500px] max-w-[95vw] shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between mb-5">
          <h2 className="text-xl font-bold">
            {event.eventType === "SESSION"
              ? `⚖️ ${t("calendar.sessionDetails", "Session Details")}`
              : `📋 ${t("calendar.taskDetails", "Task Details")}`}
          </h2>

          <button
            onClick={onClose}
            className="text-2xl font-bold text-gray-500 hover:text-red-600"
          >
            ✖
          </button>
        </div>

        <div className="space-y-3">

          <div className="bg-gray-100 p-3 rounded-xl">
            <strong>📅 {t("calendar.dateLabel", "Date")}:</strong>
            <div>{event.date}</div>
          </div>

          {event.eventType === "SESSION" && (
            <>
              <div className="bg-gray-100 p-3 rounded-xl">
                <strong>⚖️ {t("calendar.caseNumber", "Case Number")}</strong>
                <div>{event.caseNumber || "-"}</div>
              </div>

              <div className="bg-gray-100 p-3 rounded-xl">
                <strong>👤 {t("calendar.client", "Client")}</strong>
                <div>{event.client || "-"}</div>
              </div>

              <div className="bg-gray-100 p-3 rounded-xl">
                <strong>🏛 {t("calendar.court", "Court")}</strong>
                <div>{event.court || "-"}</div>
              </div>

              <div className="bg-gray-100 p-3 rounded-xl">
                <strong>📝 {t("calendar.notes", "Notes")}</strong>
                <div>{event.notes || t("calendar.noNotes", "No notes available")}</div>
              </div>
            </>
          )}

          {event.eventType === "TASK" && (
            <>
              <div className="bg-gray-100 p-3 rounded-xl">
                <strong>📋 {t("calendar.taskTitle", "Title")}</strong>
                <div>{event.title}</div>
              </div>

              <div className="bg-gray-100 p-3 rounded-xl">
                <strong>👨‍💼 {t("calendar.employee", "Employee")}</strong>
                <div>{event.employee || "-"}</div>
              </div>

              <div className="bg-gray-100 p-3 rounded-xl">
                <strong>🔥 {t("calendar.priority", "Priority")}</strong>
                <div>{event.priority || "-"}</div>
              </div>

              <div className="bg-gray-100 p-3 rounded-xl">
                <strong>📌 {t("calendar.status", "Status")}</strong>
                <div>{event.status || "-"}</div>
              </div>
            </>
          )}

        </div>

        <div className="grid grid-cols-2 gap-3 mt-6">

          <button
            onClick={() => {
              navigate(
                event.eventType === "SESSION"
                  ? "/sessions"
                  : "/tasks"
              );
            }}
            className="bg-blue-600 hover:bg-blue-700 text-white p-3 rounded-xl"
          >
            {event.eventType === "SESSION"
              ? `⚖️ ${t("calendar.openSessions", "Open Sessions")}`
              : `📋 ${t("calendar.openTasks", "Open Tasks")}`}
          </button>

          <button
            onClick={() => {
              navigate(
                event.eventType === "SESSION"
                  ? "/cases"
                  : "/tasks"
              );
            }}
            className="bg-yellow-500 hover:bg-yellow-600 text-white p-3 rounded-xl"
          >
            ✏️ {t("calendar.modify", "Modify")}
          </button>

          <button
            onClick={onClose}
            className="col-span-2 bg-gray-300 hover:bg-gray-400 p-3 rounded-xl font-semibold"
          >
            ❌ {t("calendar.close", "Close")}
          </button>

        </div>
      </div>
    </div>
  );
}