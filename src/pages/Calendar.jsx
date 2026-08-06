import { useEffect, useMemo, useState } from "react";
import {
  collection,
  onSnapshot,
  addDoc,
  updateDoc,
  doc,
  serverTimestamp,
} from "firebase/firestore";

import { db, auth } from "../firebase";
import { useNavigate } from "react-router-dom";
import { createNotification } from "../context/NotificationContext";
import { logActivity } from "../utils/logActivity";

import moment from "moment";
import "moment/locale/ar";

import {
  Calendar,
  momentLocalizer,
} from "react-big-calendar";

import withDragAndDropModule from "react-big-calendar/lib/addons/dragAndDrop";

import "react-big-calendar/lib/css/react-big-calendar.css";
import "react-big-calendar/lib/addons/dragAndDrop/styles.css";

const withDragAndDrop =
  withDragAndDropModule.default ||
  withDragAndDropModule;

const DnDCalendar =
  withDragAndDrop(Calendar);

moment.locale("ar");

const localizer =
  momentLocalizer(moment);

export default function CalendarPage() {
  const navigate = useNavigate();

  const [sessions, setSessions] =
    useState([]);

  const [tasks, setTasks] =
    useState([]);

  const [selectedEvent, setSelectedEvent] =
    useState(null);

  const [showCreateModal, setShowCreateModal] =
    useState(false);

  const [selectedDate, setSelectedDate] =
    useState(null);

  const [formData, setFormData] =
    useState({
      type: "session",
      title: "",
      employee: "",
      priority: "متوسطة",
      caseNumber: "",
      client: "",
      court: "",
      notes: "",
    });

  const buildDate = (date) => {
    if (!date) return new Date();
    return new Date(`${date}T09:00:00`);
  };

  useEffect(() => {
    const unsubSessions =
      onSnapshot(
        collection(db, "sessions"),
        (snapshot) => {
          setSessions(
            snapshot.docs.map((doc) => ({
              id: doc.id,
              ...doc.data(),
            }))
          );
        }
      );

    const unsubTasks =
      onSnapshot(
        collection(db, "tasks"),
        (snapshot) => {
          setTasks(
            snapshot.docs.map((doc) => ({
              id: doc.id,
              ...doc.data(),
            }))
          );
        }
      );

    return () => {
      unsubSessions();
      unsubTasks();
    };
  }, []);

  const events = useMemo(() => {
    const today = new Date();
    today.setHours(0, 0, 0, 0);

    const sessionEvents =
      sessions.map((session) => ({
        ...session,
        eventType: "SESSION",
       title: `⚖️ ${session.caseNumber || ""}
👤 ${session.client || ""}`,
        start: buildDate(session.date),
        end: buildDate(session.date),
        color:
          new Date(session.date) < today &&
          session.status !== "تمت"
            ? "#dc2626"
            : "#2563eb",
      }));

    const taskEvents =
      tasks.map((task) => ({
        ...task,
        eventType: "TASK",
        title: `✅ ${task.title}`,
        start: buildDate(task.date),
        end: buildDate(task.date),
        color:
          task.priority === "عالية"
            ? "#ea580c"
            : "#16a34a",
      }));

    return [
      ...sessionEvents,
      ...taskEvents,
    ];
  }, [sessions, tasks]);

  const counters = {
    upcomingSessions:
      sessions.filter(
        (s) =>
          new Date(s.date) >= new Date()
      ).length,

    lateSessions:
      sessions.filter(
        (s) =>
          new Date(s.date) < new Date() &&
          s.status !== "تمت"
      ).length,

    tasksCount: tasks.length,

    highPriorityTasks:
      tasks.filter(
        (t) => t.priority === "عالية"
      ).length,

    total:
      sessions.length + tasks.length,
  };

  const eventStyleGetter = (event) => ({
    style: {
      backgroundColor:
        event.color,
      borderRadius: "8px",
      color: "#fff",
      border: "none",
      padding: "4px",
    },
  });

 const handleEventDrop = async ({
  event,
  start,
}) => {
  try {
    const newDate =
      moment(start).format(
        "YYYY-MM-DD"
      );

    const collectionName =
      event.eventType === "SESSION"
        ? "sessions"
        : "tasks";

    await updateDoc(
      doc(
        db,
        collectionName,
        event.id
      ),
      {
        date: newDate,
      }
    );

    await createNotification({
      userId:
        auth.currentUser?.uid,
      message: `📅 تم تغيير موعد ${event.title}`,
      type: "CALENDAR",
    });

    await logActivity({
      action:
        "MOVE_CALENDAR_EVENT",
      user: auth.currentUser,
      entityType:
        event.eventType,
      targetId: event.id,
      targetName:
        event.title,
      details: {
        newDate,
      },
    });
  } catch (error) {
    console.error(
      "Move Event Error:",
      error
    );
  }

    
  };  
  const handleCreateEvent = async (e) => {
    e.preventDefault();

    try {
      if (formData.type === "session") {
        const docRef = await addDoc(
          collection(db, "sessions"),
          {
            caseId: "",
            caseNumber:
              formData.caseNumber,
            client:
              formData.client,
            court:
              formData.court,
            notes:
              formData.notes,
            status: "قادمة",
            date:
              moment(selectedDate).format(
                "YYYY-MM-DD"
              ),
            createdAt:
              serverTimestamp(),
          }
        );

        await logActivity({
          action:
            "CREATE_CALENDAR_EVENT",
          user:
            auth.currentUser,
          entityType:
            "SESSION",
          targetId:
            docRef.id,
          targetName:
            formData.caseNumber,
        });
      } else {
        const docRef = await addDoc(
          collection(db, "tasks"),
          {
            title:
              formData.title,
            employee:
              formData.employee,
            priority:
              formData.priority,
            status:
              "inProgress",
            date:
              moment(selectedDate).format(
                "YYYY-MM-DD"
              ),
            createdAt:
              serverTimestamp(),
          }
        );

        await logActivity({
          action:
            "CREATE_CALENDAR_EVENT",
          user:
            auth.currentUser,
          entityType:
            "TASK",
          targetId:
            docRef.id,
          targetName:
            formData.title,
        });
      }

      await createNotification({
        userId:
          auth.currentUser?.uid,
        message:
          "📅 تم إنشاء حدث جديد",
        type:
          "CALENDAR",
      });

      setShowCreateModal(false);

      setFormData({
        type: "session",
        title: "",
        employee: "",
        priority: "متوسطة",
        caseNumber: "",
        client: "",
        court: "",
        notes: "",
      });
    } catch (error) {
      console.error(error);
    }
  };

  return (
    <div
      className="p-6 min-h-screen bg-gray-50"
      dir="rtl"
    >
      <div className="grid grid-cols-2 md:grid-cols-5 gap-4 mb-6">
        <div className="bg-green-600 text-white p-4 rounded-xl">
          <h3>القادمة</h3>
          <p className="text-2xl font-bold">
            {counters.upcomingSessions}
          </p>
        </div>

        <div className="bg-red-600 text-white p-4 rounded-xl">
          <h3>المتأخرة</h3>
          <p className="text-2xl font-bold">
            {counters.lateSessions}
          </p>
        </div>

        <div className="bg-yellow-500 text-white p-4 rounded-xl">
          <h3>المهام</h3>
          <p className="text-2xl font-bold">
            {counters.tasksCount}
          </p>
        </div>

        <div className="bg-orange-600 text-white p-4 rounded-xl">
          <h3>العاجلة</h3>
          <p className="text-2xl font-bold">
            {counters.highPriorityTasks}
          </p>
        </div>

        <div className="bg-blue-600 text-white p-4 rounded-xl">
          <h3>الإجمالي</h3>
          <p className="text-2xl font-bold">
            {counters.total}
          </p>
        </div>
      </div>

      <div className="bg-white p-6 rounded-2xl shadow">
        <DnDCalendar
          localizer={localizer}
          events={events}
          startAccessor="start"
          endAccessor="end"
          selectable
          popup
          style={{
            height: 700,
          }}
          eventPropGetter={
            eventStyleGetter
          }
          onEventDrop={
            handleEventDrop
          }
          onSelectSlot={(
            slotInfo
          ) => {
            setSelectedDate(
              slotInfo.start
            );

            setShowCreateModal(
              true
            );
          }}
          onSelectEvent={async (
            event
          ) => {
            setSelectedEvent(
              event
            );

            await logActivity({
              action:
                "VIEW_CALENDAR_EVENT",
              user:
                auth.currentUser,
              entityType:
                event.eventType,
              targetId:
                event.id,
              targetName:
                event.title,
            });
          }}
        />
      </div>

      {selectedEvent && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50">
          <div className="bg-white rounded-2xl p-6 w-[500px]">
            <h2 className="text-xl font-bold mb-4">
              {selectedEvent.title}
            </h2>

            <div className="space-y-2">
              <p>
                📅{" "}
                {selectedEvent.date}
              </p>

              {selectedEvent.eventType ===
                "SESSION" && (
                <>
                  <p>
                    👤{" "}
                    {selectedEvent.client}
                  </p>

                  <p>
                    ⚖️{" "}
                    {selectedEvent.caseNumber}
                  </p>

                  <p>
                    🏛️{" "}
                    {selectedEvent.court}
                  </p>

                  <p>
                    📝{" "}
                    {selectedEvent.notes}
                  </p>
                </>
              )}

              {selectedEvent.eventType ===
                "TASK" && (
                <>
                  <p>
                    👨‍💼{" "}
                    {selectedEvent.employee}
                  </p>

                  <p>
                    🔥{" "}
                    {selectedEvent.priority}
                  </p>

                  <p>
                    📌{" "}
                    {selectedEvent.status}
                  </p>
                </>
              )}
            </div>

            <div className="mt-6 flex gap-2">
              {selectedEvent.caseId && (
                <button
                  onClick={() => navigate("/cases")}
                  className="flex-1 bg-blue-600 text-white p-3 rounded-xl"
                >
                  ⚖️ فتح القضية
                </button>
              )}

              <button
                onClick={() =>
                  setSelectedEvent(null)
                }
                className="flex-1 bg-gray-200 p-3 rounded-xl"
              >
                إغلاق
              </button>
            </div>
          </div>
        </div>
      )}

      {showCreateModal && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50">
          <form
            onSubmit={
              handleCreateEvent
            }
            className="bg-white p-6 rounded-2xl w-[500px]"
          >
            <h2 className="text-xl font-bold mb-4">
              إضافة حدث جديد
            </h2>

            <select
              className="w-full border p-3 rounded-xl mb-3"
              value={
                formData.type
              }
              onChange={(e) =>
                setFormData({
                  ...formData,
                  type:
                    e.target.value,
                })
              }
            >
              <option value="session">
                جلسة
              </option>
              <option value="task">
                مهمة
              </option>
            </select>

            {formData.type ===
            "session" ? (
              <>
                <input
                  placeholder="رقم القضية"
                  className="w-full border p-3 rounded-xl mb-3"
                  onChange={(e) =>
                    setFormData({
                      ...formData,
                      caseNumber:
                        e.target.value,
                    })
                  }
                />

                <input
                  placeholder="اسم العميل"
                  className="w-full border p-3 rounded-xl mb-3"
                  onChange={(e) =>
                    setFormData({
                      ...formData,
                      client:
                        e.target.value,
                    })
                  }
                />

                <input
                  placeholder="المحكمة"
                  className="w-full border p-3 rounded-xl mb-3"
                  onChange={(e) =>
                    setFormData({
                      ...formData,
                      court:
                        e.target.value,
                    })
                  }
                />
              </>
            ) : (
              <>
                <input
                  placeholder="عنوان المهمة"
                  className="w-full border p-3 rounded-xl mb-3"
                  onChange={(e) =>
                    setFormData({
                      ...formData,
                      title:
                        e.target.value,
                    })
                  }
                />

                <input
                  placeholder="الموظف"
                  className="w-full border p-3 rounded-xl mb-3"
                  onChange={(e) =>
                    setFormData({
                      ...formData,
                      employee:
                        e.target.value,
                    })
                  }
                />
              </>
            )}

            <button
              type="submit"
              className="w-full bg-blue-600 text-white p-3 rounded-xl"
            >
              حفظ
            </button>
          </form>
        </div>
      )}
    </div>
  );
}