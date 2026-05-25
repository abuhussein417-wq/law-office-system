import { useEffect, useState } from "react";

import {
  collection,
  addDoc,
  getDocs,
  deleteDoc,
  doc,
  updateDoc,
} from "firebase/firestore";

import { db } from "../firebase";

export default function Sessions() {

  const [clientName, setClientName] =
    useState("");

  const [caseNumber, setCaseNumber] =
    useState("");

  const [date, setDate] =
    useState("");

  const [time, setTime] =
    useState("");

  const [court, setCourt] =
    useState("");

  const [sessions, setSessions] =
    useState([]);

  const [editingId, setEditingId] =
    useState(null);

  const [search, setSearch] =
    useState("");

  // جلب الجلسات

  const fetchSessions = async () => {

    const querySnapshot =
      await getDocs(
        collection(db, "sessions")
      );

    const data =
      querySnapshot.docs.map((doc) => ({

        id: doc.id,

        ...doc.data(),
      }));

    setSessions(data);
  };

  useEffect(() => {

    fetchSessions();

  }, []);

  // إضافة جلسة

  const addSession = async () => {

    if (
      !clientName ||
      !caseNumber ||
      !date
    ) return;

    await addDoc(
      collection(db, "sessions"),
      {
        clientName,
        caseNumber,
        date,
        time,
        court,
      }
    );

    clearForm();

    fetchSessions();
  };

  // حذف جلسة

  const deleteSession = async (id) => {

    await deleteDoc(
      doc(db, "sessions", id)
    );

    fetchSessions();
  };

  // تعديل جلسة

  const editSession = (item) => {

    setEditingId(item.id);

    setClientName(item.clientName);

    setCaseNumber(item.caseNumber);

    setDate(item.date);

    setTime(item.time);

    setCourt(item.court);
  };

  // حفظ التعديل

  const updateSession = async () => {

    await updateDoc(
      doc(db, "sessions", editingId),
      {
        clientName,
        caseNumber,
        date,
        time,
        court,
      }
    );

    clearForm();

    fetchSessions();
  };

  // تنظيف الفورم

  const clearForm = () => {

    setEditingId(null);

    setClientName("");

    setCaseNumber("");

    setDate("");

    setTime("");

    setCourt("");
  };

  // البحث

  const filteredSessions =
    sessions.filter((item) =>

      item.clientName
        ?.toLowerCase()
        .includes(
          search.toLowerCase()
        )
    );

  // جلسات اليوم

  const today =
    new Date()
      .toISOString()
      .split("T")[0];

  const todaySessions =
    sessions.filter(
      (item) =>
        item.date === today
    );

  return (

    <div>

      <h1 className="text-4xl font-bold mb-8">

        الجلسات 🔔

      </h1>

      {/* جلسات اليوم */}

      {todaySessions.length > 0 && (

        <div className="bg-red-500 text-white p-6 rounded-2xl mb-8 shadow">

          <h2 className="text-2xl font-bold mb-4">

            🚨 جلسات اليوم

          </h2>

          {todaySessions.map((item) => (

            <div
              key={item.id}
              className="mb-3"
            >

              ⚖️
              {" "}
              {item.clientName}
              {" - "}
              {item.time}

            </div>

          ))}

        </div>

      )}

      {/* Form */}

      <div className="bg-white dark:bg-gray-800 p-6 rounded-2xl shadow mb-10">

        <div className="grid md:grid-cols-2 gap-4">

          <input
            type="text"
            placeholder="اسم العميل"
            value={clientName}
            onChange={(e) =>
              setClientName(e.target.value)
            }
            className="border p-4 rounded-xl dark:bg-gray-700"
          />

          <input
            type="text"
            placeholder="رقم القضية"
            value={caseNumber}
            onChange={(e) =>
              setCaseNumber(e.target.value)
            }
            className="border p-4 rounded-xl dark:bg-gray-700"
          />

          <input
            type="date"
            value={date}
            onChange={(e) =>
              setDate(e.target.value)
            }
            className="border p-4 rounded-xl dark:bg-gray-700"
          />

          <input
            type="time"
            value={time}
            onChange={(e) =>
              setTime(e.target.value)
            }
            className="border p-4 rounded-xl dark:bg-gray-700"
          />

          <input
            type="text"
            placeholder="المحكمة"
            value={court}
            onChange={(e) =>
              setCourt(e.target.value)
            }
            className="border p-4 rounded-xl dark:bg-gray-700"
          />

        </div>

        {editingId ? (

          <button
            onClick={updateSession}
            className="bg-green-600 text-white px-6 py-3 rounded-xl mt-6"
          >

            حفظ التعديل

          </button>

        ) : (

          <button
            onClick={addSession}
            className="bg-blue-600 text-white px-6 py-3 rounded-xl mt-6"
          >

            إضافة جلسة

          </button>

        )}

      </div>

      {/* Search */}

      <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4 mb-8">

        <input
          type="text"
          placeholder="بحث باسم العميل..."
          value={search}
          onChange={(e) =>
            setSearch(e.target.value)
          }
          className="border p-4 rounded-xl w-full md:w-96 dark:bg-gray-700"
        />

        <div className="bg-blue-600 text-white px-6 py-4 rounded-2xl text-lg font-bold">

          عدد الجلسات:
          {" "}
          {sessions.length}

        </div>

      </div>

      {/* Sessions List */}

      <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">

        {filteredSessions.map((item) => (

          <div
            key={item.id}
            className="bg-white dark:bg-gray-800 p-6 rounded-2xl shadow"
          >

            <h2 className="text-2xl font-bold mb-4">

              ⚖️ {item.clientName}

            </h2>

            <p className="mb-2">

              📁 رقم القضية:
              {" "}
              {item.caseNumber}

            </p>

            <p className="mb-2">

              📅 التاريخ:
              {" "}
              {item.date}

            </p>

            <p className="mb-2">

              ⏰ الوقت:
              {" "}
              {item.time}

            </p>

            <p className="mb-6">

              🏛 المحكمة:
              {" "}
              {item.court}

            </p>

            <div className="flex gap-3">

              <button
                onClick={() =>
                  editSession(item)
                }
                className="bg-yellow-500 text-white px-4 py-2 rounded-xl"
              >

                تعديل

              </button>

              <button
                onClick={() =>
                  deleteSession(item.id)
                }
                className="bg-red-500 text-white px-4 py-2 rounded-xl"
              >

                حذف

              </button>

            </div>

          </div>

        ))}

      </div>

    </div>
  );
}