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

export default function Cases() {

  const [caseNumber, setCaseNumber] =
    useState("");

  const [clientName, setClientName] =
    useState("");

  const [caseType, setCaseType] =
    useState("");

  const [court, setCourt] =
    useState("");

  const [status, setStatus] =
    useState("");

  const [fileName, setFileName] =
    useState("");

  const [cases, setCases] =
    useState([]);

  const [search, setSearch] =
    useState("");

  const [editingId, setEditingId] =
    useState(null);

  // جلب القضايا

  const fetchCases = async () => {

    const querySnapshot =
      await getDocs(
        collection(db, "cases")
      );

    const data =
      querySnapshot.docs.map((doc) => ({

        id: doc.id,

        ...doc.data(),
      }));

    setCases(data);
  };

  useEffect(() => {

    fetchCases();

  }, []);

  // إضافة قضية

  const addCase = async () => {

    if (
      !caseNumber ||
      !clientName ||
      !caseType
    ) return;

    await addDoc(
      collection(db, "cases"),
      {
        caseNumber,
        clientName,
        caseType,
        court,
        status,
        fileName,
      }
    );

    clearForm();

    fetchCases();
  };

  // حذف قضية

  const deleteCase = async (id) => {

    await deleteDoc(
      doc(db, "cases", id)
    );

    fetchCases();
  };

  // تعديل قضية

  const editCase = (item) => {

    setEditingId(item.id);

    setCaseNumber(item.caseNumber);

    setClientName(item.clientName);

    setCaseType(item.caseType);

    setCourt(item.court);

    setStatus(item.status);

    setFileName(item.fileName);
  };

  // حفظ التعديل

  const updateCase = async () => {

    await updateDoc(
      doc(db, "cases", editingId),
      {
        caseNumber,
        clientName,
        caseType,
        court,
        status,
        fileName,
      }
    );

    clearForm();

    fetchCases();
  };

  // تنظيف الفورم

  const clearForm = () => {

    setEditingId(null);

    setCaseNumber("");

    setClientName("");

    setCaseType("");

    setCourt("");

    setStatus("");

    setFileName("");
  };

  // البحث

  const filteredCases =
    cases.filter((item) =>

      item.clientName
        ?.toLowerCase()
        .includes(
          search.toLowerCase()
        )
    );

  return (

    <div>

      <h1 className="text-4xl font-bold mb-8">

        القضايا ⚖️

      </h1>

      {/* Form */}

      <div className="bg-white dark:bg-gray-800 p-6 rounded-2xl shadow mb-10">

        <div className="grid md:grid-cols-2 gap-4">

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
            placeholder="نوع القضية"
            value={caseType}
            onChange={(e) =>
              setCaseType(e.target.value)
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

          <input
            type="text"
            placeholder="حالة القضية"
            value={status}
            onChange={(e) =>
              setStatus(e.target.value)
            }
            className="border p-4 rounded-xl dark:bg-gray-700"
          />

          {/* اختيار ملف */}

          <input
            type="file"
            onChange={(e) =>
              setFileName(
                e.target.files[0]?.name
              )
            }
            className="border p-4 rounded-xl dark:bg-gray-700"
          />

        </div>

        {editingId ? (

          <button
            onClick={updateCase}
            className="bg-green-600 text-white px-6 py-3 rounded-xl mt-6"
          >

            حفظ التعديل

          </button>

        ) : (

          <button
            onClick={addCase}
            className="bg-blue-600 text-white px-6 py-3 rounded-xl mt-6"
          >

            إضافة قضية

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

          عدد القضايا:
          {" "}
          {cases.length}

        </div>

      </div>

      {/* Cases List */}

      <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">

        {filteredCases.map((item) => (

          <div
            key={item.id}
            className="bg-white dark:bg-gray-800 p-6 rounded-2xl shadow"
          >

            <h2 className="text-2xl font-bold mb-4">

              ⚖️ {item.caseType}

            </h2>

            <p className="mb-2">

              📁 رقم القضية:
              {" "}
              {item.caseNumber}

            </p>

            <p className="mb-2">

              👨‍⚖️ العميل:
              {" "}
              {item.clientName}

            </p>

            <p className="mb-2">

              🏛 المحكمة:
              {" "}
              {item.court}

            </p>

            <p className="mb-2">

              📌 الحالة:
              {" "}
              {item.status}

            </p>

            {item.fileName && (

              <p className="mb-6">

                📂 الملف:
                {" "}
                {item.fileName}

              </p>

            )}

            <div className="flex gap-3">

              <button
                onClick={() =>
                  editCase(item)
                }
                className="bg-yellow-500 text-white px-4 py-2 rounded-xl"
              >

                تعديل

              </button>

              <button
                onClick={() =>
                  deleteCase(item.id)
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