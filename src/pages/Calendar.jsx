import { useEffect, useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import {
  collection,
  onSnapshot,
  addDoc,
  updateDoc,
  deleteDoc,
  doc,
  serverTimestamp,
  query,
  orderBy,
} from "firebase/firestore";

import { db, auth } from "../firebase";

import { createNotification } from "../context/NotificationContext";
import { logActivity } from "../utils/logActivity";

import moment from "moment";
import "moment/locale/ar";

import FullCalendarView from "../components/calendar/FullCalendarView";
import EventDrawer from "../components/calendar/EventDrawer";
import CreateEventModal from "../components/calendar/CreateEventModal";
import DayEventsModal from "../components/calendar/DayEventsModal";

export default function CalendarPage() {
  const { t, i18n } = useTranslation();
  const isArabic = i18n.language === "ar";

  const [sessions, setSessions] =
    useState([]);

  const [tasks, setTasks] =
    useState([]);

  const [selectedEvent, setSelectedEvent] =
    useState(null);
  const [showChangeDate, setShowChangeDate] = useState(false);
const [newDate, setNewDate] = useState("");
  const [showCreateModal, setShowCreateModal] =
    useState(false);
const [isEditMode, setIsEditMode] = useState(false);
const [editingEvent, setEditingEvent] = useState(null);
  const [selectedDate, setSelectedDate] =
    useState(null);

    const [showDayModal, setShowDayModal] = useState(false);
const [dayEvents, setDayEvents] = useState({
  date: "",
  sessions: [],
  tasks: [],
}); 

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
    const unsubSessions = onSnapshot(
  query(
    collection(db, "sessions"),
    orderBy("date", "asc")
  ),
        (snapshot) => {
          setSessions(
            snapshot.docs.map((doc) => ({
              id: doc.id,
              ...doc.data(),
            }))
          );
        }
      );

    const unsubTasks = onSnapshot(
      query(
        collection(db, "tasks"),
        orderBy("date", "asc")
      ),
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


  const handleMoreEvents = (info) => {

  const date = moment(info.date).format("YYYY-MM-DD");

  const daySessions = sessions.filter(
    (item) => item.date === date
  );

  const dayTasks = tasks.filter(
    (item) => item.date === date
  );

  setDayEvents({
    date,
    sessions: daySessions,
    tasks: dayTasks,
  });

  setShowDayModal(true);
};
const events = useMemo(() => {
  const today = new Date();
  today.setHours(0, 0, 0, 0);

  const sessionEvents = sessions.map((session) => ({
    id: session.id,

    title: `⚖️ ${session.caseNumber || ""}
👤 ${session.client || ""}`,

    start: buildDate(session.date),
    end: buildDate(session.date),

    backgroundColor:
      new Date(session.date) < today &&
      session.status !== "تمت"
        ? "#dc2626"
        : "#2563eb",

    borderColor:
      new Date(session.date) < today &&
      session.status !== "تمت"
        ? "#dc2626"
        : "#2563eb",

    editable: true,

    extendedProps: {
      ...session,
      eventType: "SESSION",
    },
  }));

  const taskEvents = tasks.map((task) => ({
    id: task.id,

    title: `✅ ${task.title}`,

    start: buildDate(task.date),
    end: buildDate(task.date),

    backgroundColor:
      task.priority === "عالية"
        ? "#ea580c"
        : "#16a34a",

    borderColor:
      task.priority === "عالية"
        ? "#ea580c"
        : "#16a34a",

    editable: true,

    extendedProps: {
      ...task,
      eventType: "TASK",
    },
  }));

  return [...sessionEvents, ...taskEvents];
}, [sessions, tasks]);

 const counters = useMemo(() => {
  const today = new Date();
  today.setHours(0, 0, 0, 0);

  return {
    upcomingSessions: sessions.filter((s) => {
      const sessionDate = new Date(s.date);
      sessionDate.setHours(0, 0, 0, 0);
      return sessionDate >= today;
    }).length,

    lateSessions: sessions.filter((s) => {
      const sessionDate = new Date(s.date);
      sessionDate.setHours(0, 0, 0, 0);
      return sessionDate < today && s.status !== "تمت";
    }).length,

    tasksCount: tasks.length,

    highPriorityTasks: tasks.filter(
      (t) => t.priority === "عالية"
    ).length,

    total: sessions.length + tasks.length,
  };
}, [sessions, tasks]);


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

    if (isEditMode) {

  try {

    const collectionName =
      editingEvent.eventType === "SESSION"
        ? "sessions"
        : "tasks";

    const updateData =
      editingEvent.eventType === "SESSION"
        ? {
            caseNumber: formData.caseNumber,
            client: formData.client,
            court: formData.court,
            notes: formData.notes,
          }
        : {
            title: formData.title,
            employee: formData.employee,
            priority: formData.priority,
          };

    await updateDoc(
      doc(db, collectionName, editingEvent.id),
      updateData
    );

    await createNotification({
      userId: auth.currentUser?.uid,
      message: "✏️ تم تعديل الحدث",
      type: "CALENDAR",
    });

    await logActivity({
      action: "UPDATE_CALENDAR_EVENT",
      user: auth.currentUser,
      entityType: editingEvent.eventType,
      targetId: editingEvent.id,
      targetName:
        editingEvent.eventType === "SESSION"
          ? formData.caseNumber
          : formData.title,
    });

    setIsEditMode(false);
    setEditingEvent(null);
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

    return;

  } catch (error) {
    console.error(error);
    return;
  }
}


if (formData.type === "case") {

  const caseRef = await addDoc(
    collection(db, "cases"),
    {
      caseNumber: formData.caseNumber,
      clientName: formData.client,
      court: formData.court,
      caseType: formData.caseType || "",
      status: formData.status || "جديدة",
      notes: formData.notes,
      createdAt: serverTimestamp(),
      createdBy: auth.currentUser?.displayName || "admin",
      isArchived: false,
    }
  );

  await addDoc(
    collection(db, "sessions"),
    {
      caseId: caseRef.id,
      caseNumber: formData.caseNumber,
      client: formData.client,
      court: formData.court,
      notes: formData.notes,
      status: "قادمة",
      date: moment(selectedDate).format("YYYY-MM-DD"),
      createdAt: serverTimestamp(),
    }
  );

  await logActivity({
    action: "CREATE_CASE_FROM_CALENDAR",
    user: auth.currentUser,
    entityType: "CASE",
    targetId: caseRef.id,
    targetName: formData.caseNumber,
  });
  await createNotification({
  userId: auth.currentUser?.uid,
  message: "⚖️ تم إنشاء قضية جديدة",
  type: "CASE",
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

return;

}
    try {
      if (formData.type === "session") {
        const docRef = await addDoc(
          collection(db, "sessions"),
          {
            caseId: formData.caseId || "",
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
  const handleDeleteEvent = async (event) => {
  if (!window.confirm("هل تريد حذف هذا الحدث؟")) return;

  try {
    const collectionName =
      event.eventType === "SESSION"
        ? "sessions"
        : "tasks";

    await deleteDoc(
      doc(db, collectionName, event.id)
    );

    await createNotification({
      userId: auth.currentUser?.uid,
      message: `🗑 تم حذف ${event.title}`,
      type: "CALENDAR",
    });

    await logActivity({
      action: "DELETE_CALENDAR_EVENT",
      user: auth.currentUser,
      entityType: event.eventType,
      targetId: event.id,
      targetName: event.title,
    });

    setSelectedEvent(null);

  } catch (error) {
    console.error(error);
  }
};
const handleChangeDate = async (event) => {
  const newDate = prompt(
    "أدخل التاريخ الجديد (YYYY-MM-DD)",
    event.date
  );

  if (!newDate) return;

  try {
    const collectionName =
      event.eventType === "SESSION"
        ? "sessions"
        : "tasks";

    await updateDoc(
      doc(db, collectionName, event.id),
      {
        date: newDate,
      }
    );

    await createNotification({
      userId: auth.currentUser?.uid,
      message: `📅 تم تغيير موعد ${event.title}`,
      type: "CALENDAR",
    });

    await logActivity({
      action: "CHANGE_EVENT_DATE",
      user: auth.currentUser,
      entityType: event.eventType,
      targetId: event.id,
      targetName: event.title,
      details: {
        newDate,
      },
    });

    setShowChangeDate(false);
    setSelectedEvent(null);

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
          <h3>{t("calendar.upcoming", "Upcoming")}</h3>
          <p className="text-2xl font-bold">
            {counters.upcomingSessions}
          </p>
        </div>

        <div className="bg-red-600 text-white p-4 rounded-xl">
          <h3>{t("calendar.late", "Late")}</h3>
          <p className="text-2xl font-bold">
            {counters.lateSessions}
          </p>
        </div>

        <div className="bg-yellow-500 text-white p-4 rounded-xl">
          <h3>{t("tasks", "Tasks")}</h3>
          <p className="text-2xl font-bold">
            {counters.tasksCount}
          </p>
        </div>

        <div className="bg-orange-600 text-white p-4 rounded-xl">
          <h3>{t("calendar.highPriority", "High priority")}</h3>
          <p className="text-2xl font-bold">
            {counters.highPriorityTasks}
          </p>
        </div>

        <div className="bg-blue-600 text-white p-4 rounded-xl">
          <h3>{t("calendar.total", "Total")}</h3>
          <p className="text-2xl font-bold">
            {counters.total}
          </p>
        </div>
      </div>

      <div className="bg-white p-6 rounded-2xl shadow">
<FullCalendarView
  events={events}
  onDateClick={(info) => {
    setSelectedDate(info.date);
    setShowCreateModal(true);
    
  }}
  onEventClick={(info) => {
    const event = info.event;

    setSelectedEvent({
      id: event.id,
      title: event.title,
      date: event.startStr,
      ...event.extendedProps,
    });
  }}
  onEventDrop={(info) => {
  handleEventDrop({
    event: {
      id: info.event.id,
      title: info.event.title,
      ...info.event.extendedProps,
    },
    start: info.event.start,
  });
}}
onMoreClick={handleMoreEvents}

/>    

  </div>

  <EventDrawer
  open={!!selectedEvent}
  event={selectedEvent}
  onClose={() => setSelectedEvent(null)}
  onDelete={handleDeleteEvent}
  onChangeDate={handleChangeDate}
  onEdit={(event) => {

    setSelectedEvent(null);

    setIsEditMode(true);

    setEditingEvent(event);

    setFormData({
      type:
        event.eventType === "SESSION"
          ? "session"
          : "task",

      title: event.title || "",
      employee: event.employee || "",
      priority: event.priority || "متوسطة",

      caseId: event.caseId || "",
      caseNumber: event.caseNumber || "",
      client: event.client || "",
      court: event.court || "",
      notes: event.notes || "",
    });

    setSelectedDate(new Date(event.date));

    setShowCreateModal(true);

   }}
/>
      <CreateEventModal
        open={showCreateModal}
        formData={formData}
        setFormData={setFormData}
        onSubmit={handleCreateEvent}
        onClose={() => {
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
        }}
      />
<DayEventsModal
  open={showDayModal}
  date={dayEvents.date}
  sessions={dayEvents.sessions}
  tasks={dayEvents.tasks}
  onClose={() => setShowDayModal(false)}
  onEventClick={(item, type) => {

    setShowDayModal(false);

    setSelectedEvent({
      ...item,
      eventType: type,
      date: item.date,
      title: type === "SESSION"
        ? item.caseNumber
        : item.title,
    });

  }}

  onCreate={(type) => {

    setShowDayModal(false);

    setSelectedDate(new Date(dayEvents.date));

    setFormData({
      type,
      title: "",
      employee: "",
      priority: "متوسطة",
      caseNumber: "",
      client: "",
      court: "",
      notes: "",
    });

    setShowCreateModal(true);

  }}
/>
    

    </div>
  );
}
         
      
    
    