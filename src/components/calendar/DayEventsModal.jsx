import { useTranslation } from "react-i18next";

export default function DayEventsModal({
  open,
  date,
  sessions = [],
  tasks = [],
  onClose,
  onEventClick,
  onCreate,
}) {
  const { t } = useTranslation();

  if (!open) return null;

  return (
    <>
      <div
        onClick={onClose}
        className="fixed inset-0 bg-black/50 z-50"
      />

      <div className="fixed inset-0 flex items-center justify-center z-[60]">

        <div className="bg-white rounded-2xl shadow-2xl w-[850px] max-w-[95vw] max-h-[90vh] overflow-hidden">

          <div className="border-b p-5 flex justify-between items-center">

            <h2 className="text-2xl font-bold">

              📅 {t("calendar.todayEventsTitle", "Today's Events")}

            </h2>

            <button
              onClick={onClose}
              className="text-2xl hover:text-red-600"
            >
              ✖
            </button>

          </div>

          <div className="p-6 overflow-y-auto max-h-[70vh]">

            <div className="text-lg font-bold mb-6">

              {date}

            </div>

            <div className="mb-8">

              <h3 className="text-xl font-bold mb-4">

                ⚖️ {t("calendar.session", "Session")} ({sessions.length})

              </h3>
            {sessions.length === 0 ? (
  <div className="text-gray-500 text-center py-4">
    {t("calendar.noSessions", "No sessions")}
  </div>
) : (
  <div className="space-y-3 mb-8">
    {sessions.map((session) => (
      <div
  key={session.id}
  onClick={() => onEventClick?.(session, "SESSION")}
  className="border rounded-xl p-4 hover:bg-blue-50 cursor-pointer transition"
>
        <div className="font-bold">
          ⚖️ {session.caseNumber}
        </div>

        <div className="text-sm text-gray-600">
          👤 {session.client}
        </div>

        <div className="text-sm text-gray-600">
          🏛 {session.court}
        </div>
      </div>
    ))}
  </div>
)}
            </div>

            <div>

              <h3 className="text-xl font-bold mb-4">

                📋 {t("calendar.task", "Task")} ({tasks.length})

              </h3>
{tasks.length === 0 ? (
  <div className="text-gray-500 text-center py-4">
    {t("calendar.noTasks", "No tasks")}
  </div>
) : (
  <div className="space-y-3">
    {tasks.map((task) => (
      <div
  key={task.id}
  onClick={() => onEventClick?.(task, "TASK")}
  className="border rounded-xl p-4 hover:bg-green-50 cursor-pointer transition"
>
        <div className="font-bold">
          📋 {task.title}
        </div>

        <div className="text-sm text-gray-600">
          👨‍💼 {task.employee}
        </div>

        <div className="text-sm text-gray-600">
          🔥 {task.priority}
        </div>
      </div>
    ))}
  </div>
)}
            </div>
<hr className="my-6" />

<div className="grid grid-cols-2 md:grid-cols-4 gap-3">

  <button
  onClick={() => onCreate?.("case")}
  className="bg-blue-600 hover:bg-blue-700 text-white rounded-xl p-3"
>
  ⚖️ {t("calendar.createCase", "Case")}
</button>

 <button
  onClick={() => onCreate?.("session")}
  className="bg-green-600 hover:bg-green-700 text-white rounded-xl p-3"
>
  📅 {t("calendar.createSession", "Session")}
</button>

 <button
  onClick={() => onCreate?.("task")}
  className="bg-orange-600 hover:bg-orange-700 text-white rounded-xl p-3"
>
  📋 {t("calendar.createTask", "Task")}
</button>

  <button
    onClick={onClose}
    className="bg-gray-500 hover:bg-gray-600 text-white rounded-xl p-3"
  >
    ❌ {t("calendar.close", "Close")}
  </button>

</div>
          </div>

        </div>

      </div>

    </>
  );
}