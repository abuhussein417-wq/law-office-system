import {
  getStatusLabel,
  getPriorityLabel,
  getStatusClass,
  getPriorityClass,
} from "../../utils/calendarHelpers";
import { useNavigate } from "react-router-dom";
import { useTranslation } from "react-i18next";
export default function EventDrawer({
  open,
  event,
  onClose,
  onEdit,
  onDelete,
  onChangeDate,
})  {
  if (!open || !event) return null;
const navigate = useNavigate();
const { t } = useTranslation();
  return (
    <>
      <div
        onClick={onClose}
        className="fixed inset-0 bg-black/40 z-40"
      />

      <div className="fixed top-0 right-0 h-full w-[500px] max-w-[95vw] bg-white shadow-2xl z-50 overflow-y-auto transition-all">

        <div className="sticky top-0 bg-white border-b p-5 flex justify-between items-center">

          <h2 className="text-xl font-bold">

            {event.eventType === "SESSION"
              ? `⚖️ ${t("calendar.sessionDetails", "Session Details")}`
              : `📋 ${t("calendar.taskDetails", "Task Details")}`}

          </h2>

          <button
            onClick={onClose}
            className="text-2xl hover:text-red-600"
          >
            ✖
          </button>

        </div>

       <div className="p-5 space-y-4">

  <div className="bg-blue-50 border border-blue-200 rounded-xl p-4">
    <div className="text-sm text-gray-500">
      📅 {t("calendar.dateLabel", "Date")}
    </div>

    <div className="text-lg font-bold">
      {event.date}
    </div>
  </div>

  {event.eventType === "SESSION" && (
    <>
      <div className="bg-white border shadow-sm rounded-xl p-4">
        <div className="text-sm text-gray-500">
          ⚖️ {t("calendar.caseNumber", "Case Number")}
        </div>

        <div className="font-semibold text-lg">
          {event.caseNumber || "-"}
        </div>
      </div>

      <div className="bg-white border shadow-sm rounded-xl p-4">
        <div className="text-sm text-gray-500">
          👤 {t("calendar.client", "Client")}
        </div>

        <div className="font-semibold">
          {event.client || "-"}
        </div>
      </div>

      <div className="bg-white border shadow-sm rounded-xl p-4">
        <div className="text-sm text-gray-500">
          🏛 {t("calendar.court", "Court")}
        </div>

        <div className="font-semibold">
          {event.court || "-"}
        </div>
      </div>

      <div className="bg-white border shadow-sm rounded-xl p-4">
        <div className="text-sm text-gray-500">
          📝 {t("calendar.notes", "Notes")}
        </div>

        <div>
          {event.notes || t("calendar.noNotes", "No notes available")}
        </div>
      </div>
    </>
  )}

          {event.eventType === "TASK" && (
            <>

              <div className="bg-gray-100 rounded-xl p-4">
                <div className="font-bold">
                  📋 {t("calendar.taskTitle", "Title")}
                </div>

                <div>{event.title}</div>
              </div>

              <div className="bg-gray-100 rounded-xl p-4">
                <div className="font-bold">
                  👨‍💼 {t("calendar.employee", "Employee")}
                </div>

                <div>{event.employee}</div>
              </div>

             <div className="bg-gray-100 rounded-xl p-4">
  <div className="font-bold mb-2">
    🔥 {t("calendar.priority", "Priority")}
  </div>

  <span
    className={`inline-block px-3 py-1 rounded-full text-sm font-semibold ${getPriorityClass(
      event.priority
    )}`}
  >
    {getPriorityLabel(event.priority)}
  </span>
</div>

              <div className="bg-gray-100 rounded-xl p-4">
  <div className="font-bold mb-2">
    📌 {t("calendar.status", "Status")}
  </div>

  <span
    className={`inline-block px-3 py-1 rounded-full text-sm font-semibold ${getStatusClass(
      event.status
    )}`}
  >
    {getStatusLabel(event.status)}
  </span>
</div>

            </>
          )}

          {event.eventType === "SESSION" && (
  <>
    <hr className="my-6" />

    <h3 className="text-lg font-bold mb-4">
      🔗 {t("calendar.quickLinks", "Quick Links")}
    </h3>

    <div className="grid grid-cols-1 gap-3">

      <button
  className="bg-indigo-600 hover:bg-indigo-700 text-white p-3 rounded-xl"
  onClick={() => {
    onClose();

    navigate("/cases", {
      state: {
        caseId: event.caseId,
        caseNumber: event.caseNumber,
      },
    });
  }}
>
  ⚖️ {t("calendar.openCase", "Open Case")}
</button>

      <button
        className="bg-cyan-600 hover:bg-cyan-700 text-white p-3 rounded-xl"
        onClick={() => {
  if (!event.clientId) {
    alert(t("calendar.noClientLinked", "No client is linked to this session"));
    return;
  }

  onClose();

  navigate(`/client/${event.clientId}`);
}}
      >
        👤 {t("calendar.openClient", "Open Client")}
      </button>

      <button
        className="bg-purple-600 hover:bg-purple-700 text-white p-3 rounded-xl"
        onClick={() => {
  if (!event.caseId) {
    alert(t("calendar.noCaseLinked", "No case is linked"));
    return;
  }

  onClose();

  navigate("/casefiles", {
    state: {
      caseId: event.caseId,
    },
  });
}}
      >
        📁 {t("calendar.openCaseFiles", "Case Files")}
      </button>

    </div>
  </>
)} 


<hr className="my-6" />

<h3 className="text-lg font-bold mb-4">
  ⚙️ {t("calendar.operations", "Operations")}
</h3>

<div className="grid grid-cols-2 gap-3">

  <button
    onClick={() => onEdit?.(event)}
    className="bg-blue-600 hover:bg-blue-700 text-white p-3 rounded-xl"
  >
    ✏️ {t("calendar.edit", "Edit")}
  </button>

  <button
    onClick={() => onChangeDate?.(event)}
    className="bg-green-600 hover:bg-green-700 text-white p-3 rounded-xl"
  >
    📅 {t("calendar.changeDate", "Change Date")}
  </button>

  <button
    onClick={() => onDelete?.(event)}
    className="bg-red-600 hover:bg-red-700 text-white p-3 rounded-xl"
  >
    🗑 {t("calendar.delete", "Delete")}
  </button>

  <button
    onClick={onClose}
    className="bg-gray-400 hover:bg-gray-500 text-white p-3 rounded-xl"
  >
    ❌ {t("calendar.close", "Close")}
  </button>

</div>
        </div>

      </div>
    </>
  );
}