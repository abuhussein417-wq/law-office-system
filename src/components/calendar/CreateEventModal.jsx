import React, { useEffect, useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { collection, onSnapshot } from "firebase/firestore";
import { db } from "../../firebase";

export default function CreateEventModal({

  open,
  formData,
  setFormData,
  onSubmit,
  onClose,
}) {
  const [showCasePicker, setShowCasePicker] =
  useState(false);
  const [cases, setCases] = useState([]);
const [search, setSearch] = useState("");
const { t, i18n } = useTranslation();
const isArabic = i18n.language === "ar";


  const resetAndClose = () => {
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

    onClose();
  };
useEffect(() => {
  if (!showCasePicker) return;

  const unsub = onSnapshot(
    collection(db, "cases"),
    (snapshot) => {
      setCases(
        snapshot.docs.map((doc) => ({
          id: doc.id,
          ...doc.data(),
        }))
      );
    }
  );

  return () => unsub();
}, [showCasePicker]);


const filteredCases = useMemo(() => {
  if (!search.trim()) return cases;

  const q = search.toLowerCase();

  return cases.filter(
    (item) =>
      (item.caseNumber || "")
        .toString()
        .toLowerCase()
        .includes(q) ||
      (item.client || "")
        .toLowerCase()
        .includes(q) ||
      (item.court || "")
        .toLowerCase()
        .includes(q)
  );
}, [cases, search]);

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 bg-black/50 flex items-center justify-center z-50"
      onClick={resetAndClose}
    >
      <form
        onClick={(e) => e.stopPropagation()}
        onSubmit={onSubmit}
        className="bg-white p-6 rounded-2xl w-[500px] max-w-[95vw]"
      >
        <div className="flex items-center justify-between mb-5">
          <button
            type="button"
            onClick={resetAndClose}
            className="text-2xl font-bold text-gray-500 hover:text-red-600"
          >
            ✖
          </button>

          <h2 className="text-xl font-bold">
            {t("calendar.newEventTitle", "Add New Event")}
          </h2>
        </div>

        <select
          className="w-full border p-3 rounded-xl mb-3"
          value={formData.type}
          onChange={(e) =>
            setFormData({
              ...formData,
              type: e.target.value,
            })
          }
        >
          <option value="case">⚖️ {t("calendar.case", "Case")}</option>
          <option value="session">{t("calendar.session", "Session")}</option>
          <option value="task">{t("calendar.task", "Task")}</option>

        </select>

        {formData.type === "case" ? (
  <>
    <div className="flex gap-2 mb-3">

  <input
    placeholder={t("calendar.caseNumberLabel", "Case Number")}
    className="flex-1 border p-3 rounded-xl"
    value={formData.caseNumber}
    onChange={(e) =>
      setFormData({
        ...formData,
        caseNumber: e.target.value,
      })
    }
  />

  <button
    type="button"
    onClick={() => setShowCasePicker(true)}
    className="bg-blue-600 hover:bg-blue-700 text-white px-4 rounded-xl"
  >
    🔍
  </button>

</div>

    <input
      placeholder="اسم العميل"
      className="w-full border p-3 rounded-xl mb-3"
      value={formData.client}
      onChange={(e) =>
        setFormData({
          ...formData,
          client: e.target.value,
        })
      }
    />

    <input
      placeholder={t("calendar.caseTypeLabel", "Case Type")}
      className="w-full border p-3 rounded-xl mb-3"
      value={formData.caseType || ""}
      onChange={(e) =>
        setFormData({
          ...formData,
          caseType: e.target.value,
        })
      }
    />

    <input
      placeholder="المحكمة"
      className="w-full border p-3 rounded-xl mb-3"
      value={formData.court}
      onChange={(e) =>
        setFormData({
          ...formData,
          court: e.target.value,
        })
      }
    />

    <select
      className="w-full border p-3 rounded-xl mb-3"
      value={formData.status || "جديدة"}
      onChange={(e) =>
        setFormData({
          ...formData,
          status: e.target.value,
        })
      }
    >
      <option>{t("calendar.statusNew", "New")}</option>
      <option>{t("calendar.statusOngoing", "Ongoing")}</option>
      <option>{t("calendar.statusReserved", "Reserved for Judgment")}</option>
      <option>{t("calendar.statusClosed", "Closed")}</option>
    </select>

    <textarea
      placeholder="ملاحظات"
      className="w-full border p-3 rounded-xl mb-3"
      rows={3}
      value={formData.notes}
      onChange={(e) =>
        setFormData({
          ...formData,
          notes: e.target.value,
        })
      }
    />
  </>
) : formData.type === "session" ? (
  <>
    <div className="flex gap-2 mb-3">
      <input
        placeholder={t("calendar.caseNumberLabel", "Case Number")}
        className="flex-1 border p-3 rounded-xl"
        value={formData.caseNumber}
        onChange={(e) =>
          setFormData({
            ...formData,
            caseNumber: e.target.value,
          })
        }
      />

      <button
        type="button"
        onClick={() => setShowCasePicker(true)}
        className="bg-blue-600 hover:bg-blue-700 text-white px-4 rounded-xl"
      >
        🔍
      </button>
    </div>

    <input
      placeholder="اسم العميل"
      className="w-full border p-3 rounded-xl mb-3"
      value={formData.client}
      onChange={(e) =>
        setFormData({
          ...formData,
          client: e.target.value,
        })
      }
    />

    <input
      placeholder="المحكمة"
      className="w-full border p-3 rounded-xl mb-3"
      value={formData.court}
      onChange={(e) =>
        setFormData({
          ...formData,
          court: e.target.value,
        })
      }
    />

    <textarea
      placeholder="ملاحظات"
      className="w-full border p-3 rounded-xl mb-3"
      rows={3}
      value={formData.notes}
      onChange={(e) =>
        setFormData({
          ...formData,
          notes: e.target.value,
        })
      }
    />
  </>
) : (
  <>
    <input
      placeholder={t("calendar.taskTitle", "Title")}
      className="w-full border p-3 rounded-xl mb-3"
      value={formData.title}
      onChange={(e) =>
        setFormData({
          ...formData,
          title: e.target.value,
        })
      }
    />

    <input
      placeholder={t("calendar.employee", "Employee")}
      className="w-full border p-3 rounded-xl mb-3"
      value={formData.employee}
      onChange={(e) =>
        setFormData({
          ...formData,
          employee: e.target.value,
        })
      }
    />

    <select
      className="w-full border p-3 rounded-xl mb-3"
      value={formData.priority}
      onChange={(e) =>
        setFormData({
          ...formData,
          priority: e.target.value,
        })
      }
    >
      <option>منخفضة</option>
      <option>متوسطة</option>
      <option>عالية</option>
    </select>
  </>
)}

        <div className="flex gap-3 mt-5">
          <button
            type="submit"
            className="flex-1 bg-blue-600 hover:bg-blue-700 text-white p-3 rounded-xl"
          >
            💾 {t("save", "Save")}
          </button>

          <button
            type="button"
            onClick={resetAndClose}
            className="flex-1 bg-gray-300 hover:bg-gray-400 p-3 rounded-xl"
          >
            ❌ {t("cancel", "Cancel")}
          </button>
          
        </div>
      </form>
   {showCasePicker && (
  <div
    className="fixed inset-0 bg-black/40 flex items-center justify-center z-[100]"
    onClick={() => setShowCasePicker(false)}
  >

    <div
      className="bg-white rounded-xl p-6 w-[700px]"
      onClick={(e) => e.stopPropagation()}
    >
      <h2 className="text-xl font-bold mb-5">
        🔍 {t("calendar.selectCase", "Select Case")}
      </h2>

    <input
  type="text"
  placeholder={t("calendar.searchCases", "Search cases")}
  className="w-full border rounded-xl p-3 mb-4"
  value={search}
  onChange={(e) => setSearch(e.target.value)}
/>

<div className="max-h-[350px] overflow-y-auto border rounded-xl">

  {filteredCases.map((item) => (

    <div
      key={item.id}
     onClick={() => {

  setFormData({
    ...formData,

    caseId: item.id,

    caseNumber: item.caseNumber || "",

    client:
      item.client ||
      item.clientName ||
      "",

    court: item.court || "",

    caseType: item.caseType || "",

    status: item.status || "جديدة",

    notes: item.notes || "",
  });

  setShowCasePicker(false);

}}
      className="p-4 border-b hover:bg-blue-50 cursor-pointer"
    >

      <div className="font-bold">
        {item.caseNumber}
      </div>

      <div className="text-sm text-gray-500">
        {item.client} - {item.court}
      </div>

    </div>

  ))}

  {filteredCases.length === 0 && (
    <div className="p-6 text-center text-gray-500">
      {t("calendar.noResults", "No results")}
    </div>
  )}

</div>


      <button
        type="button"
        onClick={() => setShowCasePicker(false)}
        className="mt-5 bg-red-600 text-white px-5 py-2 rounded-xl"
      >
        {t("calendar.close", "Close")}
      </button>

    </div>

  </div>
)}
    </div>
  );
}