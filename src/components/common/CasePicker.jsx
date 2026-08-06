import { useEffect, useMemo, useState } from "react";
import {
  collection,
  onSnapshot,
} from "firebase/firestore";

import { db } from "../../firebase";

export default function CasePicker({
  open,
  onClose,
  onSelect,
}) {
  const [cases, setCases] = useState([]);
  const [search, setSearch] = useState("");

  useEffect(() => {
    if (!open) return;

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
  }, [open]);

  const filteredCases = useMemo(() => {
    if (!search.trim()) return cases;

    const q = search.toLowerCase();

    return cases.filter((item) => {
      return (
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
    });
  }, [cases, search]);

  if (!open) return null;

  return (
    <>
      <div
        className="fixed inset-0 bg-black/40 z-[100]"
        onClick={onClose}
      />

      <div className="fixed inset-0 flex items-center justify-center z-[101]">

        <div className="bg-white rounded-2xl w-[850px] max-w-[95vw] max-h-[85vh] overflow-hidden shadow-2xl">

          <div className="flex justify-between items-center border-b p-5">

            <h2 className="text-2xl font-bold">
              🔍 اختيار قضية
            </h2>

            <button
              onClick={onClose}
              className="text-2xl hover:text-red-600"
            >
              ✖
            </button>

          </div>

          <div className="p-5">

            <input
              className="w-full border rounded-xl p-3 mb-5"
              placeholder="ابحث برقم القضية أو اسم العميل أو المحكمة..."
              value={search}
              onChange={(e) =>
                setSearch(e.target.value)
              }
            />

            <div className="max-h-[450px] overflow-y-auto">

              <table className="w-full">

                <thead className="sticky top-0 bg-gray-100">

                  <tr>

                    <th className="text-right p-3">
                      رقم القضية
                    </th>

                    <th className="text-right p-3">
                      العميل
                    </th>

                    <th className="text-right p-3">
                      المحكمة
                    </th>

                    <th className="text-center p-3">
                      اختيار
                    </th>

                  </tr>

                </thead>

                <tbody>

                  {filteredCases.map((item) => (

                    <tr
                      key={item.id}
                      className="border-b hover:bg-blue-50"
                    >

                      <td className="p-3">
                        {item.caseNumber}
                      </td>

                      <td className="p-3">
                        {item.client}
                      </td>

                      <td className="p-3">
                        {item.court}
                      </td>

                      <td className="text-center p-3">

                        <button
                          onClick={() => {
                            onSelect(item);
                            onClose();
                          }}
                          className="bg-blue-600 hover:bg-blue-700 text-white px-4 py-2 rounded-lg"
                        >
                          اختيار
                        </button>

                      </td>

                    </tr>

                  ))}

                  {filteredCases.length === 0 && (
                    <tr>

                      <td
                        colSpan={4}
                        className="text-center text-gray-500 p-8"
                      >
                        لا توجد نتائج
                      </td>

                    </tr>
                  )}

                </tbody>

              </table>

            </div>

          </div>

        </div>

      </div>
    </>
  );
}