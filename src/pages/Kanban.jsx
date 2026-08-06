import { useEffect, useState } from "react";

import {
  collection,
  onSnapshot,
  doc,
  updateDoc,
} from "firebase/firestore";

import {
  DragDropContext,
  Droppable,
  Draggable,
} from "@hello-pangea/dnd";

import { db } from "../firebase";

import {
  useTranslation,
} from "react-i18next";
 
import i18n from "../i18n"; 

import { auth } from "../firebase";
import { createNotification } from "../context/NotificationContext";
import { logActivity } from "../utils/logActivity";


export default function Kanban() {
  const { t, i18n } = useTranslation();
  const isArabic = i18n?.language?.startsWith("ar");
  const [tasks, setTasks] = useState([]);

 

 useEffect(() => {
  const unsub = onSnapshot(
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

  return () => unsub();
}, []);

  const handleDragEnd = async (
    result
  ) => {
    if (!result.destination)
      return;

    const taskId =
      result.draggableId;

    const newStatus =
      result.destination
        .droppableId;

    try {
      await updateDoc(
        doc(
          db,
          "tasks",
          taskId
        ),
        {
          status: newStatus,
        }
      );


     const task = tasks.find(
  (t) => t.id === taskId
);

await logActivity({
  action: "MOVE_TASK_KANBAN",
  user: auth.currentUser,
  entityType: "TASK",
  targetId: taskId,
  targetName: task?.title || taskId,
  details: {
    newStatus,
  },
});
await createNotification({
  userId: auth.currentUser?.uid,
  message: "📋 تم تحديث حالة مهمة من لوحة Kanban",
  type: "TASK",
});


      getTasks();
    } catch (error) {
      console.log(error);
    }
  };

  const columns = {
  inProgress: tasks.filter(
    (task) =>
      task.status ===
      "inProgress"
  ),

  completed: tasks.filter(
    (task) =>
      task.status ===
      "completed"
  ),

  late: tasks.filter(
    (task) =>
      task.status ===
      "late"
  ),
};

  const getPriorityStyle =
    (priority) => {
     switch (priority) {
  case "high":
    return "bg-red-100 text-red-700";

  case "medium":
    return "bg-yellow-100 text-yellow-700";

  default:
    return "bg-green-100 text-green-700";
}
    };

  const getColumnStyle =
    (status) => {
      switch (status) {
        case "inProgress":
          return "bg-blue-50 dark:bg-blue-950";

        case "completed":
          return "bg-green-50 dark:bg-green-950";

        default:
          return "bg-red-50 dark:bg-red-950";
      }
    };

  return (
    <DragDropContext
      onDragEnd={
        handleDragEnd
      }
    >
      <div
        className="p-10"
        dir={isArabic ? "rtl" : "ltr"}
      >
        <div className="flex justify-between items-center mb-10">
          <div>
            <h1 className="text-5xl font-bold mb-3">
  📋 {t("kanban")}
</h1>

<p className="text-gray-500">
  {t("kanbanDescription")}
</p>
          </div>

          <div className="bg-black text-white px-6 py-4 rounded-3xl">
           {t("totalTasks")}:
            {" "}
            {tasks.length}
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">

          {Object.entries(
            columns
          ).map(
            ([
              status,
              columnTasks,
            ]) => (
              <Droppable
                key={status}
                droppableId={
                  status
                }
              >
                {(provided) => (
                  <div
                    ref={
                      provided.innerRef
                    }
                    {...provided.droppableProps}
                    className={`${getColumnStyle(
                      status
                    )} rounded-3xl p-5 min-h-[700px]`}
                  >
                    <div className="flex justify-between items-center mb-6">
                      <h2 className="text-2xl font-bold">

                        {status === "inProgress"
                  ? `⏳ ${t("inProgress")}`
                 : status === "completed"
                  ? `✅ ${t("completed")}`
                  : `❌ ${t("late")}`}
                      </h2>

                      <span className="bg-white px-3 py-1 rounded-xl font-bold shadow">
                        {
                          columnTasks.length
                        }
                      </span>
                    </div>

                    {columnTasks.map(
                      (
                        task,
                        index
                      ) => (
                        <Draggable
                          key={
                            task.id
                          }
                          draggableId={
                            task.id
                          }
                          index={
                            index
                          }
                        >
                          {(
                            provided
                          ) => (
                            <div
                              ref={
                                provided.innerRef
                              }
                              {...provided.draggableProps}
                              {...provided.dragHandleProps}
                              className="bg-white dark:bg-gray-900 rounded-3xl p-5 shadow mb-4 border"
                            >
                              <h3 className="font-bold text-lg mb-3">
                                {
                                  task.title
                                }
                              </h3>

                              <p className="mb-2">
                                👤{" "}
                                {
                                  task.employee
                                }
                              </p>

                              <p className="mb-2">
                                📅{" "}
                                {
                                  task.date
                                }
                              </p>

                              <p className="mb-3">
                                ⏰{" "}
                                {
                                  task.time
                                }
                              </p>

                              <div
                                className={`inline-flex px-4 py-2 rounded-2xl font-bold ${getPriorityStyle(
                                  task.priority
                                )}`}
                              >
                                {task.priority === "high"
  ? `🔴 ${t("high")}`
  : task.priority === "medium"
  ? `🟡 ${t("medium")}`
  : `🟢 ${t("low")}`}
                              </div>
                            </div>
                          )}
                        </Draggable>
                      )
                    )}

                    {
                      provided.placeholder
                    }
                  </div>
                )}
              </Droppable>
            )
          )}
        </div>
      </div>
    </DragDropContext>
  );
}