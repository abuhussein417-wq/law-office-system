import {
  useEffect,
  useState,
} from "react";

import {
  collection,
  addDoc,
  getDocs,
  deleteDoc,
  doc,
  updateDoc,
} from "firebase/firestore";

import {
  db,
} from "../firebase";

import {
  FaTrash,
  FaEdit,
  FaEye,
  FaTasks,
  FaUserTie,
} from "react-icons/fa";

import {
  useTranslation,
} from "react-i18next";

import i18n from "../i18n"; 

import { auth } from "../firebase";
import { logActivity } from "../utils/logActivity";
import {
  createGlobalNotification,
} from "../context/NotificationContext";


export default function Tasks() {

  const { t } =
  useTranslation();

  const [title, setTitle] =
    useState("");

  const [employee, setEmployee] =
    useState("");

  const [date, setDate] =
    useState("");

  const [time, setTime] =
    useState("");

  const [priority, setPriority] =
  useState("medium");

  const [tasks, setTasks] =
    useState([]);

  const [editingTask, setEditingTask] =
    useState(null);

  const [viewTask, setViewTask] =
    useState(null);

  const [comment, setComment] =
    useState("");

  const [comments, setComments] =
    useState([]);

  const [editTitle, setEditTitle] =
    useState("");

  const [editEmployee, setEditEmployee] =
    useState("");

  const [editDate, setEditDate] =
    useState("");

  const [editTime, setEditTime] =
    useState("");

  const [editStatus, setEditStatus] =
    useState("");

 const [editPriority, setEditPriority] =
  useState("medium");
  const getTasks =
    async () => {

      const data =
        await getDocs(
          collection(
            db,
            "tasks"
          )
        );

      setTasks(
        data.docs.map((doc) => ({
          ...doc.data(),
          id: doc.id,
        }))
      );
    };

  useEffect(() => {

    getTasks();

  }, []);

  const getComments =
    async (
      taskId
    ) => {

      const data =
        await getDocs(
          collection(
            db,
            "tasks",
            taskId,
            "comments"
          )
        );

      setComments(
        data.docs.map((doc) => ({
          ...doc.data(),
          id: doc.id,
        }))
      );
    };

  const addTask =
    async () => {

      if (
        !title ||
        !employee ||
        !date ||
        !time
      )
        return;

     const docRef = await addDoc(
  collection(
    db,
    "tasks"
  ),
  {
    title,
    employee,
    date,
    time,
    priority,
    status: "قيد التنفيذ",
    createdAt: new Date(),
  }
);
    await logActivity({
  action: "CREATE_TASK",
  user: auth.currentUser,
  entityType: "TASK",
  targetId: docRef.id,
  targetName: title,
  details: {
    employee,
    date,
    time,
    priority,
  },
});


console.log("BEFORE NOTIFICATION");
      await createGlobalNotification({
  title: "مهمة جديدة",
  message: `✅ ${t("addTask")} ${title}`,
  type: "TASK",
  targetId: docRef.id,
  priority: "normal",
  createdBy: auth.currentUser?.email || "",
  createdById: auth.currentUser?.uid || "",
});
      
console.log("AFTER NOTIFICATION");
      setTitle("");
      setEmployee("");
      setDate("");
      setTime("");
      setPriority("medium");

      getTasks();
    };

  const addComment =
    async () => {

      if (!comment)
        return;

      await addDoc(
        collection(
          db,
          "tasks",
          viewTask.id,
          "comments"
        ),
        {
          text: comment,

          createdAt:
            new Date(),
        }
      );

      await createGlobalNotification({
  title: "تعليق جديد",
  message: `💬 ${t("newCommentAdded")} ${viewTask.title}`,
  type: "TASK",
  targetId: viewTask.id,
  priority: "normal",
  createdBy: auth.currentUser?.email || "",
  createdById: auth.currentUser?.uid || "",
});

await logActivity({
  action: "ADD_TASK_COMMENT",
  user: auth.currentUser,
  entityType: "TASK",
  targetId: viewTask.id,
  targetName: viewTask.title,
  details: {
    comment,
  },
});
      setComment("");

      getComments(
        viewTask.id
      );
    };

  const openEdit =
    (task) => {

      setEditingTask(task);

      setEditTitle(
        task.title
      );

      setEditEmployee(
        task.employee
      );

      setEditDate(
        task.date
      );

      setEditTime(
        task.time
      );

      setEditStatus(
        task.status
      );

      setEditPriority(
        task.priority
      );
    };

  const saveEdit =
    async () => {

      const taskDoc =
        doc(
          db,
          "tasks",
          editingTask.id
        );

      await updateDoc(
        taskDoc,
        
        {
          title:
            editTitle,

          employee:
            editEmployee,

          date:
            editDate,

          time:
            editTime,

          status:
            editStatus,

          priority:
            editPriority,
        }
      );
await logActivity({
  action: "UPDATE_TASK",
  user: auth.currentUser,
  entityType: "TASK",
  targetId: editingTask.id,
  targetName: editTitle,
  details: {
    employee: editEmployee,
    date: editDate,
    time: editTime,
    priority: editPriority,
    status: editStatus,
  },
});
    await createGlobalNotification({
  title: "تعديل مهمة",
  message: `✏️ ${t("taskUpdated")} ${editTitle}`,
  type: "TASK",
  targetId: editingTask.id,
  priority: "normal",
  createdBy: auth.currentUser?.email || "",
  createdById: auth.currentUser?.uid || "",
});
      setEditingTask(
        null
      );

      getTasks();
    };

  const deleteTask =
    async (id) => {
const taskToDelete = tasks.find((t) => t.id === id);

await logActivity({
  action: "DELETE_TASK",
  user: auth.currentUser,
  entityType: "TASK",
  targetId: id,
  targetName: taskToDelete?.title || "",
  details: {
    employee: taskToDelete?.employee || "",
    date: taskToDelete?.date || "",
    time: taskToDelete?.time || "",
    priority: taskToDelete?.priority || "",
    status: taskToDelete?.status || "",
  },
});
      await deleteDoc(
        doc(
          db,
          "tasks",
          id
        )
      );

      await createGlobalNotification({
  title: "حذف مهمة",
  message: `🗑️ ${t("taskDeleted")}`,
  type: "TASK",
  targetId: id,
  priority: "high",
  createdBy: auth.currentUser?.email || "",
  createdById: auth.currentUser?.uid || "",
});

      getTasks();
    };

 const updateStatus = async (id, status) => {
  try {
    const taskDoc = doc(db, "tasks", id);

    await updateDoc(taskDoc, {
      status,
    });

    const taskItem = tasks.find((t) => t.id === id);

    const statusLabel =
      status === "inProgress"
        ? t("inProgress")
        : status === "completed"
        ? t("completed")
        : t("late");

   await createGlobalNotification({
  title: "تغيير حالة مهمة",
  message: `📌 ${t("taskStatusUpdated")} ${statusLabel}`,
  type: "TASK",
  targetId: id,
  priority: "normal",
  createdBy: auth.currentUser?.email || "",
  createdById: auth.currentUser?.uid || "",
});

    await logActivity({
      action: "UPDATE_TASK_STATUS",
      user: auth.currentUser,
      entityType: "TASK",
      targetId: id,
      targetName: taskItem?.title || "",
      details: {
        status,
      },
    });

    getTasks();
  } catch (error) {
    console.error("Error updating status:", error);
  }
};
  return (

  <div
  className="p-4 md:p-10"
  dir={
    i18n.language === "ar"
      ? "rtl"
      : "ltr"
  }
>

      <div className="flex flex-col md:flex-row md:justify-between md:items-center gap-5 mb-10">

        <div>

          <h1 className="text-5xl font-bold mb-3">

          ✅ {t("tasksManagement")}

          </h1>

          <p className="text-gray-500 text-xl">

           {t("tasksDescription")}

          </p>

        </div>

        <div className="bg-black text-white p-6 rounded-3xl w-full md:w-60">
          <div className="flex items-center gap-4">

            <FaTasks size={40} />

            <div>

              <p className="text-lg">

               {t("tasksCount")}

              </p>

              <h2 className="text-4xl font-bold">

                {tasks.length}

              </h2>

            </div>

          </div>

        </div>

      </div>

      <div className="bg-white dark:bg-gray-900 p-8 rounded-3xl shadow mb-10">

        <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-6 gap-5">

          <input
            type="text"
            placeholder={t("taskTitle")}
            value={title}
            onChange={(e) =>
              setTitle(
                e.target.value
              )
            }
            className="border p-4 rounded-2xl text-black"
          />

          <input
            type="text"
            placeholder={t("employeeName")}
            value={employee}
            onChange={(e) =>
              setEmployee(
                e.target.value
              )
            }
            className="border p-4 rounded-2xl text-black"
          />

         
          <input
            type="date"
            value={date}
            onChange={(e) =>
              setDate(
                e.target.value
              )
            }
            className="border p-4 rounded-2xl text-black"
          />

          <input
            type="time"
            value={time}
            onChange={(e) =>
              setTime(
                e.target.value
              )
            }
            className="border p-4 rounded-2xl text-black"
          />

         <select
  value={priority}
  onChange={(e) =>
    setPriority(e.target.value)
  }
  className="border p-4 rounded-2xl text-black"
>
  <option value="low">
    🟢 {t("low")}
  </option>

  <option value="medium">
    🟡 {t("medium")}
  </option>

  <option value="high">
    🔴 {t("high")}
  </option>
</select>

<button
  onClick={addTask}
  className="bg-black text-white rounded-2xl text-xl"
>
  + {t("addTask")}
</button>
          

        </div>

      </div>

      <div className="bg-white dark:bg-gray-900 rounded-3xl shadow overflow-hidden">

  <div className="overflow-x-auto">

    <table className="min-w-[900px] w-full">
          <thead className="border-b">

            <tr className="text-right">

              <th className="p-5">

                {t("task")}

              </th>

              <th className="p-5">

                {t("employeeName")}

              </th>

              <th className="p-5">

                {t("date")}

              </th>

              <th className="p-5">

               {t("time")}
              </th>

              <th className="p-5">

                {t("priority")}

              </th>

              <th className="p-5">

                {t("status")}

              </th>

              <th className="p-5">

                {t("actions")}

              </th>

            </tr>

          </thead>

          <tbody>

            {tasks.map((task) => (

              <tr
                key={task.id}
                className="border-b hover:bg-gray-50 dark:hover:bg-gray-800 transition"
              >

                <td className="p-5 font-bold">

                  {task.title}

                </td>

                <td className="p-5">

                  <div className="flex items-center gap-3">

                    <FaUserTie />

                    {task.employee}

                  </div>

                </td>

                <td className="p-5">

                  {task.date}

                </td>

                <td className="p-5">

                  {task.time}

                </td>

                <td className="p-5">

                  <div
                    className={`inline-flex px-4 py-2 rounded-2xl font-bold

                    ${
                      task.priority === "high"
                        ? "bg-red-100 text-red-700"

                        : task.priority === "medium"

                        ? "bg-yellow-100 text-yellow-700"

                        : "bg-green-100 text-green-700"
                    }`}
                  >

                   {task.priority === "high"
  ? `🔴 ${t("high")}`

  : task.priority === "medium"

  ? `🟡 ${t("medium")}`

  : `🟢 ${t("low")}`}

                  </div>

                </td>

                <td className="p-5">

                  <select
                    value={task.status}
                    onChange={(e) =>
                      updateStatus(
                        task.id,
                        e.target.value
                      )
                    }
                    className={`px-4 py-2 rounded-2xl border font-bold

                    ${
                      task.status === "completed"
                        ? "bg-green-100 text-green-700"

                        : task.status === "late"
                        ? "bg-red-100 text-red-700"

                        : "bg-blue-100 text-blue-700"
                    }`}
                  >

                   <option value="inProgress">
  ⏳ {t("inProgress")}
</option>

<option value="completed">
  ✅ {t("completed")}
</option>

<option value="late">
  ❌ {t("late")}
</option>

                  </select>

                </td>

                <td className="p-5">

                  <div className="flex gap-3">

                    <button
                     onClick={async () => {

  setViewTask(task);

  await logActivity({
  action: "VIEW_TASK",
  user: auth.currentUser,
  entityType: "TASK",
  targetId: task.id,
  targetName: task.title,
  details: {
    employee: task.employee,
    date: task.date,
    time: task.time,
    priority: task.priority,
    status: task.status,
  },
});

  getComments(task.id);
}}

                      className="bg-gray-100 p-3 rounded-xl"
                    >

                      <FaEye />

                    </button>

                    <button
                      onClick={() =>
                        openEdit(task)
                      }
                      className="bg-yellow-100 text-yellow-600 p-3 rounded-xl"
                    >

                      <FaEdit />

                    </button>

                    <button
                      onClick={() =>
                        deleteTask(
                          task.id
                        )
                      }
                      className="bg-red-100 text-red-600 p-3 rounded-xl"
                    >

                      <FaTrash />

                    </button>

                  </div>

                </td>

              </tr>
            ))}

          </tbody>

       </table>

  </div>

</div>

{viewTask && (

        <div className="fixed inset-0 bg-black/50 flex justify-center items-center z-50 overflow-y-auto p-10">

          <div className="bg-white dark:bg-gray-900 p-10 rounded-3xl w-[900px]">

            <div className="flex justify-between items-center mb-10">

              <h2 className="text-4xl font-bold">
                👁️ {t("taskDetails")}
                 </h2>
              <button
                onClick={() =>
                  setViewTask(
                    null
                  )
                }
                className="bg-red-500 text-white px-5 py-2 rounded-2xl"
              >

                ✖

              </button>

            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-5 mb-10">

              <div className="bg-gray-100 dark:bg-black p-5 rounded-2xl">

               <p className="text-gray-500 mb-2">
                  {t("task")}
</p>

                <h3 className="text-2xl font-bold">

                  {viewTask.title}

                </h3>

              </div>

              <div className="bg-gray-100 dark:bg-black p-5 rounded-2xl">

                <p className="text-gray-500 mb-2">
  {t("employee")}
</p>

                <h3 className="text-2xl font-bold">

                  {viewTask.employee}

                </h3>

              </div>

              <div className="bg-gray-100 dark:bg-black p-5 rounded-2xl">

                <p className="text-gray-500 mb-2">
  {t("date")}
</p>

                <h3 className="text-2xl font-bold">

                  {viewTask.date}

                </h3>

              </div>

              <div className="bg-gray-100 dark:bg-black p-5 rounded-2xl">

                <p className="text-gray-500 mb-2">
  {t("time")}
</p>

                <h3 className="text-2xl font-bold">

                  {viewTask.time}

                </h3>

              </div>

            </div>

            <div className="mt-10">

              <h3 className="text-3xl font-bold mb-5">
  💬 {t("comments")}
</h3>

              <div className="flex gap-3 mb-5">

                <input
                  type="text"
                  placeholder={t("writeComment")}
                  value={comment}
                  onChange={(e) =>
                    setComment(
                      e.target.value
                    )
                  }
                  className="border p-4 rounded-2xl flex-1 text-black"
                />

                <button
                  onClick={addComment}
                  className="bg-black text-white px-6 rounded-2xl"
                >

                 {t("send")}

                </button>

              </div>

              <div className="flex flex-col gap-4">

                {comments.map((item) => (

                  <div
                    key={item.id}
                    className="bg-gray-100 dark:bg-black p-4 rounded-2xl"
                  >

                    <p className="mb-2">

                      {item.text}

                    </p>

                    <span className="text-sm opacity-70">

                      {item.createdAt?.seconds
                        ? new Date(
                            item.createdAt.seconds *
                              1000
                          ).toLocaleString()
                        : ""}

                    </span>

                  </div>
                ))}

              </div>

            </div>

          </div>

        </div>
      )}

    </div>
  );
}